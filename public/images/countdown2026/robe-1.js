// Reads the sheets of the animals and puts the light of the hour on them, away from the page, so
// that the map does not stutter when somebody new walks into view.
onmessage = async ({ data: [address, ink] }) => {
  try {
    const answer = await fetch(address);
    if (!answer.ok) throw Error(answer.status);
    const sheet = await createImageBitmap(await answer.blob()),
      { width, height } = sheet,
      cloth = new OffscreenCanvas(width, height),
      g = cloth.getContext("2d");
    g.drawImage(sheet, 0, 0);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = ink;
    g.fillRect(0, 0, width, height);
    g.globalCompositeOperation = "destination-in";
    g.drawImage(sheet, 0, 0);
    sheet.close();
    const robe = cloth.transferToImageBitmap();
    postMessage([address, robe], [robe]);
  } catch {
    postMessage([address]);
  }
};
