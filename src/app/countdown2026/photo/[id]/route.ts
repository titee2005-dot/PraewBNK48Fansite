import { readPicture } from "@/countdown/posts";

// A picture is made once and then kept. Taking a message down throws the kept copy away.
export const dynamic = "force-static";
export const revalidate = false;
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const picture = await readPicture((await params).id);
  if (!picture) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(picture), {
    headers: { "Content-Type": "image/webp" },
  });
}
