"use client";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import cap from "../../../data/capacity.json";
import { Btn, Card, EvidenceBadge, cx } from "../ui";

type ProdKey = keyof typeof cap.products;
interface CapRow {
  company: string;
  competitorId: string;
  izzasiMember: boolean;
  values: Record<string, number>;
  warna?: number;
  note?: string;
}

const TT = {
  contentStyle: {
    background: "#050E1F",
    border: "1px solid #1C3766",
    fontSize: 12,
  },
  labelStyle: { color: "#E7E8EC" },
};
const PALETTE = [
  "#00A3C4",
  "#E76624",
  "#338CED",
  "#1AA88F",
  "#C463D6",
  "#8A93A6",
  "#D9A441",
];
const kt = (v: number) =>
  v >= 1_000_000
    ? `${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`
    : `${Math.round(v / 1000).toLocaleString("id-ID")} rb`;
const th = (v: number) =>
  (v / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 });
const full = (v: number) => v.toLocaleString("id-ID");
const pct = (v: number) =>
  `${(v * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
const isSelf = (r: CapRow) => r.competitorId === "bluescope";

export function CapacityBenchmark() {
  const [pk, setPk] = useState<ProdKey>("bjlas");
  const prod = cap.products[pk];
  const years = prod.years.map(String);
  const rows = prod.rows as CapRow[];
  const [yearSel, setYearSel] = useState<string>("2026");
  const year = years.includes(yearSel) ? yearSel : years[years.length - 1];
  const [sortBy, setSortBy] = useState<"tahun" | "nama">("tahun");
  const [focus, setFocus] = useState<string | null>(null);
  const [membersOnly, setMembersOnly] = useState(false);

  const shown = rows.filter((r) => !membersOnly || r.izzasiMember);
  const total = (y: string) =>
    shown.reduce((s, r) => s + (r.values[y] ?? 0), 0);
  const sorted = useMemo(
    () =>
      [...shown].sort((a, b) =>
        sortBy === "nama"
          ? a.company.localeCompare(b.company)
          : (b.values[year] ?? 0) - (a.values[year] ?? 0),
      ),
    [shown, sortBy, year],
  );
  const colMax = Math.max(
    ...shown.flatMap((r) => years.map((y) => r.values[y] ?? 0)),
  );
  const color = (r: CapRow) =>
    isSelf(r)
      ? "#FFE600"
      : PALETTE[rows.filter((x) => !isSelf(x)).indexOf(r) % PALETTE.length];

  const self = rows.find(isSelf);
  const tY = total(year);
  const sY = self?.values[year] ?? 0;
  const rank = sorted.filter((r) => (r.values[year] ?? 0) > sY).length + 1;
  const first = years.find((y) => total(y) > 0)!;
  const proj = (y: string) => Number(y) >= cap.projectionFrom;

  const chartData = years.map((y) => ({
    year: y,
    ...Object.fromEntries(shown.map((r) => [r.company, r.values[y] ?? 0])),
  }));
  const shareRows = sorted.filter((r) => (r.values[year] ?? 0) > 0);

  return (
    <Card
      eyebrow={`Sumber: IZZASI · ${cap.unit.split(" (")[0]}`}
      title="Industry Capacity Benchmark — Coated Steel Indonesia"
      action={<EvidenceBadge s={cap.evidenceStatus} />}
    >
      <div className="no-print mb-3 flex flex-wrap items-center gap-2">
        {(Object.keys(cap.products) as ProdKey[]).map((k) => (
          <Btn
            key={k}
            active={pk === k}
            onClick={() => {
              setPk(k);
              setFocus(null);
            }}
            title={cap.products[k].desc}
          >
            {cap.products[k].label}
          </Btn>
        ))}
        <span className="mx-2 h-5 w-px bg-line" />
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input
            type="checkbox"
            checked={membersOnly}
            onChange={(e) => setMembersOnly(e.target.checked)}
          />{" "}
          Anggota IZZASI saja
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          Urutkan
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "tahun" | "nama")}
            className="rounded-sm border border-line bg-bg px-1.5 py-0.5 text-ink"
          >
            <option value="tahun">Kapasitas {year}</option>
            <option value="nama">Nama</option>
          </select>
        </label>
      </div>

      {/* KPI strip */}
      <div className="mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label={`Total kapasitas ${year}${proj(year) ? " (proyeksi)" : ""}`}
          value={kt(tY)}
          sub={`${shareRows.length} produsen`}
        />
        <Kpi
          label={`NS BlueScope ${year}`}
          value={self ? kt(sY) : "Tidak ada"}
          sub={
            self
              ? `Peringkat #${rank} dari ${shareRows.length}`
              : "NSBI tidak memproduksi BJLS (galvanis) menurut data ini"
          }
          tone="self"
        />
        <Kpi
          label="Pangsa kapasitas NSBI"
          value={self && tY ? pct(sY / tY) : "—"}
          sub={
            self && total(first)
              ? `${first}: ${pct((self.values[first] ?? 0) / total(first))}`
              : undefined
          }
          tone="self"
        />
        <Kpi
          label={`Pertumbuhan industri ${first}→${year}`}
          value={
            total(first)
              ? `${tY >= total(first) ? "+" : ""}${pct(tY / total(first) - 1)}`
              : "—"
          }
          sub={`${kt(total(first))} → ${kt(tY)}`}
        />
      </div>

      <div className="space-y-5">
        {/* Visual table */}
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full border-separate border-spacing-[2px] text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-panel text-left text-[10px] font-semibold uppercase text-muted">
                  Perusahaan
                </th>
                {years.map((y) => (
                  <th key={y} className="p-0">
                    <button
                      onClick={() => setYearSel(y)}
                      className={cx(
                        "w-full rounded-[3px] px-1 py-1 text-[10px] font-semibold",
                        y === year
                          ? "bg-cyan/25 text-cyan"
                          : proj(y)
                            ? "text-dim italic"
                            : "text-muted hover:text-ink",
                      )}
                      title={proj(y) ? "Proyeksi" : "Klik untuk memilih tahun"}
                    >
                      {y}
                      {proj(y) && "ᴾ"}
                    </button>
                  </th>
                ))}
                {pk === "bjls" && (
                  <th className="px-1 text-[10px] font-semibold uppercase text-muted">
                    BJLS Warna
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr
                  key={r.company}
                  className={cx(focus && focus !== r.company && "opacity-40")}
                >
                  <th className="sticky left-0 z-10 bg-panel pr-2 text-left">
                    <button
                      onClick={() =>
                        setFocus(focus === r.company ? null : r.company)
                      }
                      className={cx(
                        "whitespace-nowrap font-semibold",
                        isSelf(r)
                          ? "text-[#FFE600]"
                          : "text-ink hover:text-cyan",
                      )}
                      title={r.note ?? "Klik untuk fokus"}
                    >
                      <span
                        className="mr-1.5 inline-block h-2 w-2 rounded-full"
                        style={{ background: color(r) }}
                      />
                      {r.company}
                      {!r.izzasiMember && <span className="text-warn">*</span>}
                      {r.note && <span className="text-dim">#</span>}
                    </button>
                  </th>
                  {years.map((y) => {
                    const v = r.values[y];
                    const t = v ? Math.sqrt(v / colMax) : 0;
                    return (
                      <td key={y} className="p-0">
                        <div
                          title={
                            v
                              ? `${r.company} · ${y}: ${full(v)} (${pct(v / total(y))} dari total)`
                              : `${r.company} · ${y}: belum beroperasi / tidak tercantum`
                          }
                          onClick={() => setYearSel(y)}
                          className={cx(
                            "num flex h-8 min-w-[46px] cursor-pointer items-center justify-center rounded-[3px] text-[11px]",
                            v ? "font-semibold text-white" : "text-dim/50",
                            y === year && "ring-1 ring-cyan/70",
                            proj(y) &&
                              !!v &&
                              "border border-dashed border-white/20",
                          )}
                          style={{
                            background: v
                              ? isSelf(r)
                                ? `rgba(255,230,0,${0.2 + 0.6 * t})`
                                : `rgba(0,163,196,${0.12 + 0.68 * t})`
                              : undefined,
                            color: v && isSelf(r) ? "#0A1A33" : undefined,
                          }}
                        >
                          {v ? th(v) : "·"}
                        </div>
                      </td>
                    );
                  })}
                  {pk === "bjls" && (
                    <td className="num px-1 text-center text-[11px]">
                      {r.warna ? (
                        th(r.warna)
                      ) : (
                        <span className="text-dim/50">·</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              <tr>
                <th className="sticky left-0 z-10 bg-panel pr-2 text-left font-bold text-ink">
                  TOTAL
                </th>
                {years.map((y) => (
                  <td
                    key={y}
                    className={cx(
                      "num px-1 py-1.5 text-center text-[11px] font-bold",
                      y === year ? "text-cyan" : "text-ink",
                    )}
                  >
                    {th(total(y))}
                  </td>
                ))}
                {pk === "bjls" && (
                  <td className="num text-center text-[11px] font-bold text-ink">
                    {th(shown.reduce((s, r) => s + (r.warna ?? 0), 0))}
                  </td>
                )}
              </tr>
            </tbody>
          </table>
          <p className="mt-1.5 text-[11px] text-dim">
            Angka dalam ribu ton/tahun. Klik tahun atau sel untuk memilih tahun;
            klik nama untuk fokus. ᴾ = proyeksi rencana kapasitas (bukan
            realisasi). <span className="text-warn">*</span> = non-anggota
            IZZASI. # = ditandai # di slide sumber (keterangan tidak tercantum).
          </p>
        </div>

        <div
          className={cx(
            "grid gap-5",
            years.length > 3 ? "xl:grid-cols-[1fr_1.6fr]" : "xl:grid-cols-2",
          )}
        >
          {/* Share at selected year */}
          <div>
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted">
              Pangsa kapasitas {year}
              {proj(year) && " (proyeksi)"}
            </div>
            <div className="space-y-1.5">
              {shareRows.map((r) => {
                const v = r.values[year] ?? 0;
                return (
                  <button
                    key={r.company}
                    onClick={() =>
                      setFocus(focus === r.company ? null : r.company)
                    }
                    className={cx(
                      "block w-full text-left",
                      focus && focus !== r.company && "opacity-40",
                    )}
                  >
                    <div className="flex justify-between text-xs">
                      <span
                        className={
                          isSelf(r)
                            ? "font-semibold text-[#FFE600]"
                            : "text-ink"
                        }
                      >
                        {r.company}
                      </span>
                      <span className="num text-muted">
                        {kt(v)} · <b className="text-ink">{pct(v / tY)}</b>
                      </span>
                    </div>
                    <div className="mt-0.5 h-2 rounded-full bg-card">
                      <div
                        className="h-2 rounded-full"
                        style={{
                          width: `${(v / tY) * 100}%`,
                          background: color(r),
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          {years.length > 3 && (
            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
                Evolusi kapasitas terpasang (stacked) — klik batang untuk
                memilih tahun
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={chartData}
                  margin={{ left: 10, right: 10, top: 10 }}
                  onClick={(e) =>
                    e?.activeLabel && setYearSel(String(e.activeLabel))
                  }
                >
                  <CartesianGrid stroke="#1C3766" vertical={false} />
                  <XAxis
                    dataKey="year"
                    tick={{ fill: "#8A93A6", fontSize: 11 }}
                    tickFormatter={(y: string) => (proj(y) ? `${y}ᴾ` : y)}
                  />
                  <YAxis
                    tick={{ fill: "#8A93A6", fontSize: 11 }}
                    tickFormatter={(v: number) => kt(v)}
                    width={60}
                  />
                  <Tooltip
                    {...TT}
                    cursor={{ fill: "rgba(0,163,196,0.08)" }}
                    content={<StackTip />}
                  />
                  {[...shown].reverse().map((r) => (
                    <Bar
                      key={r.company}
                      dataKey={r.company}
                      stackId="a"
                      fill={color(r)}
                      fillOpacity={focus && focus !== r.company ? 0.15 : 1}
                      className="cursor-pointer"
                    >
                      {chartData.map((d) => (
                        <Cell
                          key={d.year}
                          stroke={d.year === year ? "#E7E8EC" : undefined}
                          strokeWidth={d.year === year ? 1 : 0}
                        />
                      ))}
                    </Bar>
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <Insights pk={pk} rows={rows} years={years} year={year} />

      <p className="mt-3 text-[11px] text-dim">
        {cap.source}. {cap.sourceNote} Satuan: {cap.unit}. Kapasitas terpasang ≠
        produksi aktual atau penjualan; jangan dibaca sebagai pangsa pasar.
      </p>
    </Card>
  );
}

function StackTip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const tot = payload.reduce((s, p) => s + (p.value ?? 0), 0);
  return (
    <div className="rounded-sm border border-line bg-bg p-2 text-xs">
      <div className="mb-1 font-semibold text-ink">
        {label}
        {Number(label) >= cap.projectionFrom && " (proyeksi)"} · total {kt(tot)}
      </div>
      {[...payload]
        .reverse()
        .filter((p) => p.value > 0)
        .map((p) => (
          <div key={p.name} className="flex justify-between gap-4">
            <span style={{ color: p.color }}>{p.name}</span>
            <span className="num text-ink">
              {kt(p.value)} · {pct(p.value / tot)}
            </span>
          </div>
        ))}
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "self";
}) {
  return (
    <div
      className={cx(
        "rounded-sm border p-2.5",
        tone === "self"
          ? "border-[#FFE600]/40 bg-[#FFE600]/5"
          : "border-line bg-card/50",
      )}
    >
      <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
        {label}
      </div>
      <div
        className={cx(
          "num mt-0.5 text-xl font-bold",
          tone === "self" ? "text-[#FFE600]" : "text-ink",
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-0.5 text-[11px] text-muted">{sub}</div>}
    </div>
  );
}

/** Computed observations only; no figures beyond the IZZASI table. */
function Insights({
  pk,
  rows,
  years,
  year,
}: {
  pk: ProdKey;
  rows: CapRow[];
  years: string[];
  year: string;
}) {
  const tot = (y: string) => rows.reduce((s, r) => s + (r.values[y] ?? 0), 0);
  const self = rows.find(isSelf);
  const first = years[0];
  const last = years[years.length - 1];
  const items: string[] = [];
  if (self) {
    const s0 = (self.values[first] ?? 0) / tot(first);
    const s1 = (self.values[last] ?? 0) / tot(last);
    items.push(
      `Kapasitas NSBI datar ${kt(self.values[first] ?? 0)} sepanjang ${first}–${last}, sementara total industri ${kt(tot(first))} → ${kt(tot(last))}; pangsa kapasitas NSBI turun dari ${pct(s0)} ke ${pct(s1)}.`,
    );
    const bigger = rows.filter(
      (r) => !isSelf(r) && (r.values[year] ?? 0) > (self.values[year] ?? 0),
    );
    if (bigger.length)
      items.push(
        `Pada ${year}, ${bigger.map((r) => `${r.company} (${kt(r.values[year] ?? 0)})`).join(", ")} memiliki kapasitas lebih besar dari NSBI.`,
      );
    const added = rows
      .filter((r) => !isSelf(r))
      .map((r) => ({ r, d: (r.values[last] ?? 0) - (r.values[first] ?? 0) }))
      .filter((x) => x.d > 0)
      .sort((a, b) => b.d - a.d);
    if (added.length)
      items.push(
        `Penambahan kapasitas terbesar ${first}–${last}: ${added
          .slice(0, 3)
          .map((x) => `${x.r.company} +${kt(x.d)}`)
          .join(", ")}.`,
      );
  } else {
    items.push(
      "NS BlueScope tidak tercantum sebagai produsen BJLS (galvanis); perbandingan ini menunjukkan skala produsen galvanis yang dapat menjadi alternatif substrat bagi roll former.",
    );
    const top = [...rows]
      .sort((a, b) => (b.values[year] ?? 0) - (a.values[year] ?? 0))
      .slice(0, 3);
    items.push(
      `Tiga kapasitas BJLS terbesar ${year}: ${top.map((r) => `${r.company} ${kt(r.values[year] ?? 0)}`).join(", ")}.`,
    );
    const both = rows.filter(
      (r) => r.competitorId && r.competitorId !== "bluescope",
    );
    if (both.length)
      items.push(
        `Kompetitor BJLAS yang juga memiliki lini BJLS: ${both.map((r) => r.company).join(", ")}.`,
      );
  }
  if (pk === "bjlas")
    items.push(
      "Peluang strategis: diferensiasi pada kualitas lapisan (AZ150, garansi, ZACS/COLORBOND) lebih realistis daripada adu volume; kapasitas pesaing yang bertambah meningkatkan risiko tekanan harga di segmen komoditas.",
    );
  if (pk === "bjlasWarna")
    items.push(
      "Segmen berwarna lebih terkonsentrasi; ekspansi Tata Metal Lestari dan Alexindo (2023–2025) menambah pesaing langsung untuk lini pre-painted NSBI.",
    );
  return (
    <div className="mt-4 rounded-sm border border-cyan/30 bg-cyan/5 p-3">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-cyan">
        Implikasi (dihitung dari tabel)
      </div>
      <ul className="list-disc space-y-1 pl-4 text-xs text-ink/90">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
