"use client";
import { Award, Megaphone, MonitorSmartphone, Package, Tag, Truck, type LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDate, pressureIndex, pressureLabel, recordScore } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, CompetitorEvent, DatasetKey, Promotion } from "@/lib/types";
import { Card, EvidenceBadge, cx } from "../ui";

const TONE_COLOR = { good: "#0AC84E", warning: "#D0A400", serious: "#EE8700", critical: "#F05252", muted: "#9DA2B3" };
const IMPACT_COLOR = { High: "#F05252", Medium: "#EE8700", Low: "#4F6A99" };
const W_CONF: Record<string, number> = { Tinggi: 3, Sedang: 2, Rendah: 1 };

type Rec = (CompetitorEvent | Promotion) & { _ds: DatasetKey };
interface Cat {
  key: string;
  label: string;
  icon: LucideIcon;
  hue: string;
  match: (r: Rec) => boolean;
}
const CATS: Cat[] = [
  { key: "product", label: "Produk & Inovasi", icon: Package, hue: "#338CED", match: (r) => r._ds === "events" && ["Product & Innovation", "Corporate"].includes(r.category) },
  { key: "pricing", label: "Perubahan Harga", icon: Tag, hue: "#E76624", match: (r) => r._ds === "events" && r.category === "Pricing" },
  { key: "channel", label: "Channel & Distribusi", icon: Truck, hue: "#1AA88F", match: (r) => r._ds === "events" && r.category === "Channel & Distribution" },
  { key: "digital", label: "Digital & E-Commerce", icon: MonitorSmartphone, hue: "#00A3C4", match: (r) => r._ds === "events" && r.category === "Digital & E-Commerce" },
  { key: "promo", label: "Promosi", icon: Megaphone, hue: "#C463D6", match: (r) => r._ds === "promotions" || (r._ds === "events" && r.category === "Promotion") },
];

const dateOf = (r: Rec) => r.eventDate || r.publicationDate || r.verificationDate || "";
/** Biggest impact first, then highest confidence, then strongest evidence (recordScore), then newest. */
const rank = (xs: Rec[]) =>
  [...xs].sort((a, b) => recordScore(b) - recordScore(a) || (W_CONF[b.confidence ?? ""] ?? 0) - (W_CONF[a.confidence ?? ""] ?? 0) || dateOf(b).localeCompare(dateOf(a)));
const titleOf = (r: Rec) => ("title" in r && r.title) || ("offer" in r && r.offer) || r.description || r.id;

