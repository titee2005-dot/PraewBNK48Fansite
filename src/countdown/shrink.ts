// Pictures are made small on the phone, so they leave quickly on a crowded network.
// Drawing them again also leaves out the place where they were taken.
const longest = 1280;
export async function shrink(file: File) {
  // An <img> turns the picture the right way up on every phone, also on older ones.
  const address = URL.createObjectURL(file);
  const picture = new Image();
  picture.src = address;
  await picture.decode().finally(() => URL.revokeObjectURL(address));
  const { naturalWidth: width, naturalHeight: height } = picture;
  const scale = Math.min(1, longest / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/jpeg", 0.84),
  );
  if (!blob) throw Error("The picture could not be written");
  return {
    blob,
    size: [canvas.width, canvas.height] as [number, number],
    // A data address survives a reload, unlike an object address.
    src: canvas.toDataURL("image/jpeg", 0.72),
  };
}
