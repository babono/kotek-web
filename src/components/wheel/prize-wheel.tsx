"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { WheelFace } from "@/components/wheel/wheel-face";
import { WheelSetup } from "@/components/wheel/wheel-setup";
import { buttonVariants } from "@/components/ui/button";
import { wheelCopy as copy } from "@/content/wheel";
import {
  getConfig,
  getServerConfig,
  layoutWedges,
  pickGrandIndex,
  pickWeightedIndex,
  saveConfig,
  subscribe,
  type Wedge,
} from "@/lib/wheel";
import { cn } from "@/lib/utils";

/** Three taps on the hub inside this long arm the grand prize. */
const TAPS = 3;
const TAP_WINDOW_MS = 900;

/** How long a full-power charge takes, and what it buys you. */
const CHARGE_MS = 1600;
const MIN_POWER = 0.05;
/*
 * Turns vary far more than duration, so power changes how fast the wheel
 * whips round rather than only how long it keeps going. Matching the two
 * ranges (as before) left the average speed identical at every power.
 */
const SPIN_MS = { min: 2200, max: 6500 };
const TURNS = { min: 0, max: 14 };
/** A softer curve for a weak flick, a snappier one at full power. */
const EASE_POWER = { min: 2.2, max: 3.8 };

/** Pointer spring: stiff enough to snap back between dividers. */
const STIFFNESS = 320;
const DAMPING = 13;
const MAX_DEFLECTION = 21;
/** How much of a wedge the divider stays in contact with the pointer for. */
const CONTACT = 0.28;

const easeOut = (t: number, exponent: number) => 1 - Math.pow(1 - t, exponent);

/**
 * Draws the prize and works out how far to turn to land on it. Lives outside
 * the component because it is deliberately impure. `forced` is the wedge the
 * operator's grand-prize trick picked, if armed.
 */
function planSpin(fromAngle: number, charge: number, wedges: Wedge[], forced: number | null) {
  const slice = 360 / wedges.length;
  const index = forced ?? pickWeightedIndex(wedges.map((w) => w.weight));
  const wedge = wedges[index];

  const centre = index * slice + slice / 2;
  const jitter = (Math.random() - 0.5) * slice * 0.55;
  const target = ((-(centre + jitter) % 360) + 360) % 360;
  const current = ((fromAngle % 360) + 360) % 360;

  let delta = target - current;
  if (delta <= 0) delta += 360;
  delta += 360 * Math.round(TURNS.min + charge * (TURNS.max - TURNS.min));

  return {
    wedge,
    slice,
    delta,
    duration: SPIN_MS.min + charge * (SPIN_MS.max - SPIN_MS.min),
    exponent: EASE_POWER.min + charge * (EASE_POWER.max - EASE_POWER.min),
  };
}

type Phase = "idle" | "charging" | "spinning";

