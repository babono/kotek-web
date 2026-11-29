import { readSharedPhoto } from "@/lib/photobooth/share";

/**
 * The photo or boomerang itself, for the page a QR code opens. `?download` asks the
 * browser to save it rather than show it.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = await readSharedPhoto(id);
  if (!file) {
    return new Response("This photo has expired.", { status: 410 });
  }

  const download = new URL(request.url).searchParams.has("download");
  return new Response(file.stream, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      ...(download
        ? { "Content-Disposition": `attachment; filename="kotek-photobooth-${id.slice(0, 8)}.${file.ext}"` }
        : {}),
    },
  });
}
