import { revalidatePath } from "next/cache";
import { couple, wishFrom } from "@/birthday/wishes";
import { tooMany } from "@/countdown/crowd";
import { Refused } from "@/countdown/posts";

export const maxDuration = 30;
const answer = (problem: string, status: number) =>
  Response.json({ problem }, { status });

export async function POST(request: Request) {
  // Only this site's own page may send. A form on another site is turned away.
  const from = request.headers.get("origin");
  if (from && from.replace(/^https?:\/\//, "") !== request.headers.get("host"))
    return answer("ส่งจากหน้านี้ไม่ได้", 403);
  if (Number(request.headers.get("content-length")) > 10_000)
    return answer("ข้อความยาวเกินไป", 413);
  const visitor =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  if (tooMany(visitor))
    return answer("ตอนนี้คนส่งเยอะมาก รอสักครู่แล้วกดส่งอีกครั้ง", 429);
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
