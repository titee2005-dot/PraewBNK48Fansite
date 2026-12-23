import { readUpload } from "@/lib/store";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const image = await readUpload((await params).name);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      // Every upload gets a new name, so a saved copy never goes stale.
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
