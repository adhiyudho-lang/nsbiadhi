"use client";
import { AlertTriangle, Calculator } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { REGIONS, SERIES, regionLabel } from "@/lib/constants";
import { fmtDate, idr, normalizePrice, premiumPct, validateRecord } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, PriceBasis, PriceObservation, RegionId } from "@/lib/types";
import { IndonesiaMap } from "../charts";
import { Btn, Card, DataTable, Empty, EvidenceBadge, ExportBtns, SectionTitle, cx } from "../ui";

type Metric = "perMeter" | "perM2Nominal" | "perM2Effective" | "raw";
const METRIC_LABEL: Record<Metric, string> = { raw: "Harga asli (unit asli)", perMeter: "per meter lari", perM2Nominal: "per m² nominal", perM2Effective: "per m² efektif terpasang" };
const TT = { contentStyle: { background: "#050E1F", border: "1px solid #1C3766", fontSize: 12 }, labelStyle: { color: "#E7E8EC" } };

function NormalizationCalculator() {
  const [price, setPrice] = useState(0);
  const [basis, setBasis] = useState<PriceBasis>("per batang");
  const [len, setLen] = useState(6);
  const [nom, setNom] = useState(0);
  const [eff, setEff] = useState(0);
  const n = normalizePrice({ priceIdr: price, priceBasis: basis, lengthM: len, nominalWidthMm: nom || undefined, effectiveWidthMm: eff || undefined, productCategory: "Multi-kategori" } as PriceObservation);
  const inp = "mt-0.5 w-full rounded-sm border border-line bg-bg px-2 py-1.5 text-sm text-ink num";
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
      <div className="grid grid-cols-2 gap-2 text-xs text-dim">
        <label>
          Harga (Rp)
          <input type="number" className={inp} value={price || ""} onChange={(e) => setPrice(+e.target.value)} />
        </label>
        <label>
          Basis harga
          <select className={inp} value={basis} onChange={(e) => setBasis(e.target.value as PriceBasis)}>
            {["per batang", "per lembar", "per meter lari", "per m² nominal"].map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Panjang (m)
          <input type="number" step="0.1" className={inp} value={len || ""} onChange={(e) => setLen(+e.target.value)} />
        </label>
        <label>
          Lebar nominal (mm)
          <input type="number" className={inp} value={nom || ""} onChange={(e) => setNom(+e.target.value)} />
        </label>
        <label className="col-span-2">
          Lebar efektif / coverage (mm)
          <input type="number" className={inp} value={eff || ""} onChange={(e) => setEff(+e.target.value)} />
        </label>
      </div>
      <div className="rounded-sm border border-line bg-card/50 p-3 text-xs">
        <div className="eyebrow mb-2">Perhitungan yang digunakan</div>
        {price ? (
          <ol className="num list-decimal space-y-1 pl-4 text-ink/90">
            {n.formula.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ol>
        ) : (
          <span className="text-dim">Masukkan harga untuk melihat langkah normalisasi.</span>
        )}
        <p className="mt-2 text-[11px] text-dim">Kalkulator bantu ini tidak menyimpan data dan tidak muncul di chart.</p>
      </div>
    </div>
  );
}

export function PricingTab() {
  const { data, open } = useStore();
  const name = useCompetitorName();
  const [metric, setMetric] = useState<Metric>("perMeter");
  const [spec, setSpec] = useState("");
  const [group, setGroup] = useState<PriceGroup | "">("");
  const [channel, setChannel] = useState("");
  const [bench, setBench] = useState("");
  const [region, setRegion] = useState<RegionId | "">("");

  const rows = useMemo(
    () =>
      data.prices
        .filter((p) => !channel || p.channel === channel)
        .filter((p) => !region || p.regions?.includes(region))
        .map((p) => ({ ...p, n: normalizePrice(p) })),
    [data.prices, channel, region],
  );
  const groupCounts = PRICE_GROUPS.map((g) => ({ g, n: rows.filter((r) => priceGroup(r) === g).length }));
  const activeGroup: PriceGroup = group || groupCounts.find((x) => x.n)?.g || PRICE_GROUPS[0];
  const groupRows = rows.filter((r) => priceGroup(r) === activeGroup);
  // Default spec: complete specs first, then most Verified listings, then most rows.
  const specs = [...new Set(groupRows.map((r) => r.n.specKey))].sort((a, b) => {
    const st = (k: string) => {
      const xs = groupRows.filter((r) => r.n.specKey === k);
      return [xs.some((r) => r.n.specComplete) ? 1 : 0, xs.filter((r) => String(r.evidenceStatus).startsWith("Verified")).length, xs.length];
    };
    const [x, y] = [st(a), st(b)];
    return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
  });
  const curSpec = spec && specs.includes(spec) ? spec : specs[0];
  const specRows = groupRows.filter((r) => r.n.specKey === curSpec);
  const val = (r: (typeof rows)[number]) => (metric === "raw" ? r.priceIdr : r.n[metric]);
  const benchRow = specRows.find((r) => r.id === bench);
  const incomplete = rows.filter((r) => !r.n.specComplete).length;

  const compData = specRows.filter((r) => val(r)).map((r) => ({ label: `${name(r.competitorId).split(" /")[0]} · ${r.distributor.replace(/ \(laporan #\d+\)/, "")} · ${shortDate(r.publicationDate)}${r.channel === "Wholesale" ? " · grosir" : ""}`, v: Math.round(val(r)!), id: r.id }));
  const channelData = ["Retail", "Wholesale", "Project"].map((c) => {
    const xs = specRows.filter((r) => r.channel === c && val(r));
    return { channel: c, median: xs.length ? Math.round(median(xs.map((x) => val(x)!))) : null, n: xs.length };
  });
  const regionData = REGIONS.filter((g) => g.id !== "nasional")
    .map((g) => {
      const xs = specRows.filter((r) => r.regions?.includes(g.id) && val(r));
      return { region: g.label, id: g.id, median: xs.length ? Math.round(median(xs.map((x) => val(x)!))) : null, n: xs.length };
    })
    .filter((x) => x.n);
  // Trend only per identical SKU + seller + channel; different distributor listings are never treated as movements.
  const skuKey = (r: (typeof rows)[number]) => `${r.competitorId}|${r.productName}|${r.distributor}|${r.channel}`;
  const trendRows = specRows.filter((r) => r.publicationDate && val(r));
  const seriesKeys = [...new Set(trendRows.map(skuKey))].filter((k) => trendRows.filter((r) => skuKey(r) === k).length >= 2).slice(0, 5);
  const seriesLabel = (k: string) => {
    const [c, p, d] = k.split("|");
    return `${name(c)} · ${p} · ${d}`;
  };
  const dates = [...new Set(trendRows.filter((r) => seriesKeys.includes(skuKey(r))).map((r) => r.publicationDate))].sort();
  const trend = dates.map((d) => Object.fromEntries([["date", d], ...seriesKeys.map((k) => [k, avgOrNull(trendRows.filter((r) => r.publicationDate === d && skuKey(r) === k).map((r) => val(r)!))])]));
  const premiumBySpec = specs.map((s) => {
    const xs = groupRows.filter((r) => r.n.specKey === s && r.n.perMeter);
    return { spec: s, min: xs.length ? Math.min(...xs.map((x) => x.n.perMeter!)) : 0, max: xs.length ? Math.max(...xs.map((x) => x.n.perMeter!)) : 0, n: xs.length };
  });

  const noData = !data.prices.length;
  const emptyHint = "Belum ada observasi harga. Impor data harga (CSV/Excel/JSON) di tab Kelola Data — sertakan grade, BMT/TCT, coating mass, lebar efektif, PPN, ongkir, MOQ, dan masa berlaku quotation.";

  return (
    <div className="space-y-5">
      <SectionTitle sub="Pertanyaan #3: bagaimana harga kompetitor berubah untuk spesifikasi setara? Perbandingan hanya dilakukan di dalam satu grup spesifikasi (kategori · tebal · BMT/TCT · grade · coating mass). Listing distributor yang berbeda tidak dianggap pergerakan harga mingguan.">
        Pricing Intelligence
      </SectionTitle>

      <div className="no-print rounded-md border border-line bg-card/40 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Produk:</span>
          {groupCounts.map(({ g, n }) => (
            <Btn key={g} active={activeGroup === g} onClick={() => { setGroup(g); setSpec(""); setBench(""); }}>
              {g} <span className="num text-dim">({n})</span>
            </Btn>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Spesifikasi:</span>
          {specs.length > 0 ? (
            <select value={curSpec} onChange={(e) => { setSpec(e.target.value); setBench(""); }} className="h-8 max-w-[460px] rounded-sm border border-line bg-card px-2 text-xs text-ink">
              {specs.map((s) => (
                <option key={s} value={s}>
                  {specLabel(s)} ({groupRows.filter((r) => r.n.specKey === s).length} listing)
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-dim">Insufficient Verified Data untuk kategori ini.</span>
          )}
          {specRows.length > 0 && (
            <select value={bench} onChange={(e) => setBench(e.target.value)} className="h-8 rounded-sm border border-line bg-card px-2 text-xs text-ink">
              <option value="">Benchmark: pilih…</option>
              {specRows.map((r) => (
                <option key={r.id} value={r.id}>
                  {name(r.competitorId)} · {r.productName} · {r.distributor}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-md border border-line bg-card/40 px-4 py-3 text-xs text-muted">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
        <span>
          Aturan: BMT ≠ TCT · lebar nominal ≠ lebar efektif · Verified Public Listing ≠ Verified Quotation/Transaction · data historis ditandai Historical Benchmark. Satuan asli dipertahankan; setiap harga normalisasi menampilkan rumusnya (klik baris).
        </span>
      </div>

      <div className="no-print flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Metrik:</span>
        {(Object.keys(METRIC_LABEL) as Metric[]).map((m) => (
          <Btn key={m} active={metric === m} onClick={() => setMetric(m)}>
            {METRIC_LABEL[m]}
          </Btn>
        ))}
        <select value={channel} onChange={(e) => setChannel(e.target.value)} className="h-8 rounded-sm border border-line bg-card px-2 text-xs text-ink">
          <option value="">Semua channel</option>
          <option>Retail</option>
          <option>Wholesale</option>
          <option>Project</option>
        </select>
        {region && (
          <Btn onClick={() => setRegion("")} active>
            Wilayah: {regionLabel(region)} ✕
          </Btn>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card eyebrow="Chart 1" title="Competitor Price Comparison (spec-matched)">
          {!compData.length ? (
            <Empty hint={noData ? emptyHint : "Tidak ada harga yang dapat dinormalisasi untuk grup spesifikasi ini."} />
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(220, compData.length * 30 + 40)}>
              <BarChart data={compData} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} stroke="#1C3766" />
                <XAxis type="number" tick={{ fill: "#9DA2B3", fontSize: 11 }} tickFormatter={(v) => (v / 1000).toFixed(0) + "k"} />
                <YAxis type="category" dataKey="label" width={250} interval={0} tick={{ fill: "#E7E8EC", fontSize: 11 }} />
                <Tooltip {...TT} formatter={(v) => [idr(v as number), METRIC_LABEL[metric]]} />
                <Bar dataKey="v" fill={SERIES[0]} radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card eyebrow="Chart 2" title="Weekly / Monthly Price Trend">
          {!seriesKeys.length ? (
            <Empty hint={noData ? emptyHint : "Tren membutuhkan ≥ 2 observasi bertanggal untuk SKU, penjual, dan channel yang sama. Listing dari distributor berbeda tidak dihitung sebagai pergerakan harga."} />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trend} margin={{ right: 16 }}>
                <CartesianGrid vertical={false} stroke="#1C3766" />
                <XAxis dataKey="date" tick={{ fill: "#9DA2B3", fontSize: 11 }} tickFormatter={fmtDate} />
                <YAxis domain={[0, (m: number) => Math.ceil((m * 1.15) / 1000) * 1000]} tick={{ fill: "#9DA2B3", fontSize: 11 }} tickFormatter={(v) => (v / 1000).toFixed(0) + "k"} />
                <Tooltip {...TT} formatter={(v, n) => [idr(v as number), seriesLabel(String(n))]} labelFormatter={(l) => fmtDate(String(l))} />
                <Legend formatter={(v) => <span className="text-xs text-ink">{seriesLabel(String(v))}</span>} />
                {seriesKeys.map((k, i) => (
                  <Line key={k} dataKey={k} stroke={SERIES[i]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: "#0A1A35" }} connectNulls isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card eyebrow="Chart 3" title="Regional Price Comparison">
          <IndonesiaMap values={Object.fromEntries(regionData.map((r) => [r.id, r.n]))} unit="observasi" selected={region} onSelect={(r) => setRegion(r === region ? "" : r)} height={220} />
          {regionData.length ? (
            <table className="mt-3 w-full text-xs">
              <tbody>
                {regionData.map((r) => (
                  <tr key={r.id} className="border-b border-line/50">
                    <td className="py-1.5 text-ink">{r.region}</td>
                    <td className="num py-1.5 text-right">{idr(r.median!)}</td>
                    <td className="num py-1.5 text-right text-dim">n={r.n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-2 text-xs text-dim">Insufficient Verified Data per wilayah.</p>
          )}
        </Card>
        <Card eyebrow="Chart 4" title="Retail vs Wholesale vs Project">
          {!channelData.some((c) => c.n) ? (
            <Empty hint={noData ? emptyHint : undefined} />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={channelData}>
                <CartesianGrid vertical={false} stroke="#1C3766" />
                <XAxis dataKey="channel" tick={{ fill: "#E7E8EC", fontSize: 12 }} />
                <YAxis tick={{ fill: "#9DA2B3", fontSize: 11 }} tickFormatter={(v) => (v / 1000).toFixed(0) + "k"} />
                <Tooltip {...TT} formatter={(v, _n, p) => [`${idr(v as number)} (median, n=${(p.payload as { n: number }).n})`, METRIC_LABEL[metric]]} />
                <Bar dataKey="median" fill={SERIES[2]} radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <Card eyebrow="Chart 5" title="Price Premium by Product Specification (rentang harga per m')">
        {!premiumBySpec.some((p) => p.n) ? (
          <Empty hint={noData ? emptyHint : undefined} />
        ) : (
          <div className="space-y-2">
            {premiumBySpec.map((p) => (
              <div key={p.spec} className="grid grid-cols-[1fr_auto] gap-3 text-xs">
                <span className="truncate text-ink">{specLabel(p.spec)}</span>
                <span className="num text-muted">
                  {idr(p.min)} – {idr(p.max)} <span className="text-dim">(n={p.n}, spread {p.min ? (((p.max - p.min) / p.min) * 100).toFixed(1) : "—"}%)</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card
        eyebrow={`${rows.length} observasi · ${incomplete} spesifikasi tidak lengkap`}
        title="Price Observations"
        action={<ExportBtns rows={rows.map(({ n, ...r }) => ({ ...r, perMeter: n.perMeter, perM2Nominal: n.perM2Nominal, perM2Effective: n.perM2Effective, specKey: n.specKey }))} name="price-observations" />}
      >
        <DataTable
          rows={rows as unknown as Record<string, unknown>[]}
          dense
          empty={<Empty hint={emptyHint} />}
          onRow={(r) => {
            const { n, ...rest } = r as unknown as (typeof rows)[number];
            open({ kind: "record", title: `${name(rest.competitorId)} · ${rest.productName}`, record: { ...rest, formula: n.formula.join(" → ") } as unknown as AnyRecord, dataset: "prices" });
          }}
          cols={[
            { key: "competitorId", label: "Brand", render: (r) => name(r.competitorId as string) },
            { key: "productName", label: "Produk" },
            { key: "distributor", label: "Distributor" },
            { key: "channel", label: "Channel" },
            { key: "priceIdr", label: "Harga asli", render: (r) => <span className="num">{idr(r.priceIdr as number)} <span className="text-dim">{String(r.priceBasis)}</span></span> },
            { key: "perMeter", label: "per m'", render: (r) => <span className="num">{idr((r.n as { perMeter?: number }).perMeter)}</span> },
            { key: "perM2Effective", label: "per m² efektif", render: (r) => <span className="num">{idr((r.n as { perM2Effective?: number }).perM2Effective)}</span> },
            {
              key: "premium",
              label: "vs benchmark",
              sortable: false,
              render: (r) => {
                const row = r as unknown as (typeof rows)[number];
                if (!benchRow || row.n.specKey !== benchRow.n.specKey) return <span className="text-dim">—</span>;
                const p = premiumPct(val(row), val(benchRow));
                return p == null ? "—" : <span className={cx("num font-semibold", p > 0 ? "text-warn" : p < 0 ? "text-good" : "text-muted")}>{p > 0 ? "+" : ""}{p.toFixed(1)}%</span>;
              },
            },
            { key: "spec", label: "Spesifikasi", sortable: false, render: (r) => <span className={cx("text-[11px]", (r.n as { specComplete: boolean }).specComplete ? "text-muted" : "text-warn")}>{(r.n as { specKey: string }).specKey}</span> },
            { key: "vatIncluded", label: "PPN", render: (r) => (r.vatIncluded == null ? "?" : r.vatIncluded ? "Incl." : "Excl.") },
            { key: "publicationDate", label: "Tanggal", render: (r) => fmtDate(r.publicationDate as string) },
            { key: "evidenceStatus", label: "Bukti", render: (r) => <EvidenceBadge s={r.evidenceStatus as string} /> },
            { key: "flags", label: "Flag", sortable: false, render: (r) => <span className="num text-xs text-warn">{validateRecord(r as AnyRecord).length || ""}</span> },
          ]}
        />
      </Card>

      <Card eyebrow="Transparansi" title={<span className="flex items-center gap-2"><Calculator className="h-4 w-4 text-cyan" /> Kalkulator normalisasi harga</span>}>
        <NormalizationCalculator />
      </Card>
    </div>
  );
}

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function avgOrNull(xs: number[]) {
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}

const MON_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
function shortDate(d?: string) {
  if (!d) return "tgl ?";
  const [y, m, dd] = d.split("-");
  return `${dd ? Number(dd) + " " : ""}${MON_SHORT[Number(m) - 1] ?? ""} ${y.slice(2)}`.trim();
}

export const PRICE_GROUPS = ["Baja Ringan", "Atap Metal Spandek/Trimdek", "Genteng Metal Berpasir", "Genteng Metal Polos", "Lainnya"] as const;
export type PriceGroup = (typeof PRICE_GROUPS)[number];
/** Display grouping for the spec picker (derived from category + product name; does not change the spec key). */
export function priceGroup(p: Pick<PriceObservation, "productCategory" | "productName">): PriceGroup {
  const nm = (p.productName || "").toLowerCase();
  if (/pemasangan|jasa/.test(nm)) return "Lainnya";
  if (/(genteng|tile)/.test(nm) && /polos/.test(nm)) return "Genteng Metal Polos";
  if (p.productCategory === "Light Gauge Steel C75 & Reng") return "Baja Ringan";
  if (p.productCategory === "Metal Roofing / Spandek / Trimdek") return "Atap Metal Spandek/Trimdek";
  if (p.productCategory === "Stone-Coated Metal Roofing") return "Genteng Metal Berpasir";
  return "Lainnya";
}
/** "Cat | 0.25 | ? | ? | AZ70" -> "Tebal 0,25 mm · BMT/TCT n/a · grade n/a · AZ70" */
function specLabel(k: string) {
  const [, th, basis, grade, coat] = k.split(" | ");
  const na = (v: string | undefined, l: string) => (!v || v === "?" ? `${l} n/a` : v);
  return [th && th !== "?" ? `Tebal ${th.replace(".", ",")} mm` : "Tebal n/a", na(basis, "BMT/TCT"), na(grade, "grade"), na(coat, "coating")].join(" · ");
}
