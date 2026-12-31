import { revalidatePath } from "next/cache";
import { setClosed, takeDown } from "@/countdown/posts";
import { isAdmin } from "@/lib/session";

const answer = (problem: string | null, status = 200) =>
  Response.json({ problem }, { status });
export async function POST(request: Request) {
  if (!(await isAdmin()))
    return answer("หมดเวลาเข้าสู่ระบบ โหลดหน้าใหม่แล้วเข้าอีกครั้ง", 401);
  const { remove, closed } = await request.json().catch(() => ({}));
  const ids: string[] = Array.isArray(remove)
    ? remove.map(String).slice(0, 100)
    : [];
  try {
    if (ids.length) await takeDown(ids);
    if (typeof closed === "boolean") await setClosed(closed);
  } catch (error) {
    console.error("[countdown]", error);
    return answer("บันทึกไม่สำเร็จ ลองอีกครั้ง", 500);
  }
  revalidatePath("/countdown2026/posts");
  for (const id of ids) revalidatePath("/countdown2026/photo/" + id);
  return answer(null);
}
