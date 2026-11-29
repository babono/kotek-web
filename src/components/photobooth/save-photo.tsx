"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Saves the booth photo on the visitor's phone. Where the share sheet takes
 * files it opens that, which has Save Image; elsewhere it downloads.
 */
export function SavePhoto({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const href = `/api/photobooth/${id}?download`;
  const name = `kotek-photobooth-${id.slice(0, 8)}.jpg`;

  function download() {
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
  }

  async function save() {
    setBusy(true);
    try {
      const response = await fetch(`/api/photobooth/${id}`);
      if (!response.ok) throw new Error("gone");
      const file = new File([await response.blob()], name, { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) {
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

  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className={cn(buttonVariants({ size: "large" }), "cursor-pointer")}
      >
        Save photo
      </button>
      <a
        href={href}
        download={name}
        className={cn(buttonVariants({ variant: "secondary", size: "large" }))}
      >
        Download
      </a>
    </div>
  );
}
