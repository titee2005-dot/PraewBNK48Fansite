import { revalidatePath } from "next/cache";
import { setClosed, uncouple } from "@/birthday/wishes";
import { isAdmin } from "@/lib/session";

const answer = (problem: string | null, status = 200) =>
  Response.json({ problem }, { status });
export async function POST(request: Request) {
  if (!(await isAdmin()))
    return answer("หมดเวลาเข้าสู่ระบบ โหลดหน้าใหม่แล้วเข้าอีกครั้ง", 401);
  const { remove, closed } = await request.json().catch(() => ({}));
  try {
    if (Array.isArray(remove)) await uncouple(remove.map(String).slice(0, 100));
    if (typeof closed === "boolean") await setClosed(closed);
  } catch (error) {
    console.error("[birthday]", error);
    return answer("บันทึกไม่สำเร็จ ลองอีกครั้ง", 500);
  }
  revalidatePath("/praew19thbirthday/wishes");
  return answer(null);
}
