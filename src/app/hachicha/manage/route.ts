import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/session";
import { setClosed, takeDown } from "@/party/store";

const answer = (problem: string | null, status = 200) =>
  Response.json({ problem }, { status });
export async function POST(request: Request) {
  if (!(await isAdmin()))
    return answer("หมดเวลาเข้าสู่ระบบ โหลดหน้าใหม่แล้วเข้าอีกครั้ง", 401);
  const { remove, closed } = await request.json().catch(() => ({}));
  try {
    if (Array.isArray(remove)) await takeDown(remove.map(String).slice(0, 100));
    if (typeof closed === "boolean") await setClosed(closed);
  } catch (error) {
    console.error("[party]", error);
    return answer("บันทึกไม่สำเร็จ ลองอีกครั้ง", 500);
  }
  revalidatePath("/hachicha/posts");
  return answer(null);
}
