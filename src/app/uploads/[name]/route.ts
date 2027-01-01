import { openClip, readUpload } from "@/lib/store";

// Every upload gets a new name, so a saved copy never goes stale.
const keep = "public, max-age=31536000, s-maxage=31536000, immutable";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const missing = () => new Response("Not found", { status: 404 });
  if (name.endsWith(".mp4")) {
    const clip = await openClip(name);
    if (!clip) return missing();
    return new Response(clip.stream, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(clip.size),
        "Cache-Control": keep,
      },
    });
  }
  const image = await readUpload(name);
  if (!image) return missing();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp", "Cache-Control": keep },
  });
}
