import type { RefObject } from "react";
import type { Tone, Wedge } from "@/lib/wheel";

/** Extra headroom above the circle for the pointer to sit in. */
const VIEW_W = 320;
const VIEW_H = 366;
const CX = 160;
const CY = 200;
const R = 138;
const HUB = 34;
/** The tactile band round the rim, in each wedge's darker base colour. */
const BAND = 11;
/** How far the solid shadow drops, as under Laras's tactile controls. */
const DEPTH = 7;

/** Pointer pivots at its head, so the tip swings when a divider knocks it. */
const HEAD_Y = 22;
const HEAD_R = 17;
const TIP_Y = 72;

/**
 * Each wedge is drawn as a Laras control: a solid Nawa Sanga face on a
 * darker base (the band at the rim), with a tumpal pointing in from the rim.
 */
export const TONE = {
  merah: { face: "#e14b2f", base: "#a93321", text: "#ffffff", tumpal: "#f5b331", inner: "#a93321" },
  sangsih: { face: "#2f4b82", base: "#213660", text: "#ffffff", tumpal: "#f5b331", inner: "#e14b2f" },
  kuning: { face: "#f5b331", base: "#e5a020", text: "#1e2435", tumpal: "#e14b2f", inner: "#fbf6ee" },
  pandan: { face: "#2e9a68", base: "#21754e", text: "#ffffff", tumpal: "#f5b331", inner: "#21754e" },
  kayu: { face: "#f2ddb4", base: "#cdbba3", text: "#1e2435", tumpal: "#e14b2f", inner: "#f5b331" },
  ireng: { face: "#1e2435", base: "#0f131d", text: "#fbf6ee", tumpal: "#f5b331", inner: "#e14b2f" },
} satisfies Record<Tone, { face: string; base: string; text: string; tumpal: string; inner: string }>;

const IRENG = "#1e2435";
const IRENG_BASE = "#0f131d";
const PUTIH = "#fbf6ee";
const KUNING = "#f5b331";
const KRAM = "#f5ede0";

/** Degrees are measured clockwise from 12 o'clock, matching the pointer. */
function pointAt(angle: number, radius: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [+(CX + radius * Math.cos(rad)).toFixed(2), +(CY + radius * Math.sin(rad)).toFixed(2)];
}

function wedgePath(start: number, end: number, outer: number, inner = 0) {
  const large = end - start > 180 ? 1 : 0;
  const [x1, y1] = pointAt(start, outer);
  const [x2, y2] = pointAt(end, outer);
  if (inner <= 0) return `M ${CX} ${CY} L ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} Z`;
  const [x3, y3] = pointAt(end, inner);
  const [x4, y4] = pointAt(start, inner);
  return `M ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`;
}

/** A triangle with its base on an arc at `base` and its tip at `tip`, `half` degrees either side. */
function triangle(mid: number, half: number, base: number, tip: number) {
  const [ax, ay] = pointAt(mid - half, base);
  const [bx, by] = pointAt(mid + half, base);
  const [cx, cy] = pointAt(mid, tip);
  return `M ${ax} ${ay} L ${bx} ${by} L ${cx} ${cy} Z`;
}

/** Four-point star, the grand prize's mark. */
function star(x: number, y: number, r: number) {
  const k = r * 0.32;
  return `M ${x} ${y - r} Q ${x + k} ${y - k} ${x + r} ${y} Q ${x + k} ${y + k} ${x} ${y + r} Q ${x - k} ${y + k} ${x - r} ${y} Q ${x - k} ${y - k} ${x} ${y - r} Z`;
}

/** Studs round the rim, as on the frame of a gangsa. */
const STUDS = Array.from({ length: 16 }, (_, i) => pointAt(i * 22.5 + 11.25, R + 9.5));

/** Where a label sits along the radius, between the hub and the tumpal. */
const LABEL_IN = HUB + 8;
const LABEL_OUT = R - BAND - 24;

