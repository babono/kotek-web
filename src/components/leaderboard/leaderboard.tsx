"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { buttonVariants } from "@/components/ui/button";
import { leaderboardCopy as copy } from "@/content/leaderboard";
import {
  addEntry,
  clearEntries,
  getEntries,
  getServerEntries,
  rank,
  removeEntry,
  subscribe,
  toCsv,
  type Ranked,
} from "@/lib/leaderboard/store";
import { cn } from "@/lib/utils";

const field =
  "min-h-12 w-full rounded-xl border-[1.5px] border-garis bg-surface px-3.5 text-[1.0625rem] text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Gold, silver, bronze, then plain. */
const badge = (place: number) =>
  place === 1
    ? "bg-kuning text-ireng"
    : place === 2
      ? "bg-garis text-ireng"
      : place === 3
        ? "bg-kayu text-ireng"
        : "bg-krem text-muted-foreground";

const pct = (n: number) => `${n.toFixed(n % 1 ? 1 : 0)}%`;

type Errors = Partial<Record<"name" | "accuracy" | "notes" | "streak", string>>;

export function Leaderboard() {
  const entries = useSyncExternalStore(subscribe, getEntries, getServerEntries);
  const [bestOnly, setBestOnly] = useState(true);
  const [screen, setScreen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  // The message under the form, and the score it is about: it goes when that
  // score is removed or the board is reset.
  const [notice, setNotice] = useState<{ text: string; id?: string } | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Ranked | null>(null);

  const form = useRef<HTMLFormElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const removeDialog = useRef<HTMLDialogElement>(null);

  const board = useMemo(() => rank(entries, bestOnly), [entries, bestOnly]);

  // A new score scrolls into view, lit up for a moment.
  useEffect(() => {
    if (!lastId) return;
    document.getElementById(`entry-${lastId}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const timer = setTimeout(() => setLastId(null), 6000);
    return () => clearTimeout(timer);
  }, [lastId]);

  useEffect(() => {
    if (!screen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setScreen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim().replace(/\s+/g, " ");
    const accuracy = Number(String(data.get("accuracy") ?? "").replace(",", "."));
    const notesRaw = String(data.get("notes") ?? "").trim();
    const streakRaw = String(data.get("streak") ?? "").trim();
    const notes = Number(notesRaw);
    const streak = Number(streakRaw);

    const next: Errors = {};
    if (!name) next.name = copy.errors.name;
    if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100 || data.get("accuracy") === "")
      next.accuracy = copy.errors.accuracy;
    if (!/^\d+$/.test(notesRaw)) next.notes = copy.errors.notes;
    if (!/^\d+$/.test(streakRaw)) next.streak = copy.errors.streak;
    else if (!next.notes && streak > notes) next.streak = copy.errors.streakOverNotes;
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      const entry = addEntry({ name, accuracy: Math.round(accuracy * 10) / 10, notes, streak });
      const place = rank(getEntries(), false).find((e) => e.id === entry.id)?.rank ?? 0;
      setNotice({ text: copy.added(name, place), id: entry.id });
      setLastId(entry.id);
      form.current?.reset();
      nameInput.current?.focus();
    } catch {
      setNotice({ text: "This browser has no room left. Export the board, then reset it." });
    }
  }

  function exportCsv() {
    const blob = new Blob([toCsv(entries)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kotek-leaderboard-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  function openScreen() {
    setScreen(true);
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  function closeScreen() {
    setScreen(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  }

  // Leaving full screen with the browser's own control leaves the big screen too.
  useEffect(() => {
    const onChange = () => !document.fullscreenElement && setScreen(false);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = (on: boolean) =>
    cn(buttonVariants({ variant: on ? "selected" : "secondary", size: "compact" }), "cursor-pointer");

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
      {/* What the result screen says, typed in by whoever runs the stand. */}
      <form
        ref={form}
        onSubmit={submit}
        noValidate
        className="flex flex-col gap-4 rounded-card bg-krem p-5 sm:p-6 lg:sticky lg:top-24"
      >
        <h2 className="text-[2.25rem] leading-none">{copy.formHeading}</h2>
        <Field
          ref={nameInput}
          label={copy.name}
          name="name"
          error={errors.name}
          maxLength={24}
          enterKeyHint="next"
        />
        <Field
          label={copy.accuracy}
          name="accuracy"
          error={errors.accuracy}
          inputMode="decimal"
          placeholder="87.5"
        />
        <div className="grid grid-cols-2 items-start gap-3">
          <Field label={copy.streak} name="streak" error={errors.streak} inputMode="numeric" placeholder="24" />
          <Field label={copy.notes} name="notes" error={errors.notes} inputMode="numeric" placeholder="96" />
        </div>
        <button type="submit" className={cn(buttonVariants({ size: "large" }), "mt-1 cursor-pointer")}>
          {copy.submit}
        </button>
        <p role="status" className="min-h-6 text-center text-[0.9375rem] font-semibold text-foreground">
          {notice && (!notice.id || entries.some((e) => e.id === notice.id)) ? notice.text : null}
        </p>
      </form>

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[2.25rem] leading-none">{copy.boardHeading}</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setBestOnly(true)} className={toggle(bestOnly)}>
              {copy.bestOnly}
            </button>
            <button type="button" onClick={() => setBestOnly(false)} className={toggle(!bestOnly)}>
              {copy.everyTry}
            </button>
          </div>
        </div>

        {board.length ? (
          <ol className="flex flex-col gap-2">
            {board.map((e) => (
              <Row
                key={e.id}
                entry={e}
                showTries={bestOnly}
                fresh={e.id === lastId}
                onRemove={() => {
                  setRemoving(e);
                  removeDialog.current?.showModal();
                }}
              />
            ))}
          </ol>
        ) : (
          <p className="rounded-card bg-krem px-5 py-8 text-center text-[0.9375rem] text-muted-foreground">
            {copy.empty}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openScreen}
            className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "cursor-pointer")}
          >
            {copy.bigScreen}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!entries.length}
            className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "cursor-pointer")}
          >
            {copy.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => resetDialog.current?.showModal()}
            disabled={!entries.length}
            className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "cursor-pointer")}
          >
            {copy.reset}
          </button>
          <span className="text-sm text-muted-foreground">{copy.localNote}</span>
        </div>
      </section>

      {screen ? <BigScreen board={board.slice(0, 10)} onExit={closeScreen} /> : null}

      <Confirm
        dialog={resetDialog}
        title={copy.resetTitle}
        body={`${copy.resetBody} (${entries.length} ${entries.length === 1 ? "score" : "scores"})`}
        confirm={copy.resetConfirm}
        onConfirm={clearEntries}
      />
      <Confirm
        dialog={removeDialog}
        title={copy.removeTitle}
        body={removing ? `${removing.name} · ${pct(removing.accuracy)} · streak ${removing.streak}` : ""}
        confirm={copy.removeConfirm}
        onConfirm={() => removing && removeEntry(removing.id)}
      />
    </div>
  );
}

function Field({
  label,
  name,
  error,
  ...input
}: { label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement> & {
    ref?: React.Ref<HTMLInputElement>;
  }) {
  const id = `lb-${name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.9375rem] font-semibold text-foreground">
        {label}
      </label>
      <input
        id={id}
        name={name}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(field, error && "border-destructive")}
        {...input}
      />
      {error ? (
        <span id={`${id}-error`} className="text-sm font-semibold text-destructive">
          {error}
        </span>
      ) : null}
    </div>
  );
}

function Row({
  entry: e,
  showTries,
  fresh,
  onRemove,
}: {
  entry: Ranked;
  showTries: boolean;
  fresh: boolean;
  onRemove: () => void;
}) {
  return (
    <li
      id={`entry-${e.id}`}
      className={cn(
        "grid grid-cols-[2.75rem_1fr_auto_auto] items-center gap-x-3 rounded-2xl border-[1.5px] border-garis bg-surface py-2.5 pr-2 pl-2.5 transition-shadow duration-500 sm:grid-cols-[3rem_1fr_6rem_5rem_5rem_auto] sm:gap-x-4",
        fresh && "shadow-[0_0_0_4px_var(--kuning)]",
      )}
    >
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-full text-lg font-extrabold tabular-nums sm:size-12",
          badge(e.rank),
        )}
      >
        {e.rank}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[1.0625rem] font-bold text-foreground">{e.name}</span>
        <span className="block text-[0.8125rem] text-muted-foreground sm:hidden">
          streak {e.streak} · {e.notes} notes
        </span>
        {showTries && e.tries > 1 ? (
          <span className="hidden text-[0.8125rem] text-muted-foreground sm:block">{e.tries} tries</span>
        ) : null}
      </span>
      <Stat label="Accuracy" value={pct(e.accuracy)} strong />
      <Stat label="Streak" value={e.streak} className="hidden sm:flex" />
      <Stat label="Notes" value={e.notes} className="hidden sm:flex" />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${e.name}’s score`}
        className="flex size-9 cursor-pointer items-center justify-center rounded-full text-xl text-muted-foreground hover:bg-krem hover:text-foreground"
      >
        ×
      </button>
    </li>
  );
}

function Stat({
  label,
  value,
  strong,
  className,
}: {
  label: string;
  value: React.ReactNode;
  strong?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex flex-col items-end leading-tight", className)}>
      <span className={cn("tabular-nums text-foreground", strong ? "text-xl font-extrabold" : "text-lg font-bold")}>
        {value}
      </span>
      <span className="text-[0.75rem] text-muted-foreground">{label}</span>
    </span>
  );
}

/** The top ten, large, for a screen beside the stand. It updates live. */
function BigScreen({ board, onExit }: { board: Ranked[]; onExit: () => void }) {
  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex flex-col gap-[2vh] overflow-auto bg-putih px-[4vw] py-[4vh]"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-[clamp(3rem,7vw,7rem)] leading-[0.85]">{copy.title}</h2>
        <button
          type="button"
          onClick={onExit}
          className={cn(buttonVariants({ variant: "secondary", size: "compact" }), "cursor-pointer")}
        >
          {copy.exitScreen}
        </button>
      </div>
      {board.length ? (
        <ol className="flex flex-1 flex-col gap-[1.2vh]">
          {board.map((e) => (
            <li
              key={e.id}
              className={cn(
                "grid flex-1 grid-cols-[auto_1fr_auto_auto_auto] items-center gap-x-[3vw] rounded-[2vh] border-2 border-garis bg-surface px-[2vw] py-[1vh]",
                e.rank === 1 && "border-[var(--kuning-edge)] bg-[color-mix(in_srgb,var(--kuning)_22%,white)]",
              )}
            >
              <span
                className={cn(
                  "flex size-[clamp(2.5rem,6vh,4.5rem)] items-center justify-center rounded-full text-[clamp(1.25rem,3.2vh,2.25rem)] font-extrabold tabular-nums",
                  badge(e.rank),
                )}
              >
                {e.rank}
              </span>
              <span className="truncate text-[clamp(1.25rem,3.6vh,2.75rem)] font-bold text-foreground">
                {e.name}
              </span>
              <ScreenStat label="Accuracy" value={pct(e.accuracy)} strong />
              <ScreenStat label="Streak" value={e.streak} />
              <ScreenStat label="Notes" value={e.notes} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="m-auto text-[clamp(1.25rem,3vh,2rem)] text-muted-foreground">{copy.empty}</p>
      )}
    </div>
  );
}

function ScreenStat({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  return (
    <span
      className={cn(
        "flex flex-col items-end leading-none",
        strong ? "w-[clamp(6rem,13vw,12rem)]" : "w-[clamp(4rem,8vw,7rem)]",
      )}
    >
      <span
        className={cn(
          "tabular-nums text-foreground",
          strong ? "text-[clamp(1.5rem,4.4vh,3.5rem)] font-extrabold" : "text-[clamp(1.125rem,3vh,2.25rem)] font-bold",
        )}
      >
        {value}
      </span>
      <span className="mt-1 text-[clamp(0.75rem,1.6vh,1.125rem)] text-muted-foreground">{label}</span>
    </span>
  );
}

function Confirm({
  dialog,
  title,
  body,
  confirm,
  onConfirm,
}: {
  dialog: React.RefObject<HTMLDialogElement | null>;
  title: string;
  body: string;
  confirm: string;
  onConfirm: () => void;
}) {
  return (
    <dialog
      ref={dialog}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
      className="pop-dialog m-auto w-[min(26rem,calc(100vw-2rem))] rounded-[1.75rem] bg-surface p-6 text-body backdrop:bg-ireng/70"
    >
      <h2 className="text-[2.25rem] leading-none">{title}</h2>
      <p className="mt-2 text-[0.9375rem]">{body}</p>
      <div className="mt-5 flex justify-end gap-2.5">
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className={cn(buttonVariants({ variant: "secondary", size: "regular" }), "cursor-pointer")}
        >
          {copy.cancel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            dialog.current?.close();
          }}
          className={cn(buttonVariants({ size: "regular" }), "cursor-pointer")}
        >
          {confirm}
        </button>
      </div>
    </dialog>
  );
}
