/**
 * Boomerangs: a second and a half of the camera, played forwards then
 * backwards, recorded to a video the visitor's phone can keep. MP4 where the
 * browser can make it (Safari, Chrome), since iPhones won't play WebM.
 */

export const BOOMERANG_FPS = 15;
export const BOOMERANG_SECONDS = 1.5;
/** Forwards and back this many times; players loop it after that. */
const LOOPS = 2;
const BITRATE = 2_500_000;

const TYPES = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];

/** The video type this browser can record, or null if it can't record. */
export function boomerangType(): string | null {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined") return null;
  if (!("captureStream" in HTMLCanvasElement.prototype)) return null;
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
}

export const extFor = (mime: string) => (mime.startsWith("video/mp4") ? "mp4" : "webm");

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Captures the frames: `draw` paints one onto the canvas each tick. */
export async function captureFrames(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  onFrame?: (index: number, total: number) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const total = Math.round(BOOMERANG_SECONDS * BOOMERANG_FPS);
  const frames: ImageBitmap[] = [];
  const start = performance.now();
  for (let i = 0; i < total; i++) {
    draw(ctx);
    frames.push(await createImageBitmap(canvas));
    onFrame?.(i, total);
    // Keep to the clock, so a slow draw doesn't stretch the second and a half.
    const next = start + ((i + 1) * 1000) / BOOMERANG_FPS;
    await wait(Math.max(0, next - performance.now()));
  }
  return frames;
}

/** Plays the frames forwards and back into a recorder; resolves with the video. */
export async function encodeBoomerang(frames: ImageBitmap[], mime: string): Promise<Blob> {
  const { width, height } = frames[0];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(frames[0], 0, 0);

  // Frames are pushed one at a time where the browser allows it.
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
  const manual = typeof track.requestFrame === "function";
  const live = manual ? stream : canvas.captureStream(BOOMERANG_FPS);

  const recorder = new MediaRecorder(live, { mimeType: mime, videoBitsPerSecond: BITRATE });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

  const order: number[] = [];
  for (let l = 0; l < LOOPS; l++) {
    for (let i = 0; i < frames.length; i++) order.push(i);
    for (let i = frames.length - 2; i > 0; i--) order.push(i);
  }
  order.push(0);

  recorder.start();
  const start = performance.now();
  for (let n = 0; n < order.length; n++) {
    ctx.drawImage(frames[order[n]], 0, 0);
    if (manual) track.requestFrame!();
    const next = start + ((n + 1) * 1000) / BOOMERANG_FPS;
    await wait(Math.max(0, next - performance.now()));
  }
  recorder.stop();
  await stopped;
  live.getTracks().forEach((t) => t.stop());
  stream.getTracks().forEach((t) => t.stop());
  return new Blob(chunks, { type: mime.split(";")[0] });
}
