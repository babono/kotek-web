"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { TONE, WheelFace } from "@/components/wheel/wheel-face";
import { toneNames, wheelCopy as copy } from "@/content/wheel";
import {
  DEFAULT_CONFIG,
  LIMITS,
  TONES,
  layoutWedges,
  problemWith,
  realOdds,
  totalChance,
  type Prize,
  type Tone,
  type WheelConfig,
} from "@/lib/wheel";
import { cn } from "@/lib/utils";

const field =
  "min-h-12 w-full rounded-xl border-[1.5px] border-garis bg-surface px-3.5 text-[1.0625rem] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Chance is typed as text, so a half-typed "0." or an empty box is allowed while editing. */
type Draft = Omit<Prize, "chance"> & { chance: string };

const toDraft = (config: WheelConfig): Draft[] =>
  config.prizes.map((p) => ({ ...p, chance: String(p.chance) }));

const parseChance = (text: string) => {
  const n = Number(text.replace(",", "."));
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
};

const pct = (n: number) => {
  const rounded = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
  return `${rounded}%`;
};

/** The next colour not on the wheel yet, so a new prize stands apart. */
function freeTone(drafts: Draft[]): Tone {
  return TONES.find((t) => !drafts.some((d) => d.tone === t)) ?? TONES[drafts.length % TONES.length];
}

