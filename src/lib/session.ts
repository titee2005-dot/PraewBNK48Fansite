import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

// Server only. One shared password from ADMIN_PASSWORD, kept as a signed cookie for a week.
const cookieName = "praew-admin";
const week = 7 * 86400;
export const minimumPassword = 10;
let key: Buffer | null = null;
function signingKey() {
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < minimumPassword) return null;
  // Changing the password signs everyone out, because the key changes with it.
  return (key ??= scryptSync(password, "praew-admin-session", 32));
}
export const adminReady = () => signingKey() !== null;

const sign = (key: Buffer, expires: string) =>
  createHmac("sha256", key).update(expires).digest("hex");
function same(a: string | Buffer, b: string | Buffer) {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function isAdmin() {
  const key = signingKey();
  const value = (await cookies()).get(cookieName)?.value;
  if (!key || !value) return false;
  const [expires, signature = ""] = value.split(".");
  return same(signature, sign(key, expires)) && Number(expires) > Date.now();
}

// Ten wrong passwords close the form for five minutes.
let failures = 0;
let closedUntil = 0;
export async function signIn(password: string) {
  const key = signingKey();
  if (!key) return "ยังไม่ได้ตั้ง ADMIN_PASSWORD";
  if (Date.now() < closedUntil) return "ลองผิดหลายครั้งเกินไป รอ 5 นาทีแล้วลองใหม่";
  if (
    password.length > 200 ||
    !same(scryptSync(password, "praew-admin-session", 32), key)
  ) {
    if (++failures >= 10) {
      failures = 0;
      closedUntil = Date.now() + 5 * 60000;
    }
    return "รหัสผ่านไม่ถูกต้อง";
  }
  failures = 0;
  const expires = String(Date.now() + week * 1000);
  (await cookies()).set(cookieName, expires + "." + sign(key, expires), {
    httpOnly: true,
    sameSite: "strict",
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    maxAge: week,
  });
  return null;
}
export async function signOut() {
  (await cookies()).delete(cookieName);
}
