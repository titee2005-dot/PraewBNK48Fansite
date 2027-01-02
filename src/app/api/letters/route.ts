import { revalidatePath } from "next/cache";
import { findLetters } from "@/lib/letters";
import { clearParties } from "@/party/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Called once a day by the cron job in vercel.json, for days without visitors. Anyone may open it:
// lib/letters.ts keeps at least an hour between runs. What fans wrote to find each other at an event
// is deleted here once its round is over.
export async function GET() {
  if (await clearParties().catch(() => false))
    revalidatePath("/hachicha/posts");
  const added = await findLetters();
  if (added) revalidatePath("/");
  return Response.json({ added }, { headers: { "Cache-Control": "no-store" } });
}
