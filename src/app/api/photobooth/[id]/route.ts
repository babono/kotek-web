import { readSharedPhoto } from "@/lib/photobooth/share";

/**
 * The photo itself, for the page a QR code opens. `?download` asks the
 * browser to save it rather than show it.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stream = await readSharedPhoto(id);
  if (!stream) {
    return new Response("This photo has expired.", { status: 410 });
  }

  const download = new URL(request.url).searchParams.has("download");
  return new Response(stream, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      ...(download
        ? { "Content-Disposition": `attachment; filename="kotek-photobooth-${id.slice(0, 8)}.jpg"` }
        : {}),
    },
  });
}
