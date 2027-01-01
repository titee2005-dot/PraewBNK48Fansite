import { Fragment } from "react";
import { readStories } from "@/lib/store";
import { byDay } from "@/lib/stories";
import { keepers } from "@/content/stories";
import { external } from "./BrandMark";
import { Stories, StoryRings } from "./Stories";

export async function SavedStories() {
  const stories = await readStories();
  return (
    <>
      <p className="storyCredit">
        ขอบคุณสตอรี่จาก{" "}
        {keepers.map(([name, page], i) => (
          <Fragment key={page}>
            {i > 0 && " · "}
            <a href={page} {...external}>
              {name}
            </a>
          </Fragment>
        ))}
      </p>
      <Stories days={byDay(stories)} />
    </>
  );
}
// The home page has room for the latest days. Before the first story is kept there is no row.
export async function LatestStories() {
  const stories = await readStories();
  if (!stories.length) return null;
  return (
    <StoryRings days={byDay(stories).slice(0, 12)} count={stories.length} />
  );
}
