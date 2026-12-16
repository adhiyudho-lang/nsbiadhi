"use client";
import { fmtDate, idr, recordScore } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, Promotion } from "@/lib/types";
import { BarList, IndonesiaMap, regionCounts, seqColor } from "../charts";
import { Card, DataTable, Empty, EvidenceBadge, ExportBtns, Pill, SectionTitle, SourceLink } from "../ui";

const TYPES: Promotion["promoType"][] = ["Price Discount", "Volume Discount", "Free Shipping", "Bundling", "Gift with Purchase", "Applicator Incentive", "Contractor Loyalty", "Developer Partnership", "Trade Promotion", "Seasonal Campaign"];

function Calendar({ promos }: { promos: Promotion[] }) {
  const { open } = useStore();
  const name = useCompetitorName();
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 1 + i, 1));
  const start = months[0].getTime(), end = new Date(now.getFullYear(), now.getMonth() + 5, 1).getTime();
  const pos = (d: string | undefined, fb: number) => {
    const t = d ? new Date(d).getTime() : fb;
    return Math.max(0, Math.min(100, ((t - start) / (end - start)) * 100));
  };
  const dated = promos.filter((p) => p.startDate || p.endDate);
  if (!dated.length) return <Empty hint="Kalender membutuhkan tanggal mulai/berakhir promosi." />;
  const todayX = pos(now.toISOString(), 0);
  return (
    <div className="scroll-thin overflow-x-auto">
      <div className="relative min-w-[640px]">
        <div className="grid grid-cols-6 border-b border-line text-[11px] text-muted">
          {months.map((m) => (
            <div key={m.toISOString()} className="border-l border-line/60 px-2 py-1">
              {m.toLocaleDateString("id-ID", { month: "short", year: "numeric" })}
            </div>
          ))}
        </div>
        <div className="relative space-y-1.5 py-2">
          <div className="absolute inset-y-0 w-px bg-brandy/70" style={{ left: `${todayX}%` }} title="Hari ini" />
          {dated.map((p) => {
            const a = pos(p.startDate, start), b = pos(p.endDate, end);
            return (
              <button key={p.id} onClick={() => open({ kind: "record", title: p.offer, record: p as unknown as AnyRecord, dataset: "promotions" })} className="relative block h-7 w-full" title={`${p.brand}: ${p.offer}`}>
                <span className="absolute inset-y-0 flex items-center overflow-hidden whitespace-nowrap rounded-[3px] bg-[#00A3C4]/80 px-2 text-[11px] font-semibold text-white" style={{ left: `${a}%`, width: `${Math.max(2, b - a)}%` }}>
                  {name(p.competitorId)} · {p.offer}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PromoTab() {
  const { data, open, goTab } = useStore();
  const name = useCompetitorName();
  const today = new Date().toISOString().slice(0, 10);
  const promos = data.promotions;
  const active = promos.filter((p) => (!p.startDate || p.startDate <= today) && (!p.endDate || p.endDate >= today));
  const comps = [...new Set(promos.map((p) => p.competitorId))];
  const max = Math.max(1, ...comps.flatMap((c) => TYPES.map((t) => promos.filter((p) => p.competitorId === c && p.promoType === t).length)));
  const threat = comps.map((c) => ({ label: name(c), key: c, value: Number(promos.filter((p) => p.competitorId === c).reduce((a, p) => a + recordScore(p), 0).toFixed(2)) })).sort((a, b) => b.value - a.value);
  const hint = "Belum ada data promosi. Impor promosi lengkap dengan brand/distributor, mekanisme, harga asli & promo (jika terverifikasi), periode, minimum pembelian, batasan wilayah, dan URL sumber.";

  return (
    <div className="space-y-5">
      <SectionTitle sub="Pertanyaan #6: strategi promosi apa yang digunakan kompetitor? Promosi tidak diberi label 'baru' kecuali tanggal peluncurannya terverifikasi.">Promotion & Commercial Activities</SectionTitle>

      <Card eyebrow={`${active.length} aktif · ${promos.length} tercatat`} title="Active Promotions Tracker" action={<ExportBtns rows={promos as unknown as Record<string, unknown>[]} name="promotions" />}>
        <DataTable
          rows={active as unknown as Record<string, unknown>[]}
          dense
          empty={<Empty hint={hint} onAction={() => goTab("data")} />}
          onRow={(r) => open({ kind: "record", title: String(r.offer), record: r as AnyRecord, dataset: "promotions" })}
          cols={[
            { key: "brand", label: "Brand" },
            { key: "distributor", label: "Distributor" },
            { key: "promoType", label: "Tipe" },
            { key: "offer", label: "Penawaran", render: (r) => <span className="font-semibold text-ink">{String(r.offer)}</span> },
            { key: "originalPriceIdr", label: "Harga asli", render: (r) => <span className="num">{idr(r.originalPriceIdr as number)}</span> },
            { key: "promoPriceIdr", label: "Harga promo", render: (r) => <span className="num">{idr(r.promoPriceIdr as number)}</span> },
            { key: "discountPct", label: "Diskon", render: (r) => (r.discountPct != null ? <span className="num">{String(r.discountPct)}%</span> : "—") },
            { key: "startDate", label: "Mulai", render: (r) => fmtDate(r.startDate as string) },
            { key: "endDate", label: "Berakhir", render: (r) => fmtDate(r.endDate as string) },
            { key: "minPurchase", label: "Min. beli" },
            { key: "geoRestriction", label: "Wilayah" },
            { key: "sourceUrl", label: "Sumber", render: (r) => <SourceLink url={r.sourceUrl as string} /> },
            { key: "evidenceStatus", label: "Verifikasi", render: (r) => <EvidenceBadge s={r.evidenceStatus as string} /> },
          ]}
        />
      </Card>

      <Card eyebrow="Kalender" title="Promotion Calendar">
        {promos.length ? <Calendar promos={promos} /> : <Empty hint={hint} />}
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card eyebrow="Perbandingan" title="Competitor Promotion Comparison">
          {!comps.length ? (
            <Empty />
          ) : (
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full min-w-[640px] border-separate border-spacing-[2px] text-xs">
                <thead>
                  <tr>
                    <th />
                    {TYPES.map((t) => (
                      <th key={t} className="px-1 text-[10px] font-semibold uppercase leading-tight text-muted">
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comps.map((c) => (
                    <tr key={c}>
                      <th className="pr-2 text-left text-ink">{name(c)}</th>
                      {TYPES.map((t) => {
                        const n = promos.filter((p) => p.competitorId === c && p.promoType === t).length;
                        return (
                          <td key={t} className="num h-9 rounded-[3px] text-center font-bold text-white" style={{ background: seqColor(n, max) }}>
                            {n || ""}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card eyebrow="Intensitas" title="Promotional Intensity by Region">
          <IndonesiaMap values={regionCounts(promos)} unit="promosi" height={220} />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card eyebrow="Mekanisme" title="Promotion Mechanics & Eligibility">
          <DataTable
            rows={promos as unknown as Record<string, unknown>[]}
            dense
            empty={<Empty />}
            cols={[
              { key: "brand", label: "Brand" },
              { key: "promoType", label: "Mekanisme" },
              { key: "minPurchase", label: "Syarat minimum" },
              { key: "geoRestriction", label: "Batasan wilayah" },
              { key: "novelty", label: "Status", render: (r) => (r.novelty === "New" && r.launchDateVerified ? <Pill v="Baru" /> : <span className="text-xs text-muted">Existing / belum terverifikasi</span>) },
            ]}
          />
        </Card>
        <Card eyebrow="Ancaman" title="Commercial Threat Assessment">
          {!threat.length ? <Empty /> : <BarList items={threat} color="#E76624" unit="skor" />}
        </Card>
      </div>
    </div>
  );
}
