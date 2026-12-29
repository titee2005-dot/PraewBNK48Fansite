import { letters } from "@/content/letters";
import { mergeLetters } from "@/lib/content";
import { pageContent } from "@/lib/store";
import { Letters } from "./Letters";

export async function SavedLetters() {
  const { letters: found, hidden } = await pageContent();
  return <Letters letters={mergeLetters(letters, found, hidden)} />;
}
