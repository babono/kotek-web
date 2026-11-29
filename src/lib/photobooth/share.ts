import "server-only";

import { randomBytes } from "node:crypto";
import { del, get, head, put, BlobNotFoundError } from "@vercel/blob";
import { SHARE_TTL_MS } from "@/lib/photobooth/share-config";

/**
 * Booth photos handed to a visitor's phone by QR code. Each one is a private
 * blob in Vercel Blob, read only through this site, and only for an hour:
 * past that the page says it has gone and the blob is deleted. The store's
 * own TTL clears anything nobody came back for within a day.
 */

const PREFIX = "photobooth/";
const ID = /^[A-Za-z0-9_-]{24}$/;
/** A booth photo is under 600 KB; anything far past that is not one. */
export const MAX_BYTES = 1_500_000;

export function sharingEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

const pathname = (id: string) => `${PREFIX}${id}.jpg`;

export function isShareId(id: string) {
  return ID.test(id);
}

/** JPEG files open with FF D8 FF. */
export function looksLikeJpeg(bytes: Uint8Array) {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function saveSharedPhoto(bytes: Uint8Array) {
  // 18 random bytes: 24 URL-safe characters, unguessable.
  const id = randomBytes(18).toString("base64url");
  await put(pathname(id), Buffer.from(bytes), {
    access: "private",
    contentType: "image/jpeg",
    addRandomSuffix: false,
    ttlDays: 1,
  });
  return { id, expiresAt: Date.now() + SHARE_TTL_MS };
}

type Lookup =
  | { status: "ok"; expiresAt: number; minutesLeft: number }
  | { status: "expired" }
  | { status: "missing" };

/** Whether a shared photo is still there, deleting it once its hour is up. */
export async function lookupSharedPhoto(id: string): Promise<Lookup> {
  if (!isShareId(id) || !sharingEnabled()) return { status: "missing" };
  try {
    const meta = await head(pathname(id));
    const expiresAt = meta.uploadedAt.getTime() + SHARE_TTL_MS;
    if (Date.now() > expiresAt) {
      await del(pathname(id)).catch(() => undefined);
      return { status: "expired" };
    }
    return {
      status: "ok",
      expiresAt,
      minutesLeft: Math.max(1, Math.ceil((expiresAt - Date.now()) / 60_000)),
    };
  } catch (error) {
    if (error instanceof BlobNotFoundError) return { status: "missing" };
    throw error;
  }
}

export async function readSharedPhoto(id: string) {
  const found = await lookupSharedPhoto(id);
  if (found.status !== "ok") return null;
  const result = await get(pathname(id), { access: "private" });
  if (!result || result.statusCode !== 200) return null;
  return result.stream;
}
