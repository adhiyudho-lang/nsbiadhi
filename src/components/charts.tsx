"use client";
import { useState } from "react";
import mapData from "@/data/indonesia-map.json";
import { REGIONS, SEQ, regionLabel } from "@/lib/constants";
import type { RegionId } from "@/lib/types";
import { cx } from "./ui";

// ---------- Gauge (half-donut, like the reference terminal) ----------
export function Gauge({ value, label, color }: { value: number | null; label: string; color: string }) {
  const R = 90, cx0 = 110, cy0 = 105;
  const seg = (a0: number, a1: number) => {
    const p = (a: number) => [cx0 + R * Math.cos(Math.PI * (1 - a)), cy0 - R * Math.sin(Math.PI * (1 - a))];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1}`;
  };
  const bands = [
    [0, 0.3, "#0AC84E"],
    [0.3, 0.5, "#D0A400"],
    [0.5, 0.7, "#EE8700"],
    [0.7, 1, "#F05252"],
  ] as const;
  const v = value == null ? null : Math.max(0, Math.min(100, value)) / 100;
  const ang = v == null ? 0 : Math.PI * (1 - v);
  const nx = cx0 + (R - 22) * Math.cos(ang), ny = cy0 - (R - 22) * Math.sin(ang);
  return (
    <svg viewBox="0 0 220 125" className="w-full max-w-[260px]" role="img" aria-label={`Indeks ${value ?? "tidak tersedia"} — ${label}`}>
      {bands.map(([a, b, c]) => (
        <path key={a} d={seg(a + 0.006, b - 0.006)} stroke={c} strokeWidth={14} fill="none" strokeLinecap="butt" opacity={v == null ? 0.25 : 0.9} />
      ))}
      {v != null && (
        <>
          <line x1={cx0} y1={cy0} x2={nx} y2={ny} stroke="#E7E8EC" strokeWidth={3} strokeLinecap="round" />
          <circle cx={cx0} cy={cy0} r={6} fill="#E7E8EC" />
          <circle cx={cx0 + R * Math.cos(ang)} cy={cy0 - R * Math.sin(ang)} r={7} fill="#fff" stroke={color} strokeWidth={3} />
        </>
      )}
      <text x={18} y={122} fontSize={10} fill="#9DA2B3">Rendah</text>
      <text x={202} y={122} fontSize={10} fill="#9DA2B3" textAnchor="end">Tinggi</text>
    </svg>
  );
}

// ---------- Indonesia choropleth ----------
type MapJson = { width: number; height: number; scale: number; translate: [number, number]; jakarta: [number, number]; provinces: { name: string; region: RegionId; d: string }[] };
const M = mapData as unknown as MapJson;

/** Same Mercator projection as scripts/gen-map.mjs (d3-geo). */
export function project(lng: number, lat: number): [number, number] {
  const r = Math.PI / 180;
  return [M.translate[0] + M.scale * lng * r, M.translate[1] - M.scale * Math.log(Math.tan(Math.PI / 4 + (lat * r) / 2))];
}

export interface Marker { id: string; lat: number; lng: number; label: string; color: string; onClick?: () => void }

export function seqColor(v: number, max: number) {
  if (!v || !max) return "#1A3560";
  const i = Math.min(SEQ.length - 1, Math.max(1, Math.ceil((v / max) * (SEQ.length - 1))));
  return SEQ[i];
}

export function IndonesiaMap({ values, selected, onSelect, unit = "record", height = 300, markers = [] }: { values: Partial<Record<RegionId, number>>; selected?: string; onSelect?: (r: RegionId) => void; unit?: string; height?: number; markers?: Marker[] }) {
  const [hover, setHover] = useState<{ r: RegionId; x: number; y: number } | null>(null);
  const max = Math.max(0, ...Object.entries(values).filter(([k]) => k !== "nasional").map(([, v]) => v ?? 0));
  const nasional = values.nasional ?? 0;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${M.width} ${M.height}`} style={{ maxHeight: height }} className="w-full" role="img" aria-label="Peta aktivitas kompetitor per wilayah">
        {M.provinces.map((p, i) => {
          const v = values[p.region] ?? 0;
          const isSel = selected === p.region;
          return (
            <path
              key={i}
              d={p.d}
              fill={seqColor(v, max)}
              stroke={isSel ? "#00B4D4" : "#050E1F"}
              strokeWidth={isSel ? 2 : 0.8}
              className={cx(onSelect && "cursor-pointer", "transition-opacity hover:opacity-80")}
              onMouseMove={(e) => {
                const b = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                setHover({ r: p.region, x: e.clientX - b.left, y: e.clientY - b.top });
              }}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect?.(p.region)}
            >
              <title>{`${regionLabel(p.region)}: ${v} ${unit}`}</title>
            </path>
          );
        })}
        {/* Jabodetabek marker (province map approximates Jabodetabek with DKI + Banten) */}
        <g className={onSelect ? "cursor-pointer" : ""} onClick={() => onSelect?.("jabodetabek")}>
          <circle cx={M.jakarta[0]} cy={M.jakarta[1]} r={9} fill="none" stroke="#FFE600" strokeWidth={2} />
          <circle cx={M.jakarta[0]} cy={M.jakarta[1]} r={3} fill="#FFE600" />
          <text x={M.jakarta[0] - 4} y={M.jakarta[1] - 14} fontSize={13} fill="#E7E8EC" textAnchor="end" fontWeight={700}>Jabodetabek</text>
        </g>
        {markers.map((m) => {
          const [x, y] = project(m.lng, m.lat);
          return (
            <g key={m.id} className="cursor-pointer" onClick={m.onClick}>
              <circle cx={x} cy={y} r={6} fill={m.color} stroke="#050E1F" strokeWidth={2} />
              <title>{m.label}</title>
            </g>
          );
        })}
      </svg>
      {hover && (
        <div className="pointer-events-none absolute z-10 rounded-sm border border-line bg-bg/95 px-2.5 py-1.5 text-xs shadow-lg" style={{ left: hover.x + 12, top: hover.y + 12 }}>
          <div className="font-bold text-ink">{regionLabel(hover.r)}</div>
          <div className="num text-muted">
            {values[hover.r] ?? 0} {unit}
          </div>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-10 rounded-sm" style={{ background: `linear-gradient(90deg, ${SEQ[1]}, ${SEQ[SEQ.length - 1]})` }} /> lebih sedikit → lebih banyak {unit}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#1A3560]" /> tidak ada data
        </span>
        {nasional > 0 && <span className="num">+ {nasional} {unit} cakupan nasional (tidak spesifik wilayah)</span>}
      </div>
    </div>
  );
}

export function regionCounts(rows: { regions?: RegionId[] }[]) {
  const out: Partial<Record<RegionId, number>> = {};
  rows.forEach((r) => (r.regions ?? []).forEach((g) => (out[g] = (out[g] ?? 0) + 1)));
  return out;
}

export const REGION_IDS = REGIONS.map((r) => r.id);

// ---------- Horizontal bar list (single hue, labelled) ----------
export function BarList({ items, onClick, color = "#00A3C4", unit }: { items: { label: string; value: number; key?: string }[]; onClick?: (k: string) => void; color?: string; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2">
      {items.map((it) => (
        <li key={it.key ?? it.label}>
          <button className="group w-full text-left" onClick={() => onClick?.(it.key ?? it.label)} title={`${it.label}: ${it.value} ${unit ?? ""}`}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="truncate text-ink/90 group-hover:text-cyan">{it.label}</span>
              <span className="num text-muted">{it.value}</span>
            </div>
            <div className="h-2 w-full rounded-sm bg-card">
              <div className="h-2 rounded-r-[4px]" style={{ width: `${(it.value / max) * 100}%`, background: color, minWidth: it.value ? 4 : 0 }} />
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}
