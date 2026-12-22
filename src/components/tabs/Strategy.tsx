"use client";
import { fmtDate, scoreRecommendations } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { AnyRecord, Impact, Recommendation } from "@/lib/types";
import { CapacityBenchmark } from "./CapacityBenchmark";
import { Card, DataTable, Empty, ExportBtns, Pill, SectionTitle, cx } from "../ui";

const LV: Impact[] = ["High", "Medium", "Low"];
const AREAS: Recommendation["opportunityArea"][] = ["Product Differentiation", "Channel Expansion", "Pricing Optimization", "Digital Commerce", "Applicator Engagement", "Developer Partnerships", "Customer Experience"];
const AREA_COLOR: Record<Recommendation["opportunityArea"], string> = {
  "Product Differentiation": "#338CED",
  "Channel Expansion": "#1AA88F",
  "Pricing Optimization": "#FF9500",
  "Digital Commerce": "#00C2E0",
  "Applicator Engagement": "#C463D6",
  "Developer Partnerships": "#FFE600",
  "Customer Experience": "#FF5A8A",
};
const STATUSES: Recommendation["status"][] = ["Usulan", "Disetujui", "Berjalan", "Selesai", "Ditunda"];

export function StrategyTab() {
  const { data, open, editor, upsert } = useStore();
  const recs = data.recommendations;
  const scored = scoreRecommendations(recs, data.events);
  // Risk = impact × probability (1–9) → vivid heat colour.
  const heat = (i: Impact, p: Impact) => {
    const s = (3 - LV.indexOf(i)) * (3 - LV.indexOf(p));
    return s >= 9 ? "#F02D3A" : s >= 6 ? "#FF5A36" : s >= 4 ? "#FF9500" : s >= 3 ? "#FFC400" : s >= 2 ? "#8BC34A" : "#22C55E";
  };
  return (
    <div className="space-y-5">
      <SectionTitle sub="Pertanyaan #7: apa yang harus dilakukan NS BlueScope dan Steel Solution selanjutnya? Rekomendasi diturunkan dari pergerakan kompetitor dan dapat ditelusuri ke record pemicunya.">Strategic Insights & Recommendations</SectionTitle>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <Card eyebrow="Business impact × probability" title="Competitive Threat Matrix">
          <div className="grid grid-cols-[28px_1fr] gap-2">
            <div className="flex items-center justify-center">
              <span className="-rotate-90 whitespace-nowrap text-[11px] font-bold uppercase tracking-wider text-muted">Business impact</span>
            </div>
            <div>
              <div className="grid grid-cols-3 gap-1.5">
                {LV.map((i) =>
                  [...LV].reverse().map((p) => {
                    const xs = recs.filter((r) => r.impact === i && r.probability === p);
                    return (
                      <div key={i + p} className="min-h-[96px] rounded-[3px] border-2 p-2" style={{ background: `${heat(i, p)}${xs.length ? "40" : "1F"}`, borderColor: `${heat(i, p)}${xs.length ? "CC" : "55"}` }}>
                        <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide" style={{ color: heat(i, p) }}>
                          <span>
                            {i} · {p}
                          </span>
                          {xs.length > 0 && <span className="num rounded-full px-1.5 text-[#050E1F]" style={{ background: heat(i, p) }}>{xs.length}</span>}
                        </div>
                        {xs.map((r) => (
                          <button key={r.id} onClick={() => open({ kind: "record", title: r.title, record: r as unknown as AnyRecord, dataset: "recommendations" })} className="mb-1 block w-full rounded-sm border-l-[3px] bg-[#050E1F]/85 px-1.5 py-1 text-left text-[11px] leading-snug text-ink hover:text-cyan" style={{ borderLeftColor: heat(i, p) }} title={`Urgensi: ${r.urgency} · Confidence: ${r.confidence}`}>
                            {r.trigger}
                            <span className="mt-0.5 block text-[10px] text-dim">
                              {r.urgency} · conf. {r.confidence}
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  }),
                )}
              </div>
              <div className="mt-1 grid grid-cols-3 text-center text-[11px] text-muted">
                <span>Low</span>
                <span>Medium</span>
                <span>High</span>
              </div>
              <div className="text-center text-[11px] font-bold uppercase tracking-wider text-muted">Probability</div>
            </div>
          </div>
        </Card>
        <Card eyebrow="Peluang" title="Strategic Opportunity Matrix">
          <div className="grid gap-2 sm:grid-cols-2">
            {AREAS.map((a) => {
              const xs = scored.filter((r) => r.opportunityArea === a);
              return (
                <div key={a} className={cx("rounded-sm border border-l-4 p-3", !xs.length && "opacity-60")} style={{ borderColor: xs.length ? `${AREA_COLOR[a]}99` : undefined, borderLeftColor: AREA_COLOR[a], background: xs.length ? `${AREA_COLOR[a]}26` : undefined }}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold" style={{ color: xs.length ? AREA_COLOR[a] : undefined }}>{a}</span>
                    <span className="num rounded-full px-2 text-xs font-bold" style={{ background: xs.length ? AREA_COLOR[a] : "transparent", color: xs.length ? "#050E1F" : "#6B7490" }}>{xs.length}</span>
                  </div>
                  <div className="mt-1 text-xs text-ink/85">{xs[0]?.title ?? "Belum ada pemicu kompetitif."}</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <CapacityBenchmark />

      <Card eyebrow={`${recs.length} aksi`} title="Recommended Action Tracker" action={<ExportBtns rows={recs as unknown as Record<string, unknown>[]} name="action-tracker" />}>
        <DataTable
          rows={recs as unknown as Record<string, unknown>[]}
          empty={<Empty />}
          onRow={(r) => open({ kind: "list", title: `Pemicu: ${r.title}`, records: data.events.filter((e) => (r.triggerEventIds as string[]).includes(e.id)) as unknown as AnyRecord[], dataset: "events" })}
          cols={[
            { key: "priority", label: "Prioritas", render: (r) => <Pill v={r.priority as string} /> },
            {
              key: "action",
              label: "Recommended action",
              render: (r) => (
                <div className="min-w-[260px]">
                  <div className="font-semibold text-ink">{String(r.title)}</div>
                  <div className="mt-0.5 text-xs text-muted">{String(r.action)}</div>
                </div>
              ),
            },
            { key: "rationale", label: "Business rationale", render: (r) => <span className="text-xs text-ink/80">{String(r.rationale)}</span> },
            { key: "owner", label: "Suggested owner" },
            { key: "targetDate", label: "Target", render: (r) => <span className="num whitespace-nowrap text-xs">{fmtDate(r.targetDate as string)}</span> },
            {
              key: "status",
              label: "Status",
              render: (r) =>
                editor ? (
                  <select value={String(r.status)} onClick={(e) => e.stopPropagation()} onChange={(e) => upsert("recommendations", [{ ...r, status: e.target.value }])} className="rounded-sm border border-line bg-bg px-1 py-0.5 text-xs text-ink">
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs">{String(r.status)}</span>
                ),
            },
            { key: "expectedOutcome", label: "Expected impact", render: (r) => <span className="text-xs text-muted">{String(r.expectedOutcome)}</span> },
          ]}
        />
        <p className="mt-2 text-[11px] text-dim">Rekomendasi bersifat usulan analis dan memerlukan persetujuan pemilik. Klik baris untuk melihat record pemicu.</p>
      </Card>
    </div>
  );
}
