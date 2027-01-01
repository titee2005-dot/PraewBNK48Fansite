import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  del,
  get,
  head,
  put,
} from "@vercel/blob";

// Server only. Vercel sets one of these when a Blob store is connected to the project.
export const useBlob = !!(
  process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID
);
// Vercel has no lasting disk, so without a Blob store there is nowhere to save.
export const storageReady = useBlob || !process.env.VERCEL;

type Saved = { data: Buffer; version?: string };
type Storage = {
  // `latest` skips cached copies and returns the version to pass to `replace`.
  read(name: string, latest?: boolean): Promise<Saved | null>;
  // False means someone else saved since `version` was read.
  replace(name: string, data: string, version?: string): Promise<boolean>;
  add(name: string, data: Buffer, type?: string): Promise<void>;
  // A clip on its way to a visitor, piece by piece. Vercel sends nothing larger than 4.5 MB whole.
  open(name: string): Promise<{ stream: ReadableStream; size: number } | null>;
  // In bytes, or 0 if there is no such file.
  size(name: string): Promise<number>;
  remove(name: string): Promise<void>;
};

// Only a private store can be read past its CDN copy, so the store has to be private.
const access = "private";
const blobStorage: Storage = {
  async read(name, latest) {
    // The version is read first. A save in between then fails the check and is retried.
    let version: string | undefined;
    if (latest)
      try {
        version = (await head(name)).etag;
      } catch (error) {
        if (error instanceof BlobNotFoundError) return null;
        throw error;
      }
    const found = await get(name, { access, useCache: !latest });
    if (!found?.stream) return null;
    const data = Buffer.from(await new Response(found.stream).arrayBuffer());
    return { data, version };
  },
  async replace(name, data, version) {
    try {
      await put(name, data, {
        access,
        contentType: "application/json",
        allowOverwrite: !!version,
        ifMatch: version,
      });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      // The very first save has no version to compare. It fails if the file now exists.
      if (!version && (await head(name).catch(() => null))) return false;
      throw error;
    }
  },
  async add(name, data, contentType = "image/webp") {
    await put(name, data, { access, contentType });
  },
  async open(name) {
    const found = await get(name, { access });
    return found?.stream
      ? { stream: found.stream, size: found.blob.size }
      : null;
  },
  async size(name) {
    try {
      return (await head(name)).size;
    } catch (error) {
      if (error instanceof BlobNotFoundError) return 0;
      throw error;
    }
  },
  async remove(name) {
    await del(name);
  },
};

const folder = path.resolve(
  /* turbopackIgnore: true */ process.env.CONTENT_DIR || "data",
);
const diskStorage: Storage = {
  async read(name) {
    try {
      return { data: await readFile(path.join(folder, name)) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  },
  async replace(name, data) {
    // Written whole and then swapped in, so a crash cannot leave half a file.
    const file = path.join(folder, name);
    const draft = file + "." + randomUUID() + ".tmp";
    await mkdir(folder, { recursive: true });
    await writeFile(draft, data);
    // Windows refuses for a moment while something else has the file open.
    for (let tries = 0; ; tries++) {
      try {
        await rename(draft, file);
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EPERM" || tries === 5) {
          await rm(draft, { force: true });
          throw error;
        }
        await new Promise((done) => setTimeout(done, 50));
      }
    }
  },
  async add(name, data) {
    const file = path.join(folder, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data);
  },
  async open(name) {
    const file = path.join(folder, name);
    const found = await stat(file).catch(() => null);
    return (
      found && {
        stream: Readable.toWeb(createReadStream(file)) as ReadableStream,
        size: found.size,
      }
    );
  },
  async size(name) {
    return (await stat(path.join(folder, name)).catch(() => null))?.size ?? 0;
  },
  async remove(name) {
    await rm(path.join(folder, name), { force: true });
  },
};
export const storage = useBlob ? blobStorage : diskStorage;
