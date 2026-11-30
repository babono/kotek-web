import { checkCooldown, recordSubmission, visitorKey } from "@/lib/rate-limit";
import {
  KINDS,
  MAX_BYTES,
  isShareId,
  lookupSharedPhoto,
  saveSharedPhoto,
  sharingEnabled,
  sniff,
} from "@/lib/photobooth/share";

/** One upload every few seconds per visitor: a strip is one picture. */
const COOLDOWN_MS = 3000;

/**
 * Uploads a booth photo so its QR code can hand it to a phone. `?to=<id>`
 * adds the photo's live video beside it instead: once, and only to a photo
 * that is still there, so it needs no cooldown of its own.
 */
export async function POST(request: Request) {
  if (!sharingEnabled()) {
    return Response.json({ error: "Sharing is not set up." }, { status: 503 });
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }

  const to = new URL(request.url).searchParams.get("to");
  const visitor = await visitorKey();
  if (to === null) {
    const cooldown = checkCooldown(visitor, COOLDOWN_MS);
    if (!cooldown.ok) {
      return Response.json(
        { error: "Too many photos at once.", retryAfter: cooldown.retryAfter },
        { status: 429 },
      );
    }
  }

  const bytes = new Uint8Array(await request.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext || (to === null) !== (ext === "jpg")) {
    return Response.json({ error: "Only booth photos can be shared." }, { status: 415 });
  }
  if (bytes.length > KINDS[ext].maxBytes) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }

  if (to !== null) {
    const found = isShareId(to) ? await lookupSharedPhoto(to) : null;
    if (!found || found.status !== "ok") {
      return Response.json({ error: "That photo has gone." }, { status: 410 });
    }
    if (found.video) {
      return Response.json({ error: "That photo has its video already." }, { status: 409 });
    }
  } else {
    recordSubmission(visitor);
  }

  try {
    const shared = await saveSharedPhoto(bytes, ext, to ?? undefined);
    return Response.json(shared, { status: 201 });
  } catch (error) {
    console.error("photobooth upload failed", error);
    return Response.json({ error: "Could not upload the photo." }, { status: 502 });
  }
}
