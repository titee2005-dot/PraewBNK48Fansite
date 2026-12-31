// Reads and decodes the sheets of the animals away from the page, so that the map does not stutter
// when somebody new walks into view.
onmessage = async ({ data: address }) => {
  try {
    const answer = await fetch(address);
    if (!answer.ok) throw Error(answer.status);
    const picture = await createImageBitmap(await answer.blob());
    postMessage([address, picture], [picture]);
  } catch {
    postMessage([address]);
  }
};
