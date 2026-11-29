/**
 * The prize wheel's setup: which prizes, how likely each is, and how many
 * wedges ("pies") each takes on the wheel. It is kept in this browser's
 * localStorage, so the booth sets it once and it stays.
 *
 * Chance and pies are separate on purpose: the wedges are drawn the same
 * size, so a prize can look common on the wheel and still be rare.
 */

export const TONES = ["merah", "sangsih", "kuning", "pandan", "kayu", "ireng"] as const;
export type Tone = (typeof TONES)[number];

export type Prize = {
  id: string;
  name: string;
  /** Percent. The prizes' chances are scaled to add to 100 when they don't. */
  chance: number;
  /** How many wedges it takes on the wheel. */
  pies: number;
  tone: Tone;
};

export type WheelConfig = {
  prizes: Prize[];
  /** The prize the operator's secret tap forces, if any. */
  grandId: string | null;
};

/** One wedge on the wheel. */
export type Wedge = { key: string; prize: Prize; weight: number; grand: boolean };

export const LIMITS = {
  prizes: 8,
  pies: 12,
  totalPies: 24,
  minTotalPies: 2,
  name: 14,
} as const;

export const DEFAULT_CONFIG: WheelConfig = {
  prizes: [
    { id: "sticker", name: "Sticker", chance: 54, pies: 5, tone: "sangsih" },
    { id: "candy", name: "Candy", chance: 44, pies: 4, tone: "merah" },
    { id: "keychain", name: "Keychain", chance: 2, pies: 1, tone: "kuning" },
  ],
  grandId: "keychain",
};

const KEY = "kotek:wheel:v1";
const EVENT = "kotek:wheel";

let cache: { raw: string | null; config: WheelConfig } = { raw: null, config: DEFAULT_CONFIG };

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Anything read back from storage is checked; a broken setup falls back to the default. */
function sanitize(value: unknown): WheelConfig | null {
  if (!value || typeof value !== "object") return null;
  const { prizes, grandId } = value as Partial<WheelConfig>;
  if (!Array.isArray(prizes) || prizes.length === 0) return null;
  const clean: Prize[] = [];
  for (const p of prizes.slice(0, LIMITS.prizes)) {
    if (!p || typeof p !== "object" || typeof p.id !== "string" || typeof p.name !== "string") return null;
    clean.push({
      id: p.id,
      name: p.name.slice(0, LIMITS.name),
      chance: Number.isFinite(p.chance) ? clamp(p.chance, 0, 100) : 0,
      pies: Number.isFinite(p.pies) ? clamp(Math.round(p.pies), 1, LIMITS.pies) : 1,
      tone: TONES.includes(p.tone) ? p.tone : "merah",
    });
  }
  const grand = clean.some((p) => p.id === grandId) ? (grandId as string) : null;
  return { prizes: clean, grandId: grand };
}

export function getConfig(): WheelConfig {
  const raw = read();
  if (raw !== cache.raw) {
    let config = DEFAULT_CONFIG;
    try {
      config = (raw && sanitize(JSON.parse(raw))) || DEFAULT_CONFIG;
    } catch {
      config = DEFAULT_CONFIG;
    }
    cache = { raw, config };
  }
  return cache.config;
}

export function getServerConfig(): WheelConfig {
  return DEFAULT_CONFIG;
}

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

export function saveConfig(config: WheelConfig) {
  try {
    localStorage.setItem(KEY, JSON.stringify(config));
  } catch {
    // Private mode: the setup holds for this visit only.
    cache = { raw: cache.raw, config };
  }
  window.dispatchEvent(new Event(EVENT));
}

export function resetConfig() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    cache = { raw: null, config: DEFAULT_CONFIG };
  }
  window.dispatchEvent(new Event(EVENT));
}

export function totalChance(prizes: Prize[]) {
  return prizes.reduce((sum, p) => sum + p.chance, 0);
}

/** Each prize's real odds, in percent, once the chances are scaled to 100. */
export function realOdds(prizes: Prize[]): number[] {
  const total = totalChance(prizes);
  return prizes.map((p) => (total > 0 ? (p.chance / total) * 100 : 0));
}

/** What would stop the wheel from working, or null when it is fine. */
export function problemWith(config: WheelConfig): string | null {
  const { prizes } = config;
  if (prizes.length === 0) return "Add at least one prize.";
  if (prizes.some((p) => !p.name.trim())) return "Every prize needs a name.";
  const pies = prizes.reduce((sum, p) => sum + p.pies, 0);
  if (pies < LIMITS.minTotalPies) return `The wheel needs at least ${LIMITS.minTotalPies} pies.`;
  if (pies > LIMITS.totalPies) return `The wheel takes ${LIMITS.totalPies} pies at most; this has ${pies}.`;
  if (totalChance(prizes) <= 0) return "At least one prize needs a chance above 0%.";
  return null;
}

/**
 * Lays the wedges out round the wheel so no prize sits next to itself, the
 * last wedge included (it touches the first), whenever that can be done.
 * The prizes go most pies first into every other slot, then into the gaps.
 * A wedge's weight is its prize's chance shared between that prize's pies.
 */
export function layoutWedges(config: WheelConfig): Wedge[] {
  const byPies = config.prizes
    .map((prize, i) => ({ prize, i }))
    .sort((a, b) => b.prize.pies - a.prize.pies || a.i - b.i);
  const queue = byPies.flatMap(({ prize }) =>
    Array.from({ length: prize.pies }, (_, k) => ({ prize, k })),
  );
  const slots: typeof queue = new Array(queue.length);
  let at = 0;
  for (const item of queue) {
    slots[at] = item;
    at += 2;
    if (at >= queue.length) at = 1;
  }
  return slots.map(({ prize, k }) => ({
    key: `${prize.id}-${k}`,
    prize,
    weight: prize.chance / prize.pies,
    grand: prize.id === config.grandId,
  }));
}

/**
 * Picks a wedge by weight. Called before the animation starts; the wheel is
 * then spun so the pointer lands on whatever came out of here.
 */
export function pickWeightedIndex(weights: number[], random: number = Math.random()): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return 0;

  let threshold = random * total;
  for (let i = 0; i < weights.length; i++) {
    threshold -= weights[i];
    if (threshold < 0) return i;
  }

  return weights.length - 1;
}

/** A grand-prize wedge, picked at random when there is more than one. */
export function pickGrandIndex(wedges: Wedge[], random: number = Math.random()): number | null {
  const grand = wedges.flatMap((w, i) => (w.grand ? [i] : []));
  if (!grand.length) return null;
  return grand[Math.floor(random * grand.length)];
}
