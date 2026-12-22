"use client";
import { AlertTriangle, Calculator } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SERIES, regionLabel } from "@/lib/constants";
import { fmtDate, idr, normalizePrice, premiumPct, validateRecord } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, PriceBasis, PriceObservation, RegionId } from "@/lib/types";
import { Btn, Card, DataTable, Empty, EvidenceBadge, ExportBtns, SectionTitle, cx } from "../ui";

type Metric = "perMeter" | "perM2Nominal" | "perM2Effective" | "raw";
const METRIC_LABEL: Record<Metric, string> = { raw: "Harga asli (unit asli)", perMeter: "per meter lari", perM2Nominal: "per m² nominal", perM2Effective: "per m² efektif terpasang" };
/** One fixed theme tone per price basis, reused on the buttons and every chart. */
const METRIC_COLOR: Record<Metric, string> = { raw: "#E76624", perMeter: "#00B4D4", perM2Nominal: "#338CED", perM2Effective: "#1AA88F" };
const BENCH_COLOR = "#FFE600";
const MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
/** Week-of-month bucket: days 1–7 = W1, 8–14 = W2, ... (W5 = 29–31). */
const weekKey = (d: string) => `${d.slice(0, 7)}-W${Math.ceil(Number(d.slice(8, 10)) / 7)}`;
const weekLabel = (k: string) => `${k.slice(-2)} ${MON[Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}`;
function weekRange(from: string, to: string) {
  const out: string[] = [];
  let [y, m, w] = [Number(from.slice(0, 4)), Number(from.slice(5, 7)), Number(from.slice(-1))];
  const end = to;
  for (let guard = 0; guard < 200; guard++) {
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const k = `${y}-${String(m).padStart(2, "0")}-W${w}`;
    out.push(k);
    if (k === end) break;
    w++;
    if (w > Math.ceil(days / 7)) { w = 1; m++; if (m > 12) { m = 1; y++; } }
  }
  return out;
}
const shortIdr = (v: number) => (Math.abs(v) >= 1_000_000 ? `${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt` : `${Math.round(v / 1000).toLocaleString("id-ID")}rb`);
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
              <option key={b} value={b}>{b}</option>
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
  const [showSingle, setShowSingle] = useState(false);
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

  const compBase = specRows.filter((r) => val(r)).map((r) => ({ label: `${name(r.competitorId).split(" /")[0]} · ${r.distributor.replace(/ \(laporan #\d+\)/, "")} · ${shortDate(r.publicationDate)}${r.channel === "Wholesale" ? " grosir" : ""}`, sub: `${shortDate(r.publicationDate)}${r.channel === "Wholesale" ? " · grosir" : ""}`, v: Math.round(val(r)!), id: r.id }));
  const benchVal = benchRow && val(benchRow) ? Math.round(val(benchRow)!) : compBase.length ? Math.min(...compBase.map((c) => c.v)) : 0;
  const benchId = benchRow && val(benchRow) ? benchRow.id : compBase.find((c) => c.v === benchVal)?.id;
  const compData = compBase
    .map((c) => ({ ...c, diff: c.v - benchVal, pct: benchVal ? ((c.v - benchVal) / benchVal) * 100 : 0, isBench: c.id === benchId }))
    .sort((a, b) => a.v - b.v);
  const diffText = (d: { diff: number; pct: number; isBench: boolean }) => (d.isBench ? "Benchmark" : `${d.diff >= 0 ? "+" : "−"}${shortIdr(Math.abs(d.diff))} (${d.pct >= 0 ? "+" : "−"}${Math.abs(d.pct).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%)`);
  const channelData = ["Retail", "Wholesale", "Project"].map((c) => {
    const xs = specRows.filter((r) => r.channel === c && val(r));
    return { channel: c, median: xs.length ? Math.round(median(xs.map((x) => val(x)!))) : null, n: xs.length };
  });
  // Trend only per identical SKU + seller + channel; different distributor listings are never treated as movements.
  const skuKey = (r: (typeof rows)[number]) => `${r.competitorId}|${r.productName}|${r.distributor}|${r.channel}`;
  const trendRows = specRows.filter((r) => r.publicationDate && val(r));
  const seriesKeys = [...new Set(trendRows.map(skuKey))].filter((k) => trendRows.filter((r) => skuKey(r) === k).length >= 2).slice(0, 5);
  const seriesLabel = (k: string) => {
    const [c, p, d] = k.split("|");
    return `${name(c)} · ${p} · ${d}`;
  };
  const usedRows = trendRows.filter((r) => seriesKeys.includes(skuKey(r)));
  const wks = [...new Set(usedRows.map((r) => weekKey(r.publicationDate!)))].sort();
  const weeks = wks.length ? weekRange(wks[0], wks[wks.length - 1]) : [];
  const trend = weeks.map((w) => Object.fromEntries([["week", weekLabel(w)], ...seriesKeys.map((k) => [k, avgOrNull(usedRows.filter((r) => weekKey(r.publicationDate!) === w && skuKey(r) === k).map((r) => val(r)!))])]));
  // Chart 5: price range per product (same product name across sellers) within the active product group.
  const prodRange = [...new Set(groupRows.filter((r) => val(r)).map((r) => `${r.competitorId}|${r.productName}`))]
    .map((k) => {
      const xs = groupRows.filter((r) => `${r.competitorId}|${r.productName}` === k && val(r)).map((r) => val(r)!);
      const [c, pn] = k.split("|");
      const mn = Math.min(...xs), mx = Math.max(...xs);
      return { key: k, brand: name(c).split(" /")[0], product: pn, min: mn, max: mx, med: median(xs), n: xs.length, spread: mn ? ((mx - mn) / mn) * 100 : 0 };
    })
    .sort((a, b) => b.spread - a.spread || b.n - a.n);
  const multi = prodRange.filter((p) => p.n > 1);
  const single = prodRange.filter((p) => p.n === 1);
  const shownRange = showSingle || !multi.length ? prodRange : multi;
  const rMin = prodRange.length ? Math.min(...prodRange.map((p) => p.min)) : 0;
  const rMax = prodRange.length ? Math.max(...prodRange.map((p) => p.max)) : 1;
  const pos = (v: number) => (rMax === rMin ? 50 : ((v - rMin) / (rMax - rMin)) * 100);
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
        {(["raw", "perMeter", "perM2Nominal", "perM2Effective"] as Metric[]).map((m) => (
          <button
            key={m}
            onClick={() => setMetric(m)}
            className={cx("flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-semibold transition", metric === m ? "text-[#050E1F]" : "bg-card text-ink hover:brightness-125")}
            style={{ borderColor: METRIC_COLOR[m], background: metric === m ? METRIC_COLOR[m] : undefined }}
          >
            <i className="inline-block h-2 w-2 rounded-full" style={{ background: metric === m ? "#050E1F" : METRIC_COLOR[m] }} />
            {METRIC_LABEL[m]}
          </button>
        ))}
        <select value={channel} onChange={(e) => setChannel(e.target.value)} className="h-8 rounded-sm border border-line bg-card px-2 text-xs text-ink">
          <option value="">Semua channel</option>
          <option value="Retail">Retail</option>
          <option value="Wholesale">Wholesale</option>
          <option value="Project">Project</option>
        </select>
        {region && (
          <Btn onClick={() => setRegion("")} active>
            Wilayah: {regionLabel(region)} ✕
          </Btn>
        )}
      </div>

      <Card eyebrow="Chart 1" title="Competitor Price Comparison (spec-matched)" action={<span className="text-[11px] text-muted">Selisih vs {benchRow ? "benchmark terpilih" : "harga termurah"}</span>}>
        {!compData.length ? (
          <Empty hint={noData ? emptyHint : "Tidak ada harga yang dapat dinormalisasi untuk grup spesifikasi ini."} />
        ) : (
          <>
            <ResponsiveContainer width="100%" height={360}>
              <BarChart data={compData} margin={{ top: 28, right: 16, left: 70, bottom: 8 }}>
                <CartesianGrid vertical={false} stroke="#1C3766" />
                <XAxis dataKey="label" interval={0} angle={-35} textAnchor="end" height={110} tick={{ fill: "#E7E8EC", fontSize: 10 }} />
                <YAxis tick={{ fill: "#9DA2B3", fontSize: 11 }} tickFormatter={(v) => shortIdr(v as number)} domain={[0, (m: number) => m * 1.12]} />
                <ReferenceLine y={benchVal} stroke={BENCH_COLOR} strokeDasharray="4 3" />
                <Tooltip
                  {...TT}
                  cursor={{ fill: "rgba(0,180,212,0.08)" }}
                  formatter={(v, _n, p) => {
                    const d = p.payload as (typeof compData)[number];
                    return [`${idr(v as number)} · ${diffText(d)}`, `${METRIC_LABEL[metric]} · ${d.sub}`];
                  }}
                />
                <Bar dataKey="v" radius={[4, 4, 0, 0]} maxBarSize={46} onClick={(d: { id?: string }) => { const r = specRows.find((x) => x.id === d.id); if (r) open({ kind: "record", title: r.productName, record: r as unknown as AnyRecord, dataset: "prices" }); }} className="cursor-pointer">
                  {compData.map((d) => (
                    <Cell key={d.id} fill={d.isBench ? BENCH_COLOR : METRIC_COLOR[metric]} />
                  ))}
                  <LabelList dataKey="v" position="top" content={(props) => {
                    const { x, y, width, index } = props as { x: number; y: number; width: number; index: number };
                    const d = compData[index];
                    return (
                      <g>
                        <text x={x + width / 2} y={y - 16} textAnchor="middle" fill="#E7E8EC" fontSize={10}>{shortIdr(d.v)}</text>
                        <text x={x + width / 2} y={y - 4} textAnchor="middle" fill={d.isBench ? BENCH_COLOR : d.diff > 0 ? "#F05252" : "#0AC84E"} fontSize={10} fontWeight={700}>{d.isBench ? "Benchmark" : `${d.pct >= 0 ? "+" : "−"}${Math.abs(d.pct).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`}</text>
                      </g>
                    );
                  }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="scroll-thin mt-2 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wide text-muted">
                    <th className="py-1">Listing</th><th>Tanggal</th><th className="text-right">{METRIC_LABEL[metric]}</th><th className="text-right">Selisih Rp</th><th className="text-right">Selisih %</th>
                  </tr>
                </thead>
                <tbody>
                  {compData.map((d) => (
                    <tr key={d.id} className={cx("border-t border-line/50", d.isBench && "bg-[#FFE600]/10")}>
                      <td className="py-1 text-ink">{d.label}</td>
                      <td className="num text-muted">{d.sub}</td>
                      <td className="num text-right text-ink">{idr(d.v)}</td>
                      <td className={cx("num text-right", d.isBench ? "text-[#FFE600]" : d.diff > 0 ? "text-crit" : "text-good")}>{d.isBench ? "benchmark" : `${d.diff >= 0 ? "+" : "−"}${idr(Math.abs(d.diff))}`}</td>
                      <td className={cx("num text-right font-semibold", d.isBench ? "text-[#FFE600]" : d.diff > 0 ? "text-crit" : "text-good")}>{d.isBench ? "—" : `${d.pct >= 0 ? "+" : "−"}${Math.abs(d.pct).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-[11px] text-dim">Kuning = benchmark (pilih di dropdown Benchmark; default harga termurah). Selisih antar-listing adalah perbedaan harga antar penjual pada titik waktu masing-masing, bukan pergerakan harga.</p>
          </>
        )}
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card eyebrow="Chart 2" title="Weekly Price Trend (per minggu)">
          {!seriesKeys.length ? (
            <Empty hint={noData ? emptyHint : "Tren membutuhkan ≥ 2 observasi bertanggal untuk SKU, penjual, dan channel yang sama. Listing dari distributor berbeda tidak dihitung sebagai pergerakan harga."} />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trend} margin={{ right: 16 }}>
                <CartesianGrid vertical={false} stroke="#1C3766" />
                <XAxis dataKey="week" tick={{ fill: "#9DA2B3", fontSize: 11 }} interval={0} angle={-30} textAnchor="end" height={50} />
                <YAxis domain={[0, (m: number) => Math.ceil((m * 1.15) / 1000) * 1000]} tick={{ fill: "#9DA2B3", fontSize: 11 }} tickFormatter={(v) => shortIdr(v as number)} />
                <Tooltip {...TT} formatter={(v, n) => [idr(v as number), seriesLabel(String(n))]} labelFormatter={(l) => `Minggu ${String(l)}`} />
                <Legend formatter={(v) => <span className="text-xs text-ink">{seriesLabel(String(v))}</span>} />
                {seriesKeys.map((k, i) => (
                  <Line key={k} dataKey={k} stroke={SERIES[i]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: "#0A1A35" }} connectNulls isAnimationActive={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
          <p className="mt-1 text-[11px] text-dim">W1 = tanggal 1–7, W2 = 8–14, W3 = 15–21, W4 = 22–28, W5 = 29–31. Hanya SKU + penjual + channel yang sama; minggu tanpa observasi dibiarkan kosong.</p>
        </Card>
        <Card eyebrow="Chart 4" title="Retail vs Wholesale vs Project">
          {!channelData.some((c) => c.n) ? (
            <Empty hint={noData ? emptyHint : undefined} />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={channelData}>
                <CartesianGrid vertical={false} stroke="#1C3766" />
                <XAxis dataKey="channel" tick={{ fill: "#E7E8EC", fontSize: 12 }} />
                <YAxis tick={{ fill: "#9DA2B3", fontSize: 11 }} tickFormatter={(v) => shortIdr(v as number)} />
                <Tooltip {...TT} formatter={(v, _n, p) => [`${idr(v as number)} (median, n=${(p.payload as { n: number }).n})`, METRIC_LABEL[metric]]} />
                <Bar dataKey="median" fill={METRIC_COLOR[metric]} radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <Card eyebrow="Chart 5" title={`Product vs Range Spread (${METRIC_LABEL[metric]})`}>
        {!prodRange.length ? (
          <Empty hint={noData ? emptyHint : "Tidak ada harga yang dapat dinormalisasi untuk metrik ini pada kategori aktif."} />
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-[minmax(180px,260px)_1fr_150px] gap-3 text-[10px] uppercase tracking-wide text-muted">
              <span>Produk</span>
              <span className="flex justify-between"><span className="num">{shortIdr(rMin)}</span><span className="num">{shortIdr(rMax)}</span></span>
              <span className="text-right">Rentang · spread</span>
            </div>
            {shownRange.map((p) => (
              <div key={p.key} className="grid grid-cols-[minmax(180px,260px)_1fr_150px] items-center gap-3 text-xs" title={`${p.brand} ${p.product}: ${idr(p.min)} – ${idr(p.max)}, median ${idr(p.med)}, n=${p.n}`}>
                <span className="truncate text-ink"><b>{p.brand}</b> · {p.product}</span>
                <div className="relative h-5 rounded-sm bg-card">
                  <div className="absolute top-1 h-3 rounded-full" style={{ left: `${pos(p.min)}%`, width: `${Math.max(pos(p.max) - pos(p.min), 0.8)}%`, background: METRIC_COLOR[metric], opacity: 0.85 }} />
                  <div className="absolute top-0 h-5 w-[3px] rounded-sm bg-[#FFE600]" style={{ left: `calc(${pos(p.med)}% - 1px)` }} title="median" />
                </div>
                <span className="num text-right text-muted">
                  {p.n > 1 ? <>{shortIdr(p.min)}–{shortIdr(p.max)} · <b className={p.spread >= 10 ? "text-crit" : p.spread >= 5 ? "text-warn" : "text-good"}>{p.spread.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%</b></> : <>{shortIdr(p.min)} · <span className="text-dim">1 listing</span></>}
                  <span className="text-dim"> (n={p.n})</span>
                </span>
              </div>
            ))}
            {multi.length > 0 && single.length > 0 && (
              <button onClick={() => setShowSingle(!showSingle)} className="no-print text-xs font-semibold text-cyan hover:underline">
                {showSingle ? "Sembunyikan" : "Tampilkan"} {single.length} produk dengan 1 listing
              </button>
            )}
            <p className="pt-1 text-[11px] text-dim">Batang = rentang min–maks harga produk yang sama di berbagai penjual (kategori aktif, metrik aktif); garis kuning = median. Spread = (maks − min) ÷ min. Spread mencerminkan perbedaan antar penjual/waktu, bukan pergerakan harga mingguan.</p>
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
