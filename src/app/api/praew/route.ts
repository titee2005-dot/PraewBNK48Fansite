import { revalidatePath } from "next/cache";
import { syncFeed } from "@/lib/feed";

export async function GET() {
  const { stats, extra, changed } = await syncFeed();
  if (changed) revalidatePath("/", "layout");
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
