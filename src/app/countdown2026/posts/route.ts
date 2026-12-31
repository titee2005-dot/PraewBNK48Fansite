import { onMap } from "@/countdown/posts";

// Kept ready for every visitor. It is made anew the moment a message goes up or down.
export const dynamic = "force-static";
export const revalidate = 1800;
export async function GET() {
  const answer = await onMap().catch((error) => {
    // Visitors keep the last good list. Only a build may go on without one.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn("[countdown] built without messages:", String(error));
    return { posts: [], closed: false };
  });
  return Response.json(answer);
}
