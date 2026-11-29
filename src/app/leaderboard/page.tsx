import type { Metadata } from "next";
import { Leaderboard } from "@/components/leaderboard/leaderboard";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { leaderboardCopy } from "@/content/leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "The Kotek challenge: who plays the piece most accurately.",
  robots: { index: false, follow: false },
};

export default function LeaderboardPage() {
  return (
    <section id="leaderboard" className="py-10 sm:py-14">
      <Container className="flex flex-col gap-8">
        <div className="flex max-w-2xl flex-col gap-1.5">
          <Eyebrow>{leaderboardCopy.eyebrow}</Eyebrow>
          <h1 className="text-5xl leading-[0.9] text-balance sm:text-6xl">{leaderboardCopy.title}</h1>
          <p className="mt-2 text-[1.0625rem] text-pretty">{leaderboardCopy.intro}</p>
        </div>
        <Leaderboard />
      </Container>
    </section>
  );
}
