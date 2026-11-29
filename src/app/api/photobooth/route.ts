import { checkCooldown, recordSubmission, visitorKey } from "@/lib/rate-limit";
import { KINDS, MAX_BYTES, saveSharedPhoto, sharingEnabled, sniff } from "@/lib/photobooth/share";

/** One upload every few seconds per visitor: a strip is one picture. */
const COOLDOWN_MS = 3000;

/** Uploads a booth photo or boomerang so its QR code can hand it to a phone. */
export async function POST(request: Request) {
  if (!sharingEnabled()) {
    return Response.json({ error: "Sharing is not set up." }, { status: 503 });
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }

  const visitor = await visitorKey();
  const cooldown = checkCooldown(visitor, COOLDOWN_MS);
  if (!cooldown.ok) {
    return Response.json(
      { error: "Too many photos at once.", retryAfter: cooldown.retryAfter },
      { status: 429 },
    );
  }

  const bytes = new Uint8Array(await request.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext) {
    return Response.json({ error: "Only booth photos can be shared." }, { status: 415 });
  }
  if (bytes.length > KINDS[ext].maxBytes) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }

  recordSubmission(visitor);
  try {
    const shared = await saveSharedPhoto(bytes, ext);
    return Response.json(shared, { status: 201 });
  } catch (error) {
    console.error("photobooth upload failed", error);
    return Response.json({ error: "Could not upload the photo." }, { status: 502 });
  }
}
