import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { syncFeed } from "@/lib/feed";
import { findLetters } from "@/lib/letters";

// The answer takes seconds. The rest is for the search that goes on after it.
export const maxDuration = 300;

export async function GET() {
  const { stats, extra, changed } = await syncFeed();
  if (changed) revalidatePath("/", "layout");
  after(async () => {
    if (await findLetters()) revalidatePath("/");
  });
  return Response.json(
    { stats, extra },
    {
      headers: {
        "Cache-Control":
          "public, max-age=120, s-maxage=1800, stale-while-revalidate=600",
      },
    },
  );
}
