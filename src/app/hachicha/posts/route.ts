import { onBoard } from "@/party/store";

// Kept ready for every visitor. It is made anew the moment a party is put up, changed or taken down.
export const dynamic = "force-static";
export const revalidate = 1800;
export async function GET() {
  const answer = await onBoard().catch((error) => {
    // Visitors keep the last good list. Only a build may go on without one.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn("[party] built without a list:", String(error));
    return { posts: [], closed: false };
  });
  return Response.json(answer);
}
