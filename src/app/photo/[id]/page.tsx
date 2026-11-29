import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { SavePhoto } from "@/components/photobooth/save-photo";
import { AppStoreButton } from "@/components/ui/app-store-button";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { lookupSharedPhoto } from "@/lib/photobooth/share";

export const metadata: Metadata = {
  title: "Your photobooth picture",
  robots: { index: false, follow: false },
};

/** Where a booth photo's QR code lands, on the visitor's own phone. */
export default async function SharedPhotoPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const found = await lookupSharedPhoto(id);

  if (found.status !== "ok") {
    return (
      <section className="py-14">
        <Container className="flex max-w-xl flex-col items-center gap-4 text-center">
          <Image src="/art/kipli-sad.svg" alt="" width={120} height={103} className="h-24 w-auto" />
          <h1 className="text-5xl leading-[0.9] text-balance sm:text-6xl">This photo has gone</h1>
          <p className="text-[1.0625rem] text-pretty">
            Booth photos can be saved for one hour after they are taken, then they are deleted for
            good. Next time, save it while Kipli is still smiling.
          </p>
          <AppStoreButton className="mt-2" />
        </Container>
      </section>
    );
  }

  const minutes = found.minutesLeft;

  return (
    <section className="py-8 sm:py-12">
      <Container className="flex max-w-xl flex-col items-center gap-5 text-center">
        <div className="flex flex-col items-center gap-1.5">
          <Eyebrow>Kotek photobooth</Eyebrow>
          <h1 className="text-5xl leading-[0.9] text-balance sm:text-6xl">Your photo</h1>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/photobooth/${id}`}
          alt="Your photo in its Kotek frame"
          className="max-h-[62svh] w-auto max-w-full rounded-xl shadow-[0_6px_0_var(--garis)]"
        />

        <SavePhoto id={id} />

        <p className="text-sm text-muted-foreground text-pretty">
          This link stops working in {minutes} {minutes === 1 ? "minute" : "minutes"}, and the
          photo is deleted. On iPhone you can also press and hold the photo, then tap Save to Photos.
        </p>
      </Container>
    </section>
  );
}
