import "./ask.css";

// Asks before something is gone for good, in the site's own window instead of the browser's.
// True only when the visitor agrees.
export function ask(question: string, yes: string) {
  const dialog = document.createElement("dialog");
  dialog.className = "askDialog";
  dialog.dataset.lenisPrevent = "";
  const words = document.createElement("p");
  words.id = "askWords";
  words.textContent = question;
  dialog.setAttribute("aria-labelledby", words.id);
  const button = (text: string, answer: string) => {
    const made = document.createElement("button");
    made.type = "button";
    made.textContent = text;
    made.onclick = () => dialog.close(answer);
    return made;
  };
  const row = document.createElement("div");
  // The first one has the focus, so Enter alone never deletes anything.
  row.append(button("ยกเลิก", ""), button(yes, "yes"));
  dialog.append(words, row);
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close("");
  };
  return new Promise<boolean>((done) => {
    dialog.onclose = () => {
      dialog.remove();
      done(dialog.returnValue === "yes");
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}
