import { revalidatePath } from "next/cache";
import { findLetters } from "@/lib/letters";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Called once a day by the cron job in vercel.json, for days without visitors. Anyone may open it:
// lib/letters.ts keeps at least an hour between runs.
export async function GET() {
  const added = await findLetters();
  if (added) revalidatePath("/");
  return Response.json({ added }, { headers: { "Cache-Control": "no-store" } });
}
