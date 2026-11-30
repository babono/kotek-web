import { readSharedPhoto } from "@/lib/photobooth/share";

/**
 * The photo itself, or with `?video` its live video, for the page a QR code
 * opens. `?download` asks the browser to save it rather than show it.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const query = new URL(request.url).searchParams;
  const file = await readSharedPhoto(id, query.has("video") ? "video" : "photo");
  if (!file) {
    return new Response("This photo has expired.", { status: 410 });
  }

  return new Response(file.stream, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      ...(query.has("download")
        ? { "Content-Disposition": `attachment; filename="kotek-photobooth-${id.slice(0, 8)}.${file.ext}"` }
        : {}),
    },
  });
}
