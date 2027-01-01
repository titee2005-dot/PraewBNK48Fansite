import type { Worker } from "tesseract.js";
import { onlyLetters, timetable, type Word } from "@/lib/timetable";

// Reads the words of a picture in the admin's own browser. Nothing is sent anywhere, and the
// files it needs come from this site, see scripts/ocr-files.mjs.
let reader: Promise<Worker> | undefined;
let queue: Promise<unknown> = Promise.resolve();
async function start() {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/tesseract-core-simd-lstm.wasm.js",
    langPath: "/ocr",
    workerBlobURL: false,
  });
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
  return worker;
}
export function stopReading() {
  void reader?.then((worker) => worker.terminate()).catch(() => {});
  reader = undefined;
}

// Names need to be about this large to be read well: a 3:4 poster becomes 2000 px wide.
const area = 2000 * 2667;
async function wordsOf(file: Blob) {
  const picture = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(3, Math.sqrt(area / (picture.width * picture.height)));
  const canvas = document.createElement("canvas");
  const width = (canvas.width = Math.round(picture.width * scale));
  const height = (canvas.height = Math.round(picture.height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, 0, 0, width, height);
  picture.close();
  const image = context.getImageData(0, 0, width, height);
  const letters = onlyLetters(image.data, width, height);
  letters.forEach((shade, i) => image.data.fill(shade, i * 4, i * 4 + 3));
  context.putImageData(image, 0, 0);
  const clean = await new Promise<Blob>((done, fail) =>
    canvas.toBlob((blob) => (blob ? done(blob) : fail()), "image/png"),
  );
  const worker = await (reader ??= start());
  const { data } = await worker.recognize(clean, {}, { blocks: true });
  const words = (data.blocks ?? [])
    .flatMap((b) => b.paragraphs)
    .flatMap((p) => p.lines)
    .flatMap((l) => l.words)
    .map(({ text, confidence, bbox }): Word => ({ text, confidence, ...bbox }));
  return { words, width, height };
}

export type Table = ReturnType<typeof timetable> & {
  width: number;
  height: number;
};
// One picture after another. Two at once take more memory than some computers have to spare.
export function readTimetable(file: Blob, days: string[], known: string) {
  const run = queue.then(async (): Promise<Table> => {
    try {
      const { words, width, height } = await wordsOf(file);
      return { ...timetable(words, days, known), width, height };
    } catch (error) {
      // A worker that failed to start would fail for every later picture too.
      stopReading();
      throw error;
    }
  });
  queue = run.catch(() => {});
  return run;
}
