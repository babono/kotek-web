import "server-only";

import { randomBytes } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";
import { SHARE_TTL_MS } from "@/lib/photobooth/share-config";

/**
 * Booth photos handed to a visitor's phone by QR code: the photo, and its
 * live video when it has one, side by side under the same id. Each is a
 * private blob in Vercel Blob, read only through this site, and only for an
 * hour: past that the page says it has gone and the blobs are deleted. The
 * store's own TTL clears anything nobody came back for within a day.
 */

const PREFIX = "photobooth/";
const ID = /^[A-Za-z0-9_-]{24}$/;

/**
 * What the booth makes: a photo (under 600 KB), and a live video of a couple
 * of seconds (about half a megabyte). Anything far past those is not from the booth.
 */
export const KINDS = {
  jpg: { type: "image/jpeg", maxBytes: 1_500_000 },
  mp4: { type: "video/mp4", maxBytes: 4_000_000 },
  webm: { type: "video/webm", maxBytes: 4_000_000 },
} as const;
export type Ext = keyof typeof KINDS;
export type VideoExt = Exclude<Ext, "jpg">;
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

/** Saves a photo under a new id, or a live video beside the photo with `id`. */
export async function saveSharedPhoto(bytes: Uint8Array, ext: Ext, id?: string) {
  // 18 random bytes: 24 URL-safe characters, unguessable.
  const key = id ?? randomBytes(18).toString("base64url");
  await put(pathname(key, ext), Buffer.from(bytes), {
    access: "private",
    contentType: KINDS[ext].type,
    addRandomSuffix: false,
    ttlDays: 1,
  });
  return { id: key, expiresAt: Date.now() + SHARE_TTL_MS };
}

type Lookup =
  | { status: "ok"; expiresAt: number; minutesLeft: number; video: VideoExt | null }
  | { status: "expired" }
  | { status: "missing" };

/** Whether a shared photo is still there, deleting it and its video once the hour is up. */
export async function lookupSharedPhoto(id: string): Promise<Lookup> {
  if (!isShareId(id) || !sharingEnabled()) return { status: "missing" };
  // The id is unique, so one listing finds the photo and its video.
  const { blobs } = await list({ prefix: `${PREFIX}${id}.`, limit: 3 });
  const photo = blobs.find((b) => b.pathname === pathname(id, "jpg"));
  if (!photo) return { status: "missing" };

  const expiresAt = photo.uploadedAt.getTime() + SHARE_TTL_MS;
  if (Date.now() > expiresAt) {
    await del(blobs.map((b) => b.pathname)).catch(() => undefined);
    return { status: "expired" };
  }
  const video = blobs
    .map((b) => b.pathname.split(".").pop())
    .find((ext): ext is VideoExt => ext === "mp4" || ext === "webm");
  return {
    status: "ok",
    expiresAt,
    minutesLeft: Math.max(1, Math.ceil((expiresAt - Date.now()) / 60_000)),
    video: video ?? null,
  };
}

export async function readSharedPhoto(id: string, part: "photo" | "video") {
  const found = await lookupSharedPhoto(id);
  if (found.status !== "ok") return null;
  const ext: Ext | null = part === "video" ? found.video : "jpg";
  if (!ext) return null;
  const result = await get(pathname(id, ext), { access: "private" });
  if (!result || result.statusCode !== 200) return null;
  return { stream: result.stream, ext, type: KINDS[ext].type };
}
