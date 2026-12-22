// Small duotone illustrations, one per audience segment, drawn in the segment colour.
import type { ReactNode } from "react";

const L = "#E8F0FC"; // light parts
const D = "#0B1B38"; // details on top of light or coloured parts

const ART: Record<string, (c: string) => ReactNode> = {
  // Worker in a hard hat holding a screwdriver drill
  aplikator: (c) => (
    <>
      <path d="M12 58c0-10 7-15 16-15s16 5 16 15z" fill={c} />
      <path d="M22 43h12l-6 7z" fill={L} />
      <circle cx="28" cy="29" r="10" fill={L} />
      <path d="M16 26c0-8 5-14 12-14s12 6 12 14z" fill={c} />
      <rect x="13" y="25" width="30" height="4" rx="2" fill={c} />
      <path d="M26 12h4v10h-4z" fill={D} opacity=".35" />
      <path d="M42 36h12a3 3 0 0 1 3 3v4H46v9h-6V40a4 4 0 0 1 2-4z" fill={L} />
      <path d="M57 40h5" stroke={L} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  // Building under construction with a tower crane
  kontraktor: (c) => (
    <>
      <path d="M16 58V10M10 58h12" stroke={L} strokeWidth="3" strokeLinecap="round" />
      <path d="M6 14h50M16 6L6 14M16 6l30 8" stroke={L} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M48 14v9" stroke={L} strokeWidth="2" />
      <rect x="42" y="23" width="12" height="5" rx="1" fill={c} />
      <path d="M28 34h30v24H28z" fill={c} />
      <path d="M33 39h6v6h-6zM47 39h6v6h-6zM33 49h6v9h-6zM47 49h6v6h-6z" fill={D} opacity=".7" />
    </>
  ),
  // Row of houses in an estate
  developer: (c) => (
    <>
      <path d="M4 38l11-10 11 10v18H4zM38 38l11-10 11 10v18H38z" fill={L} />
      <path d="M2 39l13-12 13 12M36 39l13-12 13 12" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 32l13-12 13 12v26H19z" fill={c} />
      <path d="M16 33l16-15 16 15" stroke={L} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 46h8v12h-8z" fill={D} opacity=".7" />
      <path d="M28 35h8v6h-8z" fill={L} />
      <path d="M2 58h60" stroke={L} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  // House plan with a drawing compass
  arsitek: (c) => (
    <>
      <rect x="5" y="16" width="44" height="42" rx="3" fill={c} />
      <path d="M12 38l12-11 12 11v14H12z" stroke={L} strokeWidth="2.5" fill="none" strokeLinejoin="round" />
      <path d="M21 52v-8h6v8" stroke={L} strokeWidth="2.5" fill="none" />
      <path d="M48 14L38 50M48 14l11 36" stroke={D} strokeWidth="8" strokeLinecap="round" />
      <path d="M48 14L38 50M48 14l11 36" stroke={L} strokeWidth="4" strokeLinecap="round" />
      <path d="M43 34h11" stroke={L} strokeWidth="2.5" />
      <circle cx="48" cy="11" r="6" fill={L} />
      <circle cx="48" cy="11" r="2.5" fill={D} />
    </>
  ),
  // Family home with owner in front
  rumah: (c) => (
    <>
      <path d="M10 30l22-19 22 19v28H10z" fill={L} />
      <path d="M44 10h6v12l-6-5z" fill={c} />
      <path d="M5 32L32 9l27 23" stroke={c} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="36" r="6" fill={c} />
      <path d="M21 58c0-9 4-14 11-14s11 5 11 14z" fill={c} />
    </>
  ),
  // Steel coil feeding a roll-forming line
  rollformer: (c) => (
    <>
      <circle cx="22" cy="28" r="19" fill={c} />
      <circle cx="22" cy="28" r="13.5" stroke={D} strokeWidth="1.8" fill="none" opacity=".6" />
      <circle cx="22" cy="28" r="9.5" stroke={D} strokeWidth="1.8" fill="none" opacity=".6" />
      <circle cx="22" cy="28" r="5.5" fill={D} />
      <path d="M22 47h12l3-5h5l3 5h5l3-5h5l3 5" stroke={L} strokeWidth="3.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="48" cy="33" r="5" fill={L} />
      <circle cx="48" cy="56" r="5" fill={L} />
      <path d="M8 58h28M14 58l4-10M30 58l-4-10" stroke={L} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
};

export function SegmentArt({ id, color, className }: { id: string; color: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      {ART[id]?.(color)}
    </svg>
  );
}
