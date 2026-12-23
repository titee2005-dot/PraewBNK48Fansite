// Vercel accepts requests up to 4.5 MB, so photos are made smaller before they are sent.
const longest = 2000;
export const largest = 4 * 1024 * 1024;
export async function shrink(file: File) {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // The browser cannot open it. A small file still goes to the server for a proper answer.
    return file;
  }
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
  if (scale === 1 && file.size < 1024 * 1024) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext("2d")!;
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));
  let result = await encode("image/webp", 0.92);
  if (result?.type !== "image/webp") {
    // Safari cannot write WebP. JPEG has no transparency, so it gets a white background.
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    result = await encode("image/jpeg", 0.9);
  }
  return result ? new File([result], file.name, { type: result.type }) : file;
}
