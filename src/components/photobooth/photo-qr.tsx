"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { buttonVariants } from "@/components/ui/button";
import { getClip } from "@/lib/photobooth/clips";
import { updatePhoto, type BoothPhoto } from "@/lib/photobooth/store";
import { cn } from "@/lib/utils";

type Share = NonNullable<BoothPhoto["share"]>;
type Status = "uploading" | "ready" | "expired" | "error" | "off";

async function post(body: Blob, query = "") {
  return fetch(`/api/photobooth${query}`, {
    method: "POST",
    headers: { "Content-Type": body.type || "application/octet-stream" },
    body,
  });
}

/**
 * Uploads a booth photo for an hour, then its live video beside it; the
 * share is kept with the photo. Should the video fail, the photo still goes.
 */
export async function uploadForQr(photo: BoothPhoto): Promise<Share | "off"> {
  const response = await post(await (await fetch(photo.dataUrl)).blob());
  if (response.status === 503) return "off";
  if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
  const share = (await response.json()) as Share;

  const clip = photo.mime ? await getClip(photo.id) : null;
  if (clip) await post(clip, `?to=${encodeURIComponent(share.id)}`).catch(() => undefined);

  updatePhoto(photo.id, { share });
  return share;
}

const live = (share?: Share) => Boolean(share && share.expiresAt > Date.now());

/**
 * The QR code a visitor scans to take the photo home. It uploads the photo
 * when it has no live link, and shows how long the link has left.
 */
export function PhotoQr({ photo }: { photo: BoothPhoto }) {
  const [share, setShare] = useState<Share | undefined>(photo.share);
  const [status, setStatus] = useState<Status>(live(photo.share) ? "ready" : "uploading");
  const [qr, setQr] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  async function upload() {
    setStatus("uploading");
    try {
      const result = await uploadForQr(photo);
      if (result === "off") {
        setStatus("off");
        return;
      }
      setShare(result);
      setNow(Date.now());
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  // A photo without a live link gets one as soon as it is opened.
  useEffect(() => {
    if (live(photo.share)) return;
    let cancelled = false;
    uploadForQr(photo)
      .then((result) => {
        if (cancelled) return;
        if (result === "off") setStatus("off");
        else {
          setShare(result);
          setNow(Date.now());
          setStatus("ready");
        }
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
    // Once per photo: the dialog remounts this for each one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo.id]);

  useEffect(() => {
    if (!share) return;
    let cancelled = false;
    const url = `${window.location.origin}/photo/${share.id}`;
    QRCode.toDataURL(url, {
      margin: 1,
      width: 480,
      errorCorrectionLevel: "M",
      color: { dark: "#1e2435", light: "#ffffff" },
    }).then((data) => !cancelled && setQr(data));
    return () => {
      cancelled = true;
    };
  }, [share]);

  // Count the hour down, and drop the code once it is up.
  useEffect(() => {
    if (status !== "ready") return;
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [status]);

  if (status === "off") return null;
  const expired = status === "expired" || (status === "ready" && share !== undefined && share.expiresAt <= now);
  const minutes = share ? Math.max(1, Math.ceil((share.expiresAt - now) / 60_000)) : 0;

  return (
    <div className="flex w-full flex-col items-center gap-3 rounded-card bg-krem p-4 text-center sm:w-56 sm:shrink-0">
      <p className="text-[0.9375rem] font-bold text-foreground">Scan to save on your phone</p>
      <div className="flex aspect-square w-44 items-center justify-center rounded-xl border-[1.5px] border-garis bg-surface p-2 sm:w-full">
        {status === "ready" && !expired && qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR code that opens this photo on a phone" className="size-full [image-rendering:pixelated]" />
        ) : status === "uploading" || (status === "ready" && !qr) ? (
          <span className="text-sm text-muted-foreground">Making a QR code…</span>
        ) : (
          <span className="px-2 text-sm text-muted-foreground">
            {expired ? "This QR code has expired." : "Couldn’t upload the photo."}
          </span>
        )}
      </div>
      {status === "ready" && !expired ? (
        <p className="text-xs text-muted-foreground">
          Works for {minutes} more {minutes === 1 ? "minute" : "minutes"}, then the photo is deleted.
        </p>
      ) : null}
      {expired || status === "error" ? (
        <button
          type="button"
          onClick={upload}
          className={cn(buttonVariants({ variant: "secondary", size: "compact" }), "cursor-pointer")}
        >
          {expired ? "New QR code" : "Try again"}
        </button>
      ) : null}
    </div>
  );
}
