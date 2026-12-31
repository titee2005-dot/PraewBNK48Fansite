export const dynamic = "force-dynamic";
export function GET() {
  return new Response(String(Date.now()), {
    headers: { "Cache-Control": "no-store" },
  });
}
