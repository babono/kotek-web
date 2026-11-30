/**
 * Live photos: the frame recorded as a short video around the moment the
 * photo is taken, as an iPhone does: five seconds from the start of the
 * countdown. It is recorded while it happens, so there is nothing to
 * process afterwards. MP4 where the browser can make it (Safari, Chrome),
 * since iPhones won't play WebM.
 */

export const LIVE_FPS = 24;
/** About 1.3 MB for five seconds, well inside the 4 MB upload. */
const BITRATE = 2_000_000;

const TYPES = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];

/** The video type this browser can record, or null if it can't record. */
export function liveType(): string | null {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined") return null;
  if (!("captureStream" in HTMLCanvasElement.prototype)) return null;
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
}

export const extFor = (mime: string) => (mime.startsWith("video/mp4") ? "mp4" : "webm");

export type LiveRecording = { stop: () => Promise<Blob> };

/**
 * Starts recording: `draw` paints the current moment onto the canvas each
 * tick. `stop` ends it and resolves with the video.
 */
export function startLive(
  width: number,
  height: number,
  mime: string,
  draw: (ctx: CanvasRenderingContext2D) => void,
): LiveRecording {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx);

  // Frames are pushed one at a time where the browser allows it.
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
  const manual = typeof track.requestFrame === "function";
  const live = manual ? stream : canvas.captureStream(LIVE_FPS);

  const recorder = new MediaRecorder(live, { mimeType: mime, videoBitsPerSecond: BITRATE });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

  let running = true;
  const start = performance.now();
  let n = 0;
  const tick = () => {
    if (!running) return;
    draw(ctx);
    if (manual) track.requestFrame!();
    n++;
    // Keep to the clock, so a slow draw doesn't slow the video down.
    setTimeout(tick, Math.max(0, start + (n * 1000) / LIVE_FPS - performance.now()));
  };
  recorder.start();
  tick();

  return {
    async stop() {
      running = false;
      recorder.stop();
      await stopped;
      live.getTracks().forEach((t) => t.stop());
      stream.getTracks().forEach((t) => t.stop());
      return new Blob(chunks, { type: mime.split(";")[0] });
    },
  };
}
