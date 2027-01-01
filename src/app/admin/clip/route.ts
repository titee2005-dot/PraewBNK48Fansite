import { issueSignedToken, presignUrl } from "@vercel/blob";
import { isAdmin } from "@/lib/session";
import { storage, useBlob } from "@/lib/storage";
import { clipName, largestClip } from "@/lib/stories";

const nameOf = (request: Request) =>
  new URL(request.url).searchParams.get("name") ?? "";
const no = (status: number) => new Response(null, { status });

// Vercel takes in 4.5 MB at most, so a clip goes from the admin's browser to the Blob store itself.
// This gives the address for one clip, which is good for a quarter of an hour.
export async function POST(request: Request) {
  const name = nameOf(request);
  if (!(await isAdmin())) return no(401);
  if (!clipName.test(name)) return no(400);
  if (!useBlob) return Response.json({ url: "/admin/clip?name=" + name });
  const limits = {
    pathname: "uploads/" + name,
    allowedContentTypes: ["video/mp4"],
    maximumSizeInBytes: largestClip,
    validUntil: Date.now() + 15 * 60000,
  };
  const token = await issueSignedToken({ ...limits, operations: ["put"] });
  const { presignedUrl: url } = await presignUrl(token, {
    ...limits,
    operation: "put",
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: false,
  });
  return Response.json({ url });
}
// Without a Blob store, on a computer, the clip is saved next to the pictures.
export async function PUT(request: Request) {
  const name = nameOf(request);
  if (!(await isAdmin())) return no(401);
  if (useBlob || !clipName.test(name)) return no(404);
  const clip = Buffer.from(await request.arrayBuffer());
  if (clip.length > largestClip) return no(413);
  await storage.add("uploads/" + name, clip, "video/mp4");
  return no(200);
}
