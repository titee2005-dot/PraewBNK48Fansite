// The admin page reads timetables in the browser with Tesseract. Its worker cannot be bundled, so
// its files are copied to public/ocr before the site is built or started for development.
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const to = path.join(root, "public", "ocr");
await mkdir(to, { recursive: true });
for (const file of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
])
  await copyFile(
    path.join(root, "node_modules", file),
    path.join(to, path.basename(file)),
  );
