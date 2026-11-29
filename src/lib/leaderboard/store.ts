/**
 * The exhibition leaderboard, kept in this browser's localStorage and nowhere
 * else. Each entry is one try, typed in from the app's result screen.
 */

export type Entry = {
  id: string;
  name: string;
  /** Percent, 0 to 100, as the app shows it. */
  accuracy: number;
  /** Notes landed. */
  notes: number;
  /** Best streak of on-beat notes. */
  streak: number;
  createdAt: number;
};

export type Ranked = Entry & { rank: number; tries: number };

const KEY = "kotek:leaderboard:v1";
const EVENT = "kotek:leaderboard";
const EMPTY: Entry[] = [];

let cache: { raw: string | null; entries: Entry[] } = { raw: null, entries: [] };

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getEntries(): Entry[] {
  const raw = read();
  if (raw !== cache.raw) {
    let entries: Entry[] = [];
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) entries = parsed as Entry[];
    } catch {
      entries = [];
    }
    cache = { raw, entries };
  }
  return cache.entries;
}

export function getServerEntries(): Entry[] {
  return EMPTY;
}

/** Also fires for changes made in another tab, so a big screen stays live. */
export function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(entries: Entry[]) {
  if (entries.length) localStorage.setItem(KEY, JSON.stringify(entries));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function addEntry(entry: Omit<Entry, "id" | "createdAt">): Entry {
  const full: Entry = { ...entry, id: crypto.randomUUID(), createdAt: Date.now() };
  write([...getEntries(), full]);
  return full;
}

export function removeEntry(id: string) {
  write(getEntries().filter((e) => e.id !== id));
}

export function clearEntries() {
  write([]);
}

/**
 * Accuracy first, since everyone plays the same piece; the longer streak
 * breaks a tie, then more notes landed, then whoever got there first.
 */
export function compare(a: Entry, b: Entry) {
  return (
    b.accuracy - a.accuracy ||
    b.streak - a.streak ||
    b.notes - a.notes ||
    a.createdAt - b.createdAt
  );
}

const same = (a: Entry, b: Entry) =>
  a.accuracy === b.accuracy && a.streak === b.streak && a.notes === b.notes;

export const playerKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Ranks the entries, sharing a place on an exact tie (1, 1, 3). With
 * `bestOnly`, each player shows once, by their best try.
 */
export function rank(entries: Entry[], bestOnly: boolean): Ranked[] {
  // How often each player tried, and how they first spelt their name.
  const tries = new Map<string, number>();
  const spelling = new Map<string, string>();
  for (const e of entries) {
    const k = playerKey(e.name);
    tries.set(k, (tries.get(k) ?? 0) + 1);
    if (!spelling.has(k)) spelling.set(k, e.name);
  }

  let list = [...entries].sort(compare);
  if (bestOnly) {
    const seen = new Set<string>();
    list = list.filter((e) => {
      const k = playerKey(e.name);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  const ranked: Ranked[] = [];
  list.forEach((e, i) => {
    const prev = ranked[i - 1];
    const place = prev && same(prev, e) ? prev.rank : i + 1;
    const k = playerKey(e.name);
    ranked.push({
      ...e,
      name: bestOnly ? (spelling.get(k) ?? e.name) : e.name,
      rank: place,
      tries: tries.get(k) ?? 1,
    });
  });
  return ranked;
}

export function toCsv(entries: Entry[]) {
  const quote = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = rank(entries, false).map((e) =>
    [e.rank, quote(e.name), e.accuracy, e.streak, e.notes, new Date(e.createdAt).toISOString()].join(","),
  );
  return ["rank,name,accuracy,best_streak,notes,time", ...rows].join("\n");
}