export function WheelFace({
  wedges,
  wheelRef,
  pointerRef,
  armed = false,
  onHubTap,
  className = "h-full max-h-[34rem] w-full",
  label,
}: {
  wedges: Wedge[];
  wheelRef?: RefObject<SVGGElement | null>;
  pointerRef?: RefObject<SVGGElement | null>;
  /** Shows the operator, and only someone who knows, that the next spin is fixed. */
  armed?: boolean;
  onHubTap?: () => void;
  className?: string;
  label: string;
}) {
  const count = Math.max(1, wedges.length);
  const slice = 360 / count;
  const labelR = (LABEL_IN + LABEL_OUT) / 2;
  const chordAtLabel = (2 * Math.PI * labelR * slice) / 360;
  // The tumpal narrows on a crowded wheel so it never crosses a divider.
  const tumpalHalf = Math.min(slice * 0.22, 5.5);

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className={className} role="img" aria-label={label}>
      <defs>
        <clipPath id="wheelHubClip">
          <circle cx={CX} cy={CY} r={HUB} />
        </clipPath>
      </defs>

      {/* Static rim on a solid base, so neither spins with the wheel. */}
      <circle cx={CX} cy={CY + DEPTH} r={R + 18} fill={IRENG_BASE} />
      <circle cx={CX} cy={CY} r={R + 18} fill={IRENG} />
      {STUDS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.8" fill={KUNING} />
      ))}

      {/* Only this group turns; the pointer above stays put. */}
      <g ref={wheelRef} style={{ transformBox: "view-box", transformOrigin: `${CX}px ${CY}px` }}>
        <circle cx={CX} cy={CY} r={R + 1} fill={PUTIH} />
        {wedges.map((wedge, i) => {
          const tone = TONE[wedge.prize.tone];
          const start = i * slice;
          const mid = start + slice / 2;
          const whole = count === 1;
          /*
           * Labels run along the radius: a narrow wedge has far more room
           * from the hub out to the rim than across it.
           */
          const flip = mid > 180;
          const turn = mid - 90 + (flip ? 180 : 0);
          const name = wedge.prize.name;
          const size = Math.min(15, 118 / Math.max(4, name.length), chordAtLabel * 0.62);
          const [tx, ty] = pointAt(mid, labelR);
          const [sx, sy] = pointAt(mid, R - BAND - 13);
          return (
            <g key={wedge.key}>
              {whole ? (
                <>
                  <circle cx={CX} cy={CY} r={R} fill={tone.base} />
                  <circle cx={CX} cy={CY} r={R - BAND} fill={tone.face} />
                </>
              ) : (
                <>
                  <path d={wedgePath(start, start + slice, R)} fill={tone.face} />
                  <path d={wedgePath(start, start + slice, R, R - BAND)} fill={tone.base} />
                </>
              )}
              {wedge.grand ? (
                <path d={star(sx, sy, 9)} fill={wedge.prize.tone === "kuning" ? PUTIH : KUNING} />
              ) : (
                <>
                  <path d={triangle(mid, tumpalHalf, R - BAND, R - BAND - 15)} fill={tone.tumpal} />
                  <path d={triangle(mid, tumpalHalf / 2, R - BAND, R - BAND - 7.5)} fill={tone.inner} />
                </>
              )}
              <text
                x={tx}
                y={ty}
                fill={tone.text}
                fontSize={size.toFixed(1)}
                fontWeight="800"
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${turn} ${tx} ${ty})`}
                fontFamily="var(--font-sans)"
              >
                {name}
              </text>
            </g>
          );
        })}
        {/* Dividers in Putih, drawn last so every wedge gets the same edge. */}
        {count > 1
          ? wedges.map((wedge, i) => {
              const [x, y] = pointAt(i * slice, R);
              return (
                <line
                  key={`d-${wedge.key}`}
                  x1={CX}
                  y1={CY}
                  x2={x}
                  y2={y}
                  stroke={PUTIH}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              );
            })
          : null}
        <circle cx={CX} cy={CY} r={HUB + 3} fill={PUTIH} />
        <image
          href="/art/icon-kotek.svg"
          x={CX - HUB}
          y={CY - HUB}
          width={HUB * 2}
          height={HUB * 2}
          clipPath="url(#wheelHubClip)"
          preserveAspectRatio="xMidYMid slice"
        />
      </g>

      {/* The hub's tap target stays put while the wheel turns under it. */}
      {onHubTap ? (
        <circle
          cx={CX}
          cy={CY}
          r={HUB + 3}
          fill="transparent"
          onPointerDown={(event) => {
            event.preventDefault();
            onHubTap();
          }}
          style={{ touchAction: "manipulation" }}
          data-testid="wheel-hub"
        />
      ) : null}

      {/* Pointer: rotates about its head as each divider knocks it aside. */}
      <g ref={pointerRef} style={{ transformOrigin: `${CX}px ${HEAD_Y}px` }}>
        <path
          d={`M ${CX} ${TIP_Y + 4} L ${CX - HEAD_R} ${HEAD_Y + 4} A ${HEAD_R} ${HEAD_R} 0 1 1 ${CX + HEAD_R} ${HEAD_Y + 4} Z`}
          fill={IRENG_BASE}
        />
        <path
          d={`M ${CX} ${TIP_Y} L ${CX - HEAD_R} ${HEAD_Y} A ${HEAD_R} ${HEAD_R} 0 1 1 ${CX + HEAD_R} ${HEAD_Y} Z`}
          fill={IRENG}
        />
        <circle
          cx={CX}
          cy={HEAD_Y}
          r="6.5"
          fill={armed ? KUNING : KRAM}
          data-armed={armed ? "" : undefined}
        />
      </g>
    </svg>
  );
}
