"use client";

import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TYPES = { jpg: "image/jpeg", mp4: "video/mp4", webm: "video/webm" } as const;

/**
 * The shared photo or boomerang on the visitor's phone, and the button that
 * saves it. Where the share sheet takes files it opens that, which has Save
 * Image or Save Video; elsewhere it downloads.
 *
 * A boomerang is fetched whole and played from memory: iPhone Safari won't
 * play a video from a server that can't answer range requests.
 */
export function SharedPhoto({ id, ext }: { id: string; ext: keyof typeof TYPES }) {
  const video = ext !== "jpg";
  const src = `/api/photobooth/${id}`;
  const name = `kotek-photobooth-${id.slice(0, 8)}.${ext}`;
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let made: string | null = null;
    fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error("gone"))))
      .then((blob) => {
        if (cancelled) return;
        setFile(new File([blob], name, { type: TYPES[ext] }));
        if (video) {
          made = URL.createObjectURL(blob);
          setUrl(made);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [src, name, ext, video]);

  function download() {
    const a = document.createElement("a");
    a.href = `${src}?download`;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }

  async function save() {
    setBusy(true);
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      download();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      download();
    } finally {
      setBusy(false);
    }
  }

  const media = "max-h-[62svh] w-auto max-w-full rounded-xl shadow-[0_6px_0_var(--garis)]";

  return (
    <>
      {video ? (
        url ? (
          <video src={url} autoPlay loop muted playsInline aria-label="Your boomerang in its Kotek frame" className={media} />
        ) : (
          <div className="flex aspect-[4/5] w-full max-w-sm items-center justify-center rounded-xl bg-krem text-sm text-muted-foreground">
            Loading your boomerang…
          </div>
        )
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="Your photo in its Kotek frame" className={media} />
      )}
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className={cn(buttonVariants({ size: "large" }), "cursor-pointer")}
      >
        {video ? "Save video" : "Save photo"}
      </button>
    </>
  );
}
