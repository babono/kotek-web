"use client";

import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const VIDEO_TYPES = { mp4: "video/mp4", webm: "video/webm" } as const;
type Part = "photo" | "video";

/** Fetches a part whole: the share sheet needs a file, and iPhone Safari won't play a video it can't seek. */
function useFile(src: string | null, name: string, type: string) {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    let made: string | null = null;
    fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("gone"))))
      .then((blob) => {
        if (cancelled) return;
        setFile(new File([blob], name, { type }));
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [src, name, type]);
  return { file, url };
}

/**
 * The shared photo on the visitor's phone, its live video when it has one,
 * and a button to save each. Where the share sheet takes files it opens
 * that, which has Save Image or Save Video; elsewhere it downloads.
 */
export function SharedPhoto({ id, video }: { id: string; video: keyof typeof VIDEO_TYPES | null }) {
  const base = `/api/photobooth/${id}`;
  const stem = `kotek-photobooth-${id.slice(0, 8)}`;
  const photo = useFile(base, `${stem}.jpg`, "image/jpeg");
  const clip = useFile(video ? `${base}?video` : null, `${stem}.${video ?? "mp4"}`, VIDEO_TYPES[video ?? "mp4"]);
  const [showing, setShowing] = useState<Part>("photo");
  const [busy, setBusy] = useState<Part | null>(null);

  function download(part: Part) {
    const a = document.createElement("a");
    a.href = part === "video" ? `${base}?video&download` : `${base}?download`;
    a.download = part === "video" ? `${stem}.${video}` : `${stem}.jpg`;
    document.body.append(a);
    a.click();
    a.remove();
  }

  async function save(part: Part) {
    const file = part === "video" ? clip.file : photo.file;
    setBusy(part);
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      download(part);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      download(part);
    } finally {
      setBusy(null);
    }
  }

  const media = "max-h-[58svh] w-auto max-w-full rounded-xl shadow-[0_6px_0_var(--garis)]";
  const tab = (part: Part, label: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={showing === part}
      onClick={() => setShowing(part)}
      className={cn(
        buttonVariants({ variant: showing === part ? "selected" : "secondary", size: "compact" }),
        "cursor-pointer",
      )}
    >
      {label}
    </button>
  );

  return (
    <>
      {video ? (
        <div role="radiogroup" aria-label="Show" className="flex gap-2">
          {tab("photo", "Photo")}
          {tab("video", "Live video")}
        </div>
      ) : null}

      {showing === "video" ? (
        clip.url ? (
          <video
            src={clip.url}
            poster={photo.url ?? undefined}
            autoPlay
            loop
            muted
            playsInline
            aria-label="Your live photo in its Kotek frame"
            className={media}
          />
        ) : (
          <div className="flex aspect-[4/5] w-full max-w-sm items-center justify-center rounded-xl bg-krem text-sm text-muted-foreground">
            Loading the video…
          </div>
        )
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={base} alt="Your photo in its Kotek frame" className={media} />
      )}

      <div className="flex flex-wrap justify-center gap-2.5">
        <button
          type="button"
          onClick={() => save("photo")}
          disabled={busy !== null}
          className={cn(buttonVariants({ size: "large" }), "cursor-pointer")}
        >
          Save photo
        </button>
        {video ? (
          <button
            type="button"
            onClick={() => save("video")}
            disabled={busy !== null}
            className={cn(buttonVariants({ variant: "secondary", size: "large" }), "cursor-pointer")}
          >
            Save video
          </button>
        ) : null}
      </div>
    </>
  );
}
