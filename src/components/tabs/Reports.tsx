"use client";
import { Copy, FileDown } from "lucide-react";
import { useState } from "react";
import { INTEL_CATEGORIES, TITLE } from "@/lib/constants";
import { fmtDate, pressureIndex, rankEvents, scoreRecommendations } from "@/lib/logic";
import { exportXLSX } from "@/lib/io";
import { tr } from "@/lib/i18n";
import { useCompetitorName, useStore } from "@/lib/store";
import type { CompetitorEvent } from "@/lib/types";
import { Btn, Card, Empty, EvidenceBadge, Pill, SectionTitle, Tag } from "../ui";
import { TopMovements } from "./Overview";

export function ReportsTab() {
  const { all, data } = useStore();
  const name = useCompetitorName();
  const reps = all.reports;
  const [cur, setCur] = useState(reps[reps.length - 1]?.id ?? "");
  const [prev, setPrev] = useState(reps[reps.length - 2]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const ev = (id: string) => data.events.filter((e) => e.reportingWeek === id);
  const a = ev(cur), b = ev(prev);
  const rep = reps.find((r) => r.id === cur);
  const comps = [...new Set(data.events.map((e) => e.competitorId))];
  const themes = INTEL_CATEGORIES.map((c) => ({ c, per: reps.map((r) => ev(r.id).filter((e) => e.category === c).length) })).filter((t) => t.per.some(Boolean));
  const recs = scoreRecommendations(data.recommendations, a).slice(0, 3);

  const highlights = () => {
    const top = rankEvents(a).slice(0, 5);
    return [
      `${TITLE}`,
      `Management highlights — ${rep?.label ?? cur}`,
      `Status data: ${rep?.status ?? "-"}; update terakhir ${fmtDate(all.meta.lastSuccessfulUpdate)}`,
      "",
      "TOP 5 TEMUAN",
      ...top.map((e, i) => `${i + 1}. ${name(e.competitorId)} — ${e.title} [${e.evidenceStatus}; impact ${e.businessImpact}]`),
      "",
      "3 AKSI YANG DIREKOMENDASIKAN",
      ...recs.map((r, i) => `${i + 1}. [${r.priority}] ${r.action} (Owner: ${r.owner}; target ${fmtDate(r.targetDate)})`),
      "",
      `Indeks tekanan kompetitif: ${pressureIndex(a) ?? "n/a"} (periode lalu ${pressureIndex(b) ?? "n/a"})`,
    ]
      .map(tr)
      .join("\n");
  };

  const diff = (x: CompetitorEvent[], y: CompetitorEvent[]) => x.filter((e) => !y.some((f) => f.id === e.id));

  return (
    <div className="space-y-5">
      <SectionTitle sub="Arsip snapshot laporan. Laporan historis adalah input referensi — bukan record terverifikasi otomatis. Link sumber, tanggal, dan harga wajib direvalidasi sebelum ditandai Verified.">Weekly Reports & Historical Trends</SectionTitle>

      <div className="grid gap-3 md:grid-cols-3">
        {reps.map((r) => (
          <button key={r.id} onClick={() => setCur(r.id)} className={`rounded-md border p-4 text-left ${cur === r.id ? "border-cyan bg-cyan/5" : "border-line bg-card/50 hover:border-cyan/50"}`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-ink">{r.label}</span>
              <Tag>{r.type}</Tag>
            </div>
            <div className="mt-1 text-xs text-muted">
              {fmtDate(r.periodStart)} – {fmtDate(r.periodEnd)}
            </div>
            <div className={`mt-2 text-xs font-semibold ${r.status === "Tervalidasi" ? "text-good" : r.status === "Menunggu Upload" ? "text-dim" : "text-warn"}`}>{r.status}</div>
            <div className="num mt-1 text-[11px] text-dim">{ev(r.id).length} record</div>
          </button>
        ))}
      </div>

      <Card
        eyebrow={rep?.label}
        title="Top 5 Findings"
        action={
          <>
            <Btn
              onClick={() => {
                navigator.clipboard.writeText(highlights());
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              title="Salin management highlights siap-slide"
            >
              <Copy className="h-3.5 w-3.5" /> {copied ? "Tersalin" : "Slide highlights"}
            </Btn>
            <Btn
              title="Ekspor ringkasan eksekutif (Excel)"
              onClick={() =>
                exportXLSX(
                  {
                    "Top 5": rankEvents(a).slice(0, 5) as unknown as Record<string, unknown>[],
                    "Aksi": recs as unknown as Record<string, unknown>[],
                    "Semua record": a as unknown as Record<string, unknown>[],
                  },
                  `executive-summary-${cur}`,
                )
              }
            >
              <FileDown className="h-3.5 w-3.5" /> Executive summary
            </Btn>
          </>
        }
      >
        {rep?.summary && <p className="mb-3 text-sm text-ink/90">{rep.summary}</p>}
        {rep?.status === "Menunggu Upload" && !a.length ? <Empty title="Laporan belum diunggah" hint="Impor laporan periode ini (CSV/Excel/JSON) di tab Kelola Data dengan kolom reportingWeek = id periode." /> : <TopMovements events={a} />}
      </Card>

      <Card
        eyebrow="Perbandingan periode"
        title="Current vs Previous"
        action={
          <div className="flex items-center gap-1 text-xs text-muted">
            <select value={cur} onChange={(e) => setCur(e.target.value)} className="h-8 rounded-sm border border-line bg-card px-2 text-ink">
              {reps.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
            vs
            <select value={prev} onChange={(e) => setPrev(e.target.value)} className="h-8 rounded-sm border border-line bg-card px-2 text-ink">
              {reps.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </div>
        }
      >
        <div className="grid gap-4 md:grid-cols-4">
          {[
            ["Record", a.length, b.length],
            ["Indeks tekanan", pressureIndex(a), pressureIndex(b)],
            ["High impact", a.filter((e) => e.businessImpact === "High").length, b.filter((e) => e.businessImpact === "High").length],
            ["Verified", a.filter((e) => e.evidenceStatus === "Verified").length, b.filter((e) => e.evidenceStatus === "Verified").length],
          ].map(([l, x, y]) => (
            <div key={String(l)} className="rounded-sm border border-line bg-card/50 p-3">
              <div className="eyebrow">{l}</div>
              <div className="num mt-1 text-2xl font-bold text-ink">{x ?? "—"}</div>
              <div className="num text-xs text-muted">
                sebelumnya {y ?? "—"}
                {typeof x === "number" && typeof y === "number" && x !== y && <span className={x > y ? " text-warn" : " text-good"}> ({x > y ? "+" : ""}{x - y})</span>}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <div className="eyebrow mb-2">Muncul di periode ini</div>
            {diff(a, b).length ? diff(a, b).map((e) => <div key={e.id} className="mb-1 text-xs text-ink">+ {name(e.competitorId)} — {e.title}</div>) : <div className="text-xs text-dim">Tidak ada.</div>}
          </div>
          <div>
            <div className="eyebrow mb-2">Tidak muncul lagi</div>
            {diff(b, a).length ? diff(b, a).map((e) => <div key={e.id} className="mb-1 text-xs text-muted">− {name(e.competitorId)} — {e.title}</div>) : <div className="text-xs text-dim">Tidak ada.</div>}
          </div>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card eyebrow="Riwayat" title="Competitor Movement History">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1.5">Kompetitor</th>
                {reps.map((r) => <th key={r.id} className="py-1.5 text-center">{r.label.split(" —")[0]}</th>)}
              </tr>
            </thead>
            <tbody>
              {comps.map((c) => (
                <tr key={c} className="border-t border-line/60">
                  <td className="py-2 font-semibold text-ink">{name(c)}</td>
                  {reps.map((r) => {
                    const n = ev(r.id).filter((e) => e.competitorId === c).length;
                    return <td key={r.id} className="num py-2 text-center">{n || <span className="text-dim">·</span>}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card eyebrow="Tema" title="Recurring Themes & Emerging Threats">
          {!themes.length ? (
            <Empty />
          ) : (
            <ul className="space-y-2 text-sm">
              {themes.map((t) => {
                const recurring = t.per.filter(Boolean).length > 1;
                const emerging = t.per[t.per.length - 1] > 0 && t.per.slice(0, -1).every((x) => !x);
                return (
                  <li key={t.c} className="flex items-center justify-between rounded-sm border border-line bg-card/40 px-3 py-2">
                    <span className="text-ink">{t.c}</span>
                    <span className="flex items-center gap-2">
                      <span className="num text-xs text-muted">{t.per.join(" → ")}</span>
                      {recurring && <Pill v="Recurring" />}
                      {emerging && <Pill v="High" prefix="Emerging" />}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-3 space-y-1">
            {rankEvents(a)
              .filter((e) => e.novelty === "New")
              .map((e) => (
                <div key={e.id} className="flex items-center gap-2 text-xs">
                  <EvidenceBadge s={e.evidenceStatus} /> <span className="text-ink">{e.title}</span>
                </div>
              ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
