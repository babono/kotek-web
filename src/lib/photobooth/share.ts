import "server-only";

import { randomBytes } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";
import { SHARE_TTL_MS } from "@/lib/photobooth/share-config";

/**
 * Booth photos and boomerangs handed to a visitor's phone by QR code. Each one is a private
 * blob in Vercel Blob, read only through this site, and only for an hour:
 * past that the page says it has gone and the blob is deleted. The store's
 * own TTL clears anything nobody came back for within a day.
 */

const PREFIX = "photobooth/";
const ID = /^[A-Za-z0-9_-]{24}$/;

/**
 * What the booth makes: a photo (under 600 KB), or a boomerang of a few
 * seconds (about 2 MB). Anything far past those sizes is not from the booth.
 */
export const KINDS = {
  jpg: { type: "image/jpeg", maxBytes: 1_500_000 },
  mp4: { type: "video/mp4", maxBytes: 4_000_000 },
  webm: { type: "video/webm", maxBytes: 4_000_000 },
} as const;
export type Ext = keyof typeof KINDS;
/** The most any upload may be; Vercel functions take 4.5 MB at most. */
export const MAX_BYTES = 4_000_000;

export function sharingEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

const pathname = (id: string, ext: Ext) => `${PREFIX}${id}.${ext}`;

export function isShareId(id: string) {
  return ID.test(id);
}

/** Tells the file apart by its opening bytes, not by what the client says. */
export function sniff(bytes: Uint8Array): Ext | null {
  if (bytes.length < 12) return null;
  // JPEG opens FF D8 FF; MP4 has "ftyp" at byte 4; WebM opens 1A 45 DF A3.
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (String.fromCharCode(...bytes.slice(4, 8)) === "ftyp") return "mp4";
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "webm";
  return null;
}

export async function saveSharedPhoto(bytes: Uint8Array, ext: Ext) {
  // 18 random bytes: 24 URL-safe characters, unguessable.
  const id = randomBytes(18).toString("base64url");
  await put(pathname(id, ext), Buffer.from(bytes), {
    access: "private",
    contentType: KINDS[ext].type,
    addRandomSuffix: false,
    ttlDays: 1,
  });
  return { id, expiresAt: Date.now() + SHARE_TTL_MS };
}

type Lookup =
  | { status: "ok"; expiresAt: number; minutesLeft: number; ext: Ext; video: boolean }
  | { status: "expired" }
  | { status: "missing" };

/** Whether a shared photo is still there, deleting it once its hour is up. */
export async function lookupSharedPhoto(id: string): Promise<Lookup> {
  if (!isShareId(id) || !sharingEnabled()) return { status: "missing" };
  // The id is unique, so one listing finds the file whatever kind it is.
  const { blobs } = await list({ prefix: `${PREFIX}${id}.`, limit: 1 });
  const blob = blobs[0];
  const ext = blob?.pathname.split(".").pop();
  if (!blob || !ext || !(ext in KINDS)) return { status: "missing" };

  const expiresAt = blob.uploadedAt.getTime() + SHARE_TTL_MS;
  if (Date.now() > expiresAt) {
    await del(blob.pathname).catch(() => undefined);
    return { status: "expired" };
  }
  return {
    status: "ok",
    expiresAt,
    minutesLeft: Math.max(1, Math.ceil((expiresAt - Date.now()) / 60_000)),
    ext: ext as Ext,
    video: ext !== "jpg",
  };
}

export async function readSharedPhoto(id: string) {
  const found = await lookupSharedPhoto(id);
  if (found.status !== "ok") return null;
  const result = await get(pathname(id, found.ext), { access: "private" });
  if (!result || result.statusCode !== 200) return null;
  return { stream: result.stream, ext: found.ext, type: KINDS[found.ext].type };
}