export function PrizeWheel() {
  const config = useSyncExternalStore(subscribe, getConfig, getServerConfig);
  const wedges = useMemo(() => layoutWedges(config), [config]);
  const hasGrand = wedges.some((w) => w.grand);

  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<Wedge | null>(null);
  const [armed, setArmed] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const taps = useRef<number[]>([]);

  const wheelRef = useRef<SVGGElement>(null);
  const pointerRef = useRef<SVGGElement>(null);
  const gaugeRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const setupRef = useRef<HTMLDialogElement>(null);

  // Transient animation values: kept in refs so a 60fps spin never re-renders.
  const angle = useRef(0);
  const power = useRef(0);
  const frame = useRef(0);
  const pointerAngle = useRef(0);
  const pointerVel = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // The trick goes away with the grand prize it points at.
  const live = armed && hasGrand;

  function toggleArmed() {
    if (!hasGrand || phase === "spinning") return;
    setArmed((a) => !a);
  }

  function hubTap() {
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < TAP_WINDOW_MS), now];
    if (taps.current.length >= TAPS) {
      taps.current = [];
      toggleArmed();
    }
  }

  // G arms it from a keyboard, unless someone is typing or a popup is open.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "g" || event.repeat) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], dialog")) return;
      toggleArmed();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function setGauge(value: number) {
    if (gaugeRef.current) gaugeRef.current.style.width = `${value * 100}%`;
  }

  function prefersReducedMotion() {
    return (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    );
  }

  function startCharging() {
    if (phase !== "idle") return;
    setPhase("charging");
    setResult(null);

    let startedAt = 0;
    const tick = (now: number) => {
      if (startedAt === 0) startedAt = now;
      power.current = Math.min(1, (now - startedAt) / CHARGE_MS);
      setGauge(power.current);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  function release() {
    if (phase !== "charging") return;
    cancelAnimationFrame(frame.current);
    spin(Math.max(MIN_POWER, power.current));
  }

  function spin(charge: number) {
    // The prize is drawn by weight first (or forced by the trick); power only
    // changes how long the wheel takes to get there, never where it lands.
    const forced = live ? pickGrandIndex(wedges) : null;
    setArmed(false);
    const { wedge, slice, delta, duration, exponent } = planSpin(
      angle.current,
      charge,
      wedges,
      forced,
    );
    const from = angle.current;

    setPhase("spinning");

    if (prefersReducedMotion()) {
      angle.current = from + delta;
      if (wheelRef.current) {
        wheelRef.current.style.transform = `rotate(${angle.current}deg)`;
      }
      finish(wedge);
      return;
    }

    let startedAt = 0;
    let previous = 0;

    const tick = (now: number) => {
      if (startedAt === 0) {
        startedAt = now;
        previous = now;
      }
      const dt = Math.min((now - previous) / 1000, 1 / 30);
      previous = now;

      const t = Math.min(1, (now - startedAt) / duration);
      const nextAngle = from + delta * easeOut(t, exponent);
      angle.current = nextAngle;

      if (wheelRef.current) {
        wheelRef.current.style.transform = `rotate(${nextAngle}deg)`;
      }

      /*
       * The pointer rides over the dividers like a flapper over pegs. A
       * divider physically holds it aside while passing (`push`), and between
       * dividers a spring snaps it back — so it flutters when the wheel is
       * fast and ticks distinctly as it slows.
       */
      const frac = (((nextAngle / slice) % 1) + 1) % 1;
      const push = MAX_DEFLECTION * Math.max(0, 1 - frac / CONTACT);

      const acceleration =
        -STIFFNESS * pointerAngle.current - DAMPING * pointerVel.current;
      pointerVel.current += acceleration * dt;
      let next = pointerAngle.current + pointerVel.current * dt;

      if (next < push) {
        // Held aside by the divider; it cannot fall through it.
        next = push;
        pointerVel.current = 0;
      }

      pointerAngle.current = Math.max(-7, Math.min(MAX_DEFLECTION, next));
      if (pointerRef.current) {
        pointerRef.current.style.transform = `rotate(${pointerAngle.current}deg)`;
      }

      if (t < 1) {
        frame.current = requestAnimationFrame(tick);
        return;
      }

      pointerAngle.current = 0;
      pointerVel.current = 0;
      if (pointerRef.current) pointerRef.current.style.transform = "rotate(0deg)";
      finish(wedge);
    };

    frame.current = requestAnimationFrame(tick);
  }

  function finish(wedge: Wedge) {
    power.current = 0;
    setGauge(0);
    setResult(wedge);
    setPhase("idle");
    dialogRef.current?.showModal();
  }

  const busy = phase === "spinning";
  const label =
    phase === "spinning"
      ? "Spinning…"
      : phase === "charging"
        ? "Release to spin"
        : result
          ? "Hold to spin again"
          : "Hold to spin";

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-6">
      {/* Centres the wheel in whatever space is left once it hits its cap. */}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center">
        <WheelFace
          wedges={wedges}
          wheelRef={wheelRef}
          pointerRef={pointerRef}
          armed={live}
          onHubTap={hubTap}
          label={`Prize wheel with ${wedges.length} wedges: ${config.prizes
            .map((p) => `${p.pies} ${p.name}`)
            .join(", ")}.`}
        />
      </div>

      {/* Power gauge */}
      <div className="flex w-full max-w-xs shrink-0 items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full border border-border bg-card">
          <div
            ref={gaugeRef}
            style={{ width: "0%" }}
            className="h-full rounded-full bg-primary transition-[background-color]"
          />
        </div>
        <span className="text-[0.65rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Power
        </span>
      </div>

      <button
        type="button"
        disabled={busy}
        onPointerDown={startCharging}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) startCharging();
          }
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") release();
        }}
        className={cn(
          buttonVariants({ variant: "primary" }),
          "min-w-52 shrink-0 select-none disabled:cursor-not-allowed disabled:opacity-60",
        )}
      >
        {label}
      </button>

      <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-2">
        <p className="text-center text-xs text-subtle-foreground">
          Hold the button to build power. The longer you hold, the longer it spins.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setSetupOpen(true);
            setupRef.current?.showModal();
          }}
          className="cursor-pointer text-xs font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-50"
        >
          {copy.setUp}
        </button>
      </div>

      {/* Native <dialog> so focus trapping and Esc come for free. */}
      <dialog
        ref={dialogRef}
        aria-labelledby="prize-title"
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="pop-dialog m-auto w-[min(22rem,calc(100vw-2rem))] overscroll-contain rounded-card border border-border bg-background p-8 text-center shadow-2xl backdrop:bg-foreground/60"
      >
        <p
          className={cn(
            "text-xs font-semibold tracking-[0.2em] uppercase",
            result?.grand ? "text-gold-text" : "text-accent",
          )}
        >
          {result?.grand ? copy.wonGrand : copy.won}
        </p>
        <p id="prize-title" className="mt-2 font-display text-3xl text-foreground">
          {result?.prize.name ?? ""}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{copy.claim}</p>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className={cn(buttonVariants({ variant: "primary" }), "mt-6 w-full")}
        >
          {copy.close}
        </button>
      </dialog>

      <dialog
        ref={setupRef}
        aria-labelledby="wheel-setup-title"
        // Mounting the editor only while open gives it a fresh draft each time.
        onClose={() => setSetupOpen(false)}
        className="pop-dialog m-auto max-h-[calc(100svh-2rem)] w-[min(60rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-[1.75rem] bg-surface p-5 text-body backdrop:bg-ireng/70 sm:p-7"
      >
        {setupOpen ? (
          <WheelSetup
            config={config}
            onCancel={() => setupRef.current?.close()}
            onSave={(next) => {
              saveConfig(next);
              setArmed(false);
              setupRef.current?.close();
            }}
          />
        ) : null}
      </dialog>
    </div>
  );
}
