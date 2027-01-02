import { revalidatePath } from "next/cache";
import { planners } from "@/content/planners";
import { turnAway } from "@/countdown/crowd";
import { Refused } from "@/countdown/posts";
import { mergePlanners } from "@/lib/content";
import { readContent } from "@/lib/store";
import { keysFrom, leave, partyFrom, putUp } from "@/party/store";

export const maxDuration = 30;
const answer = (problem: string, status: number) =>
  Response.json({ problem }, { status });

export async function POST(request: Request) {
  // At an event many fans are behind the address of one hall, and every tap on a cup is sent.
  const refused = turnAway(request, "party", 80);
  if (refused) return refused;
  try {
    const sent = Object(await request.json().catch(() => ({})));
    const { id, key } = keysFrom(sent);
    if (sent.remove) {
      await leave(id, key);
      revalidatePath("/hachicha/posts");
      return Response.json({});
    }
    const all = mergePlanners(planners, (await readContent()).planners);
    const party = partyFrom(id, sent, all);
    await putUp(party, key, !!sent.old);
    revalidatePath("/hachicha/posts");
    return Response.json({ party });
  } catch (error) {
    if (error instanceof Refused) return answer(error.message, 400);
    console.error("[party]", error);
    return answer("ส่งไม่สำเร็จ กดอีกครั้งได้เลย", 500);
  }
}
