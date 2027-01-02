import { revalidatePath } from "next/cache";
import { couple, wishFrom } from "@/birthday/wishes";
import { turnAway } from "@/countdown/crowd";
import { Refused } from "@/countdown/posts";

export const maxDuration = 30;
const answer = (problem: string, status: number) =>
  Response.json({ problem }, { status });

export async function POST(request: Request) {
  const refused = turnAway(request, "birthday");
  if (refused) return refused;
  try {
    const sent = await request.json().catch(() => ({}));
    const { wish, key } = wishFrom(Object(sent));
    await couple(wish, key, !!sent?.old);
    revalidatePath("/praew19thbirthday/wishes");
    return Response.json({ name: wish.name, text: wish.text });
  } catch (error) {
    if (error instanceof Refused) return answer(error.message, 400);
    console.error("[birthday]", error);
    return answer("ส่งไม่สำเร็จ คำอวยพรยังอยู่ กดส่งอีกครั้งได้เลย", 500);
  }
}