function Ring({ value, color }: { value: number | null; color: string }) {
  const R = 40;
  const C = 2 * Math.PI * R;
  const v = value == null ? 0 : Math.max(0, Math.min(100, value)) / 100;
  return (
    <svg viewBox="0 0 100 100" className="h-[92px] w-[92px] shrink-0" role="img" aria-label={`Skor ${value ?? "n/a"} dari 100`}>
      <circle cx="50" cy="50" r={R} stroke="#1C3766" strokeWidth="9" fill="none" />
      {value != null && (
        <circle cx="50" cy="50" r={R} stroke={color} strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${C * v} ${C}`} transform="rotate(-90 50 50)" style={{ filter: `drop-shadow(0 0 4px ${color}99)` }} />
      )}
      <text x="50" y="52" textAnchor="middle" className="num" fill="#E7E8EC" fontSize="24" fontWeight="700">
        {value ?? "—"}
      </text>
      <text x="50" y="68" textAnchor="middle" fill="#9DA2B3" fontSize="10">
        /100
      </text>
    </svg>
  );
}

export function CategoryPressure() {
  const { data, all, week, open } = useStore();
  const name = useCompetitorName();

  const allRecs: Rec[] = useMemo(
    () => [...data.events.map((e) => ({ ...e, _ds: "events" as const })), ...data.promotions.map((p) => ({ ...p, _ds: "promotions" as const }))],
    [data.events, data.promotions],
  );
  const inWeek = (r: Rec, w: string) => w === "all" || r.reportingWeek === w;
  const wi = all.reports.findIndex((r) => r.id === week);
  const prevWeek = wi > 0 ? all.reports[wi - 1].id : null;

  // 12-month window ending at the newest dated record
  const lastMonth = allRecs.map((r) => dateOf(r).slice(0, 7)).filter(Boolean).sort().pop() ?? new Date().toISOString().slice(0, 7);
  const months = Array.from({ length: 12 }, (_, i) => {
    const [y, m] = lastMonth.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 - (11 - i), 1));
    return d.toISOString().slice(0, 7);
  });
  const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("id-ID", { month: "short", timeZone: "UTC" }) + (m.endsWith("-01") || m === months[0] ? ` ${m.slice(2, 4)}` : "");

  const cards = CATS.map((c) => {
    const rows = allRecs.filter((r) => c.match(r) && inWeek(r, week));
    const prev = prevWeek ? allRecs.filter((r) => c.match(r) && inWeek(r, prevWeek)) : [];
    const idx = pressureIndex(rows);
    const ranked = rank(rows);
    const byComp = Object.entries(rows.reduce<Record<string, number>>((a, r) => ((a[r.competitorId] = (a[r.competitorId] ?? 0) + recordScore(r)), a), {})).sort((a, b) => b[1] - a[1]);
    const series = months.map((m) => {
      const xs = allRecs.filter((r) => c.match(r) && dateOf(r).startsWith(m));
      return { m, label: monthLabel(m), High: xs.filter((x) => x.businessImpact === "High").length, Medium: xs.filter((x) => x.businessImpact === "Medium").length, Low: xs.filter((x) => (x.businessImpact ?? "Low") === "Low").length, idx: pressureIndex(xs) };
    });
    const older = allRecs.filter((r) => c.match(r) && dateOf(r) && dateOf(r).slice(0, 7) < months[0]).length;
    return { c, rows, idx, prevIdx: prev.length ? pressureIndex(prev) : null, top: ranked[0], lead: byComp.slice(0, 2).map(([id]) => name(id)), verified: rows.filter((r) => r.evidenceStatus === "Verified").length, series, older };
  });

  const MIN_N = 2;
  const eligible = cards.filter((x) => x.idx != null && x.rows.length >= MIN_N);
  const best = [...(eligible.length ? eligible : cards.filter((x) => x.idx != null))].sort((a, b) => (b.idx ?? 0) - (a.idx ?? 0) || (W_CONF[b.top?.confidence ?? ""] ?? 0) - (W_CONF[a.top?.confidence ?? ""] ?? 0) || b.rows.length - a.rows.length)[0];
  const periodLabel = week === "all" ? "semua periode" : all.reports.find((r) => r.id === week)?.label ?? week;
  const topOverall = rank(cards.flatMap((x) => x.rows)).slice(0, 3);
  const openRec = (r: Rec) => open({ kind: "record", title: titleOf(r), record: r as unknown as AnyRecord, dataset: r._ds });

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div className="eyebrow">Tekanan kompetitif per kategori · {periodLabel}</div>
        <div className="text-[11px] text-dim">Skor 0–100 = rata-rata impact × confidence × bobot bukti. Indikatif, bukan pangsa pasar.</div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((x) => {
          const pl = pressureLabel(x.idx);
          const col = TONE_COLOR[pl.tone];
          const isBest = best?.c.key === x.c.key;
          const Icon = x.c.icon;
          const delta = x.idx != null && x.prevIdx != null ? x.idx - x.prevIdx : null;
          return (
            <div key={x.c.key} className={cx("relative flex flex-col rounded-md border bg-panel p-4", isBest ? "border-[#FFE600]/70 shadow-[0_0_24px_-6px_rgba(255,230,0,0.45)]" : "border-line")} style={{ borderTop: `3px solid ${isBest ? "#FFE600" : col}` }}>
              {isBest && (
                <span className="absolute -top-3 left-4 flex items-center gap-1 rounded-full bg-[#FFE600] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0A1A33]">
                  <Award className="h-3 w-3" /> Dampak terbesar
                </span>
              )}
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full" style={{ background: `${x.c.hue}26`, color: x.c.hue }}>
                  <Icon className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-head text-lg font-bold leading-tight text-ink">{x.c.label}</div>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-bold" style={{ background: `${col}22`, color: col }}>
                    {x.idx == null ? "●" : x.idx >= 50 ? "▲" : x.idx >= 30 ? "◆" : "▼"} {pl.label}
                  </span>
                  <div className="mt-1 text-[11px] text-muted">
                    {x.rows.length} record{x.rows.length > 0 && x.rows.length < 3 && <span className="text-warn"> (sampel kecil)</span>} · Verified <b className={x.verified ? "text-good" : "text-warn"}>{x.verified}</b>
                    {delta != null && (
                      <>
                        {" "}· vs periode lalu <b className={cx("num", delta > 0 ? "text-crit" : delta < 0 ? "text-good" : "text-ink")}>{delta > 0 ? `+${delta}` : delta}</b>
                      </>
                    )}
                  </div>
                </div>
                <Ring value={x.idx} color={col} />
              </div>

              <p className="mt-3 min-h-[40px] text-sm leading-snug text-ink/90">
                {x.idx == null ? "Belum ada record pada periode/filter ini." : `Penggerak utama: ${x.lead.join(" dan ")}.${x.verified ? "" : " Belum ada record Verified — perlu revalidasi."}`}
              </p>

              <div className="mt-2 h-[130px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={x.series} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
                    <CartesianGrid stroke="#1C3766" vertical={false} strokeDasharray="2 4" />
                    <XAxis dataKey="label" tick={{ fill: "#6B7490", fontSize: 9 }} interval={2} axisLine={{ stroke: "#1C3766" }} tickLine={false} />
                    <YAxis yAxisId="n" hide allowDecimals={false} />
                    <YAxis yAxisId="i" hide domain={[0, 100]} orientation="right" />
                    <Tooltip
                      contentStyle={{ background: "#050E1F", border: "1px solid #1C3766", fontSize: 11 }}
                      labelStyle={{ color: "#E7E8EC" }}
                      formatter={(v, n) => (n === "idx" ? [v == null ? "n/a" : String(v), "Skor bulan ini"] : [String(v), `Impact ${String(n)}`])}
                    />
                    <Bar isAnimationActive={false} yAxisId="n" dataKey="High" stackId="s" fill={IMPACT_COLOR.High} />
                    <Bar isAnimationActive={false} yAxisId="n" dataKey="Medium" stackId="s" fill={IMPACT_COLOR.Medium} />
                    <Bar isAnimationActive={false} yAxisId="n" dataKey="Low" stackId="s" fill={IMPACT_COLOR.Low} radius={[2, 2, 0, 0]} />
                    <Line isAnimationActive={false} yAxisId="i" type="monotone" dataKey="idx" stroke="#22D3EE" strokeWidth={2} dot={{ r: 2, fill: "#22D3EE" }} connectNulls />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted">
                <span className="flex items-center gap-1"><i className="inline-block h-1.5 w-3 rounded-sm" style={{ background: IMPACT_COLOR.High }} /> High</span>
                <span className="flex items-center gap-1"><i className="inline-block h-1.5 w-3 rounded-sm" style={{ background: IMPACT_COLOR.Medium }} /> Medium</span>
                <span className="flex items-center gap-1"><i className="inline-block h-1.5 w-3 rounded-sm" style={{ background: IMPACT_COLOR.Low }} /> Low</span>
                <span className="flex items-center gap-1"><i className="inline-block h-0.5 w-3 bg-[#22D3EE]" /> Skor</span>
                <span>12 bulan{x.older ? ` · +${x.older} record lebih lama` : ""}</span>
              </div>

              {x.top ? (
                <button onClick={() => openRec(x.top!)} className="mt-3 rounded-sm border border-line bg-card/60 p-2.5 text-left hover:border-cyan/60">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-cyan">Temuan teratas · impact × confidence</div>
                  <div className="mt-0.5 line-clamp-2 text-sm font-semibold text-ink">{titleOf(x.top)}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                    <span>{name(x.top.competitorId)}</span>·<span>Impact {x.top.businessImpact ?? "—"}</span>·<span>Confidence {x.top.confidence ?? "—"}</span>
                    {dateOf(x.top) && <>· <span>{fmtDate(dateOf(x.top))}</span></>}
                    <EvidenceBadge s={x.top.evidenceStatus} />
                  </div>
                </button>
              ) : (
                <div className="mt-3 rounded-sm border border-dashed border-line p-2.5 text-xs text-dim">Insufficient Verified Data</div>
              )}
            </div>
          );
        })}

        {/* 6th tile: ranking & overall top findings */}
        <Card eyebrow="Prioritas perhatian" title="Ranking kategori">
          <div className="space-y-2">
            {[...cards].sort((a, b) => (b.idx ?? -1) - (a.idx ?? -1)).map((x) => {
              const pl = pressureLabel(x.idx);
              return (
                <div key={x.c.key}>
                  <div className="flex justify-between text-xs">
                    <span className={cx("font-semibold", best?.c.key === x.c.key ? "text-[#FFE600]" : "text-ink")}>{x.c.label}</span>
                    <span className="num text-muted">{x.idx ?? "n/a"}</span>
                  </div>
                  <div className="mt-0.5 h-2 rounded-full bg-card">
                    <div className="h-2 rounded-full" style={{ width: `${x.idx ?? 0}%`, background: TONE_COLOR[pl.tone] }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 text-[10px] font-semibold uppercase tracking-wide text-cyan">3 temuan dampak terbesar & confidence tertinggi</div>
          <ol className="mt-1.5 space-y-1.5">
            {topOverall.map((r, i) => (
              <li key={r.id}>
                <button onClick={() => openRec(r)} className="flex w-full gap-2 text-left text-xs hover:text-cyan">
                  <span className="num font-bold text-[#FFE600]">{i + 1}</span>
                  <span>
                    <b className="text-ink">{name(r.competitorId)}</b> — <span className="text-ink/90">{titleOf(r)}</span>
                    <span className="block text-[10px] text-dim">
                      {r.businessImpact} · {r.confidence} · {r.evidenceStatus}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[10px] text-dim">"Dampak terbesar" = skor tertinggi di antara kategori dengan ≥2 record (tie-break: confidence temuan teratas, lalu jumlah record). Produk & Inovasi mencakup kategori Corporate (ekspansi kapasitas). Perubahan Harga hanya dari event harga terverifikasi; perbedaan listing distributor tidak dihitung sebagai pergerakan harga.</p>
        </Card>
      </div>
    </div>
  );
}
