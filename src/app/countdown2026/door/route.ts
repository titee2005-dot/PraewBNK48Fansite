import { adminReady, isAdmin, signIn } from "@/lib/session";
import { storageReady } from "@/lib/storage";

// The team page of the New Year map uses the password and the sign-in of /admin.
const init = { headers: { "Cache-Control": "no-store" } };
export async function GET() {
  const signedIn = await isAdmin();
  return Response.json({ signedIn, ready: adminReady() && storageReady }, init);
}
export async function POST(request: Request) {
  const { password } = await request.json().catch(() => ({}));
  return Response.json({ problem: await signIn(String(password ?? "")) }, init);
}