export function WheelSetup({
  config,
  onSave,
  onCancel,
}: {
  config: WheelConfig;
  onSave: (config: WheelConfig) => void;
  onCancel: () => void;
}) {
  const [drafts, setDrafts] = useState<Draft[]>(() => toDraft(config));
  const [grandId, setGrandId] = useState<string | null>(config.grandId);

  const built: WheelConfig = {
    prizes: drafts.map((d) => ({ ...d, name: d.name.trim(), chance: parseChance(d.chance) })),
    grandId: drafts.some((d) => d.id === grandId) ? grandId : null,
  };
  const odds = realOdds(built.prizes);
  const total = totalChance(built.prizes);
  const pies = built.prizes.reduce((sum, p) => sum + p.pies, 0);
  const problem = problemWith(built);
  const roundedTotal = Math.round(total * 10) / 10;

  function edit(id: string, change: Partial<Draft>) {
    setDrafts((list) => list.map((d) => (d.id === id ? { ...d, ...change } : d)));
  }

  function add() {
    setDrafts((list) => [
      ...list,
      { id: crypto.randomUUID(), name: "", chance: "0", pies: 1, tone: freeTone(list) },
    ]);
  }

  function remove(id: string) {
    setDrafts((list) => list.filter((d) => d.id !== id));
    if (grandId === id) setGrandId(null);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <h2 id="wheel-setup-title" className="text-[2.5rem] leading-none">
            {copy.setupTitle}
          </h2>
          <p className="mt-2 text-[0.9375rem] text-pretty">{copy.setupIntro}</p>
        </div>

        <ol className="flex flex-col gap-3">
          {drafts.map((d, i) => {
            const id = `prize-${d.id}`;
            const isGrand = grandId === d.id;
            return (
              <li
                key={d.id}
                className={cn(
                  "flex flex-col gap-3 rounded-card border-[1.5px] bg-krem p-4",
                  isGrand ? "border-[var(--kuning-edge)]" : "border-transparent",
                )}
              >
                <div className="flex items-end gap-2.5">
                  <span
                    aria-hidden
                    className="mb-1 size-10 shrink-0 rounded-full border-b-4"
                    style={{ background: TONE[d.tone].face, borderColor: TONE[d.tone].base }}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <label htmlFor={`${id}-name`} className="text-sm font-semibold text-foreground">
                      {copy.prizeName} {i + 1}
                    </label>
                    <input
                      id={`${id}-name`}
                      value={d.name}
                      maxLength={LIMITS.name}
                      autoComplete="off"
                      placeholder="e.g. Tote bag"
                      onChange={(e) => edit(d.id, { name: e.target.value })}
                      className={cn(field, !d.name.trim() && "border-destructive")}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(d.id)}
                    disabled={drafts.length <= 1}
                    aria-label={copy.removePrize(d.name)}
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "regular" }),
                      "size-12 shrink-0 cursor-pointer px-0 text-xl",
                    )}
                  >
                    ×
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[1fr_auto_auto]">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-chance`} className="text-sm font-semibold text-foreground">
                      {copy.chance}
                    </label>
                    <div className="relative">
                      <input
                        id={`${id}-chance`}
                        inputMode="decimal"
                        value={d.chance}
                        autoComplete="off"
                        onChange={(e) => edit(d.id, { chance: e.target.value.replace(/[^\d.,]/g, "") })}
                        className={cn(field, "pr-9 tabular-nums")}
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground">
                        %
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span id={`${id}-pies`} className="text-sm font-semibold text-foreground">
                      {copy.pies}
                    </span>
                    <div role="group" aria-labelledby={`${id}-pies`} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Fewer pies for ${d.name || "this prize"}`}
                        disabled={d.pies <= 1}
                        onClick={() => edit(d.id, { pies: d.pies - 1 })}
                        className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "size-12 cursor-pointer px-0 text-xl")}
                      >
                        −
                      </button>
                      <output aria-live="polite" className="w-8 text-center text-xl font-bold text-foreground tabular-nums">
                        {d.pies}
                      </output>
                      <button
                        type="button"
                        aria-label={`More pies for ${d.name || "this prize"}`}
                        disabled={d.pies >= LIMITS.pies}
                        onClick={() => edit(d.id, { pies: d.pies + 1 })}
                        className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "size-12 cursor-pointer px-0 text-xl")}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="col-span-2 flex items-baseline gap-2 sm:col-span-1 sm:min-w-20 sm:flex-col sm:items-end sm:justify-end sm:gap-1.5">
                    <span className="text-sm font-semibold text-foreground">Real odds</span>
                    <span className="flex items-center text-xl font-bold text-foreground tabular-nums sm:min-h-12">
                      {pct(odds[i] ?? 0)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <fieldset className="flex items-center gap-2">
                    <legend className="sr-only">
                      {copy.colour} for {d.name || "this prize"}
                    </legend>
                    {TONES.map((tone) => (
                      <label key={tone} className="cursor-pointer" title={toneNames[tone]}>
                        <input
                          type="radio"
                          name={`${id}-tone`}
                          value={tone}
                          checked={d.tone === tone}
                          onChange={() => edit(d.id, { tone })}
                          className="peer sr-only"
                        />
                        <span className="sr-only">{toneNames[tone]}</span>
                        <span
                          aria-hidden
                          className="block size-9 rounded-full border-b-4 ring-offset-2 ring-offset-krem peer-checked:ring-[2.5px] peer-checked:ring-ireng peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring"
                          style={{ background: TONE[tone].face, borderColor: TONE[tone].base }}
                        />
                      </label>
                    ))}
                  </fieldset>

                  <label className="flex cursor-pointer items-center gap-2 text-[0.9375rem] font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={isGrand}
                      onChange={(e) => setGrandId(e.target.checked ? d.id : null)}
                      className="size-5 accent-[var(--kuning-edge)]"
                    />
                    {copy.grand}
                  </label>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={add}
            disabled={drafts.length >= LIMITS.prizes}
            className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "cursor-pointer")}
          >
            + {copy.addPrize}
          </button>
          <p className="text-[0.9375rem] font-semibold text-foreground tabular-nums">{copy.totalPies(pies)}</p>
        </div>

        {total > 0 && Math.abs(total - 100) > 0.05 ? (
          <p className="rounded-xl bg-kayu px-4 py-3 text-[0.9375rem] text-foreground">{copy.scaled(roundedTotal)}</p>
        ) : null}

        <div className="rounded-xl border-[1.5px] border-dashed border-garis px-4 py-3">
          <p className="text-[0.9375rem] font-bold text-foreground">{copy.trickTitle}</p>
          <p className="mt-1 text-sm text-pretty">{built.grandId ? copy.trick : copy.noGrand}</p>
        </div>

        {problem ? (
          <p role="alert" className="text-[0.9375rem] font-semibold text-destructive">
            {problem}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={Boolean(problem)}
            onClick={() => onSave(built)}
            className={cn(buttonVariants({ size: "regular" }), "cursor-pointer")}
          >
            {copy.save}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "cursor-pointer")}
          >
            {copy.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              setDrafts(toDraft(DEFAULT_CONFIG));
              setGrandId(DEFAULT_CONFIG.grandId);
            }}
            className="ml-auto cursor-pointer text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {copy.restore}
          </button>
        </div>
      </div>

      <div className="order-first lg:order-none">
        <div className="flex flex-col items-center gap-2 lg:sticky lg:top-0">
          <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">{copy.preview}</p>
          <WheelFace
            wedges={problem && pies > LIMITS.totalPies ? [] : layoutWedges(built)}
            className="h-auto w-56 lg:w-full"
            label="Preview of the wheel as set up"
          />
        </div>
      </div>
    </div>
  );
}
