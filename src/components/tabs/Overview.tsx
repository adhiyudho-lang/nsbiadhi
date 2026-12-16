"use client";
import { AlertTriangle, ArrowRight, ShieldAlert, Target } from "lucide-react";
import { useMemo } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { INTEL_CATEGORIES, regionLabel } from "@/lib/constants";
import { fmtDate, pressureIndex, pressureLabel, rankEvents, recordScore, scoreRecommendations } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, CompetitorEvent, RegionId } from "@/lib/types";
import { BarList, Gauge, IndonesiaMap, regionCounts, seqColor } from "../charts";
import { Card, DataTable, Empty, EvidenceBadge, ExportBtns, KPI, Pill, SourceLink, cx } from "../ui";

const TONE_COLOR = { good: "#0AC84E", warning: "#D0A400", serious: "#EE8700", critical: "#F05252", muted: "#9DA2B3" };

export function PeriodSelect() {
  const { all, week, setWeek } = useStore();
  return (
    <label className="no-print flex items-center gap-2 text-xs text-muted">
      Periode laporan
      <select value={week} onChange={(e) => setWeek(e.target.value)} className="h-8 rounded-sm border border-line bg-card px-2 text-xs text-ink">
        <option value="all">Semua periode (kumulatif)</option>
        {all.reports.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function useEventsInPeriod() {
  const { data, week } = useStore();
  return useMemo(() => (week === "all" ? data.events : data.events.filter((e) => e.reportingWeek === week)), [data.events, week]);
}

export function WhatNext({ events }: { events: CompetitorEvent[] }) {
  const { data, open, goTab } = useStore();
  const recs = scoreRecommendations(data.recommendations, events).slice(0, 3);
  const anyVerified = recs.some((r) => r.verifiedBasis);
  return (
    <Card
      glow
      eyebrow="Executive decision support"
      title={<span className="font-head text-lg md:text-xl">What Should BlueScope Do Next?</span>}
      action={
        <button onClick={() => goTab("strategy")} className="text-xs font-semibold text-cyan hover:underline">
          Action tracker →
        </button>
      }
    >
      {!anyVerified && recs.length > 0 && (
        <div className="mb-3 flex items-start gap-2 rounded-sm border border-warn/30 bg-warn/5 px-3 py-2 text-xs text-warn">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Belum ada pemicu berstatus Verified. Prioritas di bawah dihitung dari Company Claim / Market Indication dan perlu revalidasi sebelum dijadikan keputusan final.
        </div>
      )}
      {!recs.length ? (
        <Empty hint="Tidak ada pergerakan kompetitor pada periode/filter ini yang memicu rekomendasi." />
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {recs.map((r, i) => (
            <button key={r.id} onClick={() => open({ kind: "list", title: `Pemicu: ${r.title}`, records: r.triggers as unknown as AnyRecord[], dataset: "events" })} className="print-break flex flex-col rounded-md border border-line bg-card/70 p-4 text-left hover:border-cyan/60">
              <div className="mb-2 flex items-center justify-between">
                <span className="num text-3xl font-bold text-cyan">{i + 1}</span>
                <div className="flex gap-1.5">
                  <Pill v={r.priority} />
                  <Pill v={r.impact} prefix="Impact" />
                </div>
              </div>
              <div className="text-[15px] font-bold leading-snug text-ink">{r.title}</div>
              <dl className="mt-3 space-y-2 text-xs leading-relaxed">
                <div>
                  <dt className="font-bold uppercase tracking-wider text-dim">Competitive trigger</dt>
                  <dd className="text-ink/90">{r.trigger}</dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wider text-dim">Strategic implication</dt>
                  <dd className="text-ink/90">{r.implication}</dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-wider text-dim">Recommended action</dt>
                  <dd className="text-ink">{r.action}</dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3 text-[11px] text-muted">
                <span>
                  Owner: <b className="text-ink">{r.owner}</b>
                </span>
                <span>Target {fmtDate(r.targetDate)}</span>
                <span className="w-full text-dim">Outcome: {r.expectedOutcome}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

export function TopMovements({ events, n = 5 }: { events: CompetitorEvent[]; n?: number }) {
  const { open } = useStore();
  const name = useCompetitorName();
  const top = rankEvents(events).slice(0, n);
  return (
    <DataTable
      rows={top as unknown as Record<string, unknown>[]}
      onRow={(r) => open({ kind: "record", title: String(r.title), record: r as AnyRecord, dataset: "events" })}
      empty={<Empty hint="Belum ada pergerakan kompetitor untuk periode/filter ini." />}
      cols={[
        { key: "rank", label: "#", sortable: false, render: (r) => <span className="num font-bold text-cyan">{top.indexOf(r as never) + 1}</span> },
        {
          key: "competitorId",
          label: "Kompetitor",
          render: (r) => (
            <span className="font-semibold text-ink" title="Klik baris untuk detail">
              {name(r.competitorId as string)}
            </span>
          ),
        },
        {
          key: "title",
          label: "Pergerakan",
          render: (r) => (
            <div className="min-w-[240px]">
              <div className="font-semibold text-ink">{String(r.title)}</div>
              <div className="mt-0.5 line-clamp-2 text-xs text-muted">{String(r.recommendedAction)}</div>
            </div>
          ),
        },
        { key: "category", label: "Kategori", render: (r) => <span className="text-xs text-muted">{String(r.category)}</span> },
        { key: "eventDate", label: "Tanggal", render: (r) => <span className="num whitespace-nowrap text-xs">{fmtDate(r.eventDate as string)}</span> },
        { key: "sourceName", label: "Sumber", render: (r) => <SourceLink url={r.sourceUrl as string} name={r.sourceUrl ? undefined : "Belum dilampirkan"} /> },
        { key: "evidenceStatus", label: "Bukti", render: (r) => <EvidenceBadge s={r.evidenceStatus as string} /> },
        { key: "confidence", label: "Conf.", render: (r) => <Pill v={r.confidence as string} /> },
        { key: "businessImpact", label: "Impact", render: (r) => <Pill v={r.businessImpact as string} /> },
      ]}
    />
  );
}

export function ThreatHeatmap({ events }: { events: CompetitorEvent[] }) {
  const { all, open } = useStore();
  const comps = all.competitors.filter((c) => events.some((e) => e.competitorId === c.id));
  const cell = (cid: string, cat: string) => events.filter((e) => e.competitorId === cid && e.category === cat);
  const max = Math.max(0.01, ...comps.flatMap((c) => INTEL_CATEGORIES.map((k) => cell(c.id, k).reduce((a, e) => a + recordScore(e), 0))));
  if (!comps.length) return <Empty />;
  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="w-full min-w-[560px] border-separate border-spacing-[2px] text-xs">
        <thead>
          <tr>
            <th />
            {INTEL_CATEGORIES.map((k) => (
              <th key={k} className="px-1 pb-1 text-center text-[10px] font-semibold uppercase leading-tight tracking-wide text-muted">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {comps.map((c) => (
            <tr key={c.id}>
              <th className="whitespace-nowrap pr-2 text-left font-semibold text-ink">
                <button onClick={() => open({ kind: "competitor", title: c.name, competitorId: c.id })} className="hover:text-cyan">
                  {c.name}
                </button>
              </th>
              {INTEL_CATEGORIES.map((k) => {
                const rows = cell(c.id, k);
                const s = rows.reduce((a, e) => a + recordScore(e), 0);
                return (
                  <td key={k} className="p-0">
                    <button
                      disabled={!rows.length}
                      onClick={() => open({ kind: "list", title: `${c.name} · ${k}`, records: rows as unknown as AnyRecord[], dataset: "events" })}
                      title={`${c.name} · ${k}: skor ${s.toFixed(2)} dari ${rows.length} record`}
                      className="num flex h-10 w-full items-center justify-center rounded-[3px] text-[11px] font-bold text-white"
                      style={{ background: seqColor(s, max) }}
                    >
                      {rows.length ? s.toFixed(1) : ""}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-dim">Skor sel = Σ (impact × confidence × bobot bukti). Klik sel untuk melihat record.</p>
    </div>
  );
}

function Timeline({ events }: { events: CompetitorEvent[] }) {
  const { open } = useStore();
  const name = useCompetitorName();
  const dated = [...events].filter((e) => e.eventDate).sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  const undated = events.filter((e) => !e.eventDate);
  if (!events.length) return <Empty />;
  return (
    <div className="scroll-thin max-h-[360px] overflow-y-auto pr-1">
      <ol className="relative ml-2 border-l border-line">
        {dated.map((e) => (
          <li key={e.id} className="mb-3 ml-4">
            <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-cyan" />
            <button onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="text-left hover:text-cyan">
              <div className="num text-[11px] text-cyan">{fmtDate(e.eventDate)}</div>
              <div className="text-sm font-semibold text-ink">
                {name(e.competitorId)} — {e.title}
              </div>
              <div className="mt-0.5">
                <EvidenceBadge s={e.evidenceStatus} />
              </div>
            </button>
          </li>
        ))}
      </ol>
      {undated.length > 0 && (
        <div className="mt-2 rounded-sm border border-dashed border-line p-3">
          <div className="eyebrow mb-2">Tanggal kejadian belum terverifikasi ({undated.length})</div>
          <ul className="space-y-1.5">
            {undated.map((e) => (
              <li key={e.id}>
                <button onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="text-left text-xs text-muted hover:text-cyan">
                  <b className="text-ink/90">{name(e.competitorId)}</b> — {e.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Overview() {
  const { data, all, week, open, summaryMode, goTab } = useStore();
  const ev = useEventsInPeriod();
  const name = useCompetitorName();
  const idx = pressureIndex(ev);
  const pl = pressureLabel(idx);
  const today = new Date().toISOString().slice(0, 10);
  const periodLabel = week === "all" ? "semua periode" : all.reports.find((r) => r.id === week)?.label ?? week;
  const inPeriod = <T extends { reportingWeek?: string }>(xs: T[]) => (week === "all" ? xs : xs.filter((x) => x.reportingWeek === week));

  const k = {
    newMoves: ev.filter((e) => e.novelty === "New"),
    priceChanges: inPeriod(data.prices).filter((p) => p.verifiedChangePct != null && String(p.evidenceStatus).startsWith("Verified")),
    launches: ev.filter((e) => e.eventType === "Product Launch" && e.novelty === "New"),
    dist: [...ev.filter((e) => ["Distribution Expansion", "Roll Former Development", "Capacity Expansion"].includes(e.eventType)), ...inPeriod(data.locations)],
    promos: data.promotions.filter((p) => (!p.startDate || p.startDate <= today) && (!p.endDate || p.endDate >= today)),
    threats: ev.filter((e) => e.businessImpact === "High" && e.priority === "P1"),
  };
  const L = (title: string, records: unknown[], dataset: "events" | "prices" | "promotions" | "locations" = "events") => () => open({ kind: "list", title, records: records as AnyRecord[], dataset });

  const trend = all.reports.map((r) => {
    const rows = data.events.filter((e) => e.reportingWeek === r.id);
    return { period: r.label.split(" —")[0].replace(" 2026", ""), index: pressureIndex(rows), n: rows.length };
  });
  const prevIdx = (() => {
    const i = all.reports.findIndex((r) => r.id === week);
    return i > 0 ? trend[i - 1] : null;
  })();
  const verified = ev.filter((e) => e.evidenceStatus === "Verified").length;

  const byComp = Object.entries(
    ev.reduce<Record<string, number>>((a, e) => ((a[e.competitorId] = (a[e.competitorId] ?? 0) + recordScore(e)), a), {}),
  ).sort((a, b) => b[1] - a[1]);
  const lead = byComp.slice(0, 2).map(([c]) => name(c));

  const catItems = INTEL_CATEGORIES.map((c) => ({ label: c, key: c, value: ev.filter((e) => e.category === c).length }));
  const mapVals = regionCounts([...ev, ...data.locations, ...data.promotions, ...data.prices] as { regions?: RegionId[] }[]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow !text-cyan">Tab 1 · Executive Overview</div>
          <h2 className="font-head text-xl text-ink md:text-2xl">Lanskap kompetitif dalam 60 detik</h2>
        </div>
        <PeriodSelect />
      </div>

      <WhatNext events={ev} />

      <div className="grid gap-5 xl:grid-cols-[1.05fr_1fr]">
        <Card glow eyebrow="Indeks tekanan kompetitif · indikatif">
          <div className="grid items-center gap-4 sm:grid-cols-[260px_1fr]">
            <Gauge value={idx} label={pl.label} color={TONE_COLOR[pl.tone]} />
            <div>
              <div className="num text-6xl font-bold" style={{ color: TONE_COLOR[pl.tone] }}>
                {idx ?? "—"}
              </div>
              <div className="mt-1 text-xl font-bold" style={{ color: TONE_COLOR[pl.tone] }}>
                {pl.label}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                <span>
                  Periode: <b className="text-ink">{periodLabel}</b>
                </span>
                {prevIdx && (
                  <span>
                    Periode lalu <b className="num text-ink">{prevIdx.index ?? "n/a"}</b>
                  </span>
                )}
                <span>
                  Record <b className="num text-ink">{ev.length}</b> · Verified <b className={cx("num", verified ? "text-good" : "text-warn")}>{verified}</b>
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 h-[90px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 6, right: 8, bottom: 0, left: 8 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#00B4D4" stopOpacity={0.35} />
                    <stop offset="1" stopColor="#00B4D4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="period" tick={{ fill: "#9DA2B3", fontSize: 11 }} axisLine={{ stroke: "#1C3766" }} tickLine={false} />
                <YAxis hide domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ background: "#050E1F", border: "1px solid #1C3766", fontSize: 12 }}
                  formatter={(v, _n, p) => [v == null ? "Tidak ada data" : `${v} (${(p.payload as { n: number }).n} record)`, "Indeks"]}
                />
                <Area type="monotone" dataKey="index" stroke="#00B4D4" strokeWidth={2} fill="url(#g1)" connectNulls={false} dot={{ r: 4, fill: "#00B4D4", stroke: "#0A1A35", strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 rounded-md border border-line bg-card/50 p-3 text-sm leading-relaxed text-ink/90">
            {idx == null ? (
              "Belum ada record kompetitor pada periode/filter ini."
            ) : (
              <>
                <b>{pl.label}.</b> Penggerak utama: {lead.join(" dan ") || "—"}. {verified === 0 ? `Belum ada record Verified dari ${ev.length} record — indeks bersifat indikatif dan wajib direvalidasi.` : `${verified} dari ${ev.length} record terverifikasi.`}
              </>
            )}
            <div className="mt-1 text-[11px] text-dim">Rumus: Σ(impact 1–3 × confidence 0,4–1 × bobot bukti 0,2–1) ÷ (3 × jumlah record) × 100.</div>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-2">
          <KPI label="Pergerakan baru" value={k.newMoves.length} sub={`${ev.length} total record periode ini`} onClick={L("Pergerakan kompetitif baru", k.newMoves)} />
          <KPI label="Perubahan harga verified" value={k.priceChanges.length} sub={data.prices.length ? `${data.prices.length} observasi harga` : "Belum ada data harga"} onClick={L("Perubahan harga terverifikasi", k.priceChanges, "prices")} tone="good" />
          <KPI label="Peluncuran produk baru" value={k.launches.length} sub="Hanya tanggal peluncuran baru" onClick={L("Peluncuran produk baru", k.launches)} />
          <KPI label="Distribusi / roll former" value={k.dist.length} sub={data.locations.length ? "Event + lokasi" : "Belum ada lokasi terverifikasi"} onClick={L("Perkembangan distribusi / roll former", k.dist)} />
          <KPI label="Promosi aktif" value={k.promos.length} sub={data.promotions.length ? `${data.promotions.length} promosi tercatat` : "Belum ada data promosi"} onClick={L("Promosi aktif", k.promos, "promotions")} tone="warn" />
          <KPI label="High-priority threats" value={k.threats.length} sub="Impact High · P1" onClick={L("Ancaman prioritas tinggi", k.threats)} tone="crit" />
        </div>
      </div>

      <Card
        eyebrow="Pertanyaan #1"
        title="Top 5 Competitive Movements"
        action={<ExportBtns rows={rankEvents(ev).slice(0, 5) as unknown as Record<string, unknown>[]} name="top5-movements" />}
      >
        <TopMovements events={ev} />
      </Card>

      {!summaryMode && (
        <>
          <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <Card eyebrow="Pertanyaan #2 · Siapa paling agresif" title="Competitive Threat Heatmap">
              <ThreatHeatmap events={ev} />
            </Card>
            <Card eyebrow="Distribusi kategori" title="Competitor Activity by Category">
              <BarList items={catItems} unit="record" onClick={(c) => open({ kind: "list", title: c, records: ev.filter((e) => e.category === c) as unknown as AnyRecord[], dataset: "events" })} />
            </Card>
          </div>
          <div className="grid gap-5 xl:grid-cols-[1fr_1.4fr]">
            <Card eyebrow="Kronologi" title="Market Intelligence Timeline">
              <Timeline events={ev} />
            </Card>
            <Card eyebrow="Pertanyaan #4 · Wilayah" title="Regional Competitive Activity Map" action={<button onClick={() => goTab("channel")} className="text-xs text-cyan hover:underline">Distribusi →</button>}>
              <IndonesiaMap
                values={mapVals}
                onSelect={(r) =>
                  open({
                    kind: "region",
                    title: regionLabel(r),
                    records: ([...ev, ...data.locations, ...data.promotions] as unknown as AnyRecord[]).filter((x) => ((x.regions as string[]) ?? []).some((g) => g === r || g === "nasional")),
                  })
                }
              />
            </Card>
          </div>
        </>
      )}

      <Card eyebrow="Rekomendasi" title="Top 3 Recommended Strategic Actions">
        <div className="grid gap-3 md:grid-cols-3">
          {[...data.recommendations]
            .sort((a, b) => a.priority.localeCompare(b.priority) || a.targetDate.localeCompare(b.targetDate))
            .slice(0, 3)
            .map((r) => (
              <div key={r.id} className="rounded-sm border-l-4 border-bsblue bg-card/60 p-3">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-cyan" />
                  <Pill v={r.priority} />
                  <span className="text-[11px] text-muted">{r.owner}</span>
                </div>
                <div className="mt-2 text-sm font-semibold text-ink">{r.action}</div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-dim">
                  <ShieldAlert className="h-3 w-3" /> {r.status} · target {fmtDate(r.targetDate)}
                </div>
              </div>
            ))}
        </div>
        <button onClick={() => goTab("strategy")} className="no-print mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan hover:underline">
          Lihat Recommended Action Tracker <ArrowRight className="h-3 w-3" />
        </button>
      </Card>
    </div>
  );
}
