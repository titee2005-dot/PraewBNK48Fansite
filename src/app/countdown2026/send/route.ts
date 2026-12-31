import { revalidatePath } from "next/cache";
import { tooMany } from "@/countdown/crowd";
import { postFrom, putUp, Refused } from "@/countdown/posts";

export const maxDuration = 30;
const answer = (problem: string, status: number) =>
  Response.json({ problem }, { status });

export async function POST(request: Request) {
  // Only this site's own page may send. A form on another site is turned away.
  const from = request.headers.get("origin");
  if (from && from.replace(/^https?:\/\//, "") !== request.headers.get("host"))
    return answer("ส่งจากหน้านี้ไม่ได้", 403);
  if (Number(request.headers.get("content-length")) > 4_000_000)
    return answer("ภาพใหญ่เกินไป ลองเลือกภาพอื่น", 413);
  const visitor =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  if (tooMany(visitor))
    return answer("ตอนนี้คนส่งเยอะมาก รอสักครู่แล้วกดส่งอีกครั้ง", 429);
  try {
    const { post, picture } = await postFrom(await request.formData());
    await putUp(post, picture);
    revalidatePath("/countdown2026/posts");
    return Response.json({ id: post.id });
  } catch (error) {
    if (error instanceof Refused) return answer(error.message, 400);
    console.error("[countdown]", error);
    return answer("ส่งไม่สำเร็จ ข้อความยังอยู่ กดส่งอีกครั้งได้เลย", 500);
  }
}
