"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import drive from "../../../data/digital_drive.json";
import visuals from "../../../data/content_visuals.json";
import { FaGlobe, FaYoutube } from "react-icons/fa6";
import { ImageOff } from "lucide-react";
import { fmtDate } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { AnyRecord, SocialPlatform, SocialSnapshot } from "@/lib/types";
import { Btn, Card, DataTable, cx } from "../ui";
import { PRESENCE_SET, compact, latest } from "./DigitalPresence";

const TT = { contentStyle: { background: "#050E1F", border: "1px solid #1C3766", fontSize: 12 }, labelStyle: { color: "#E7E8EC" } };
type Row = SocialSnapshot & { filledFrom?: string };
type DriveSample = (typeof drive)["videoSample"][number];
type DriveContent = (typeof drive)["content"][number];

export function useBrandName() {
  const { all } = useStore();
  return (id: string) => (id === "bluescope" ? "NS BlueScope / Steel Solution" : all.competitors.find((c) => c.id === id)?.name.split(" (")[0] ?? id);
}

/** Main account per competitor+platform: excludes add-on brand accounts and personal profiles; highest followers wins. */
function mainAccount(rows: Row[], cid: string, p: SocialPlatform) {
  const xs = rows.filter((r) => r.competitorId === cid && r.platform === p && r.presence.startsWith("Ada") && !/tambahan|individu/i.test(r.notes ?? ""));
  return xs.sort((a, b) => (b.followers ?? -1) - (a.followers ?? -1))[0];
}

interface Metric {
  key: string;
  label: string;
  short: string;
  get: (rows: Row[], cid: string) => { v: number | null; rec?: AnyRecord };
  pct?: boolean;
}
const sampleOf = (cid: string, p: string): DriveSample | undefined => drive.videoSample.find((s) => s.competitorId === cid && s.platform === p);
const acc = (p: SocialPlatform, k: keyof Row) => (rows: Row[], cid: string) => {
  const r = mainAccount(rows, cid, p);
  return { v: r && typeof r[k] === "number" ? (r[k] as number) : null, rec: r as unknown as AnyRecord };
};
const METRICS: Metric[] = [
  { key: "fb", label: "Facebook followers", short: "FB followers", get: acc("Facebook", "followers") },
  { key: "ig", label: "Instagram followers", short: "IG followers", get: acc("Instagram", "followers") },
  { key: "tt", label: "TikTok followers", short: "TikTok followers", get: acc("TikTok", "followers") },
  { key: "ttl", label: "TikTok total likes", short: "TikTok likes", get: acc("TikTok", "totalLikes") },
  { key: "yts", label: "YouTube subscribers", short: "YT subs", get: acc("YouTube", "followers") },
  { key: "ytv", label: "YouTube total views", short: "YT views", get: acc("YouTube", "totalViews") },
  { key: "ytn", label: "YouTube jumlah video", short: "YT video", get: acc("YouTube", "posts") },
  { key: "ytm", label: `Median views YouTube (sampel ${drive.period.split(" WIB")[0]})`, short: "Median views YT (periode)", get: (_r, cid) => ({ v: sampleOf(cid, "YouTube")?.medianViews ?? null }) },
  { key: "ttm", label: `Median views TikTok (sampel ${drive.period.split(" WIB")[0]})`, short: "Median views TikTok (periode)", get: (_r, cid) => ({ v: sampleOf(cid, "TikTok")?.medianViews ?? null }) },
  { key: "er", label: "ER views YouTube (interaksi ÷ views, sampel periode)", short: "ER views YT", pct: true, get: (_r, cid) => ({ v: sampleOf(cid, "YouTube")?.erViews ?? null }) },
];
const fmtV = (m: Metric, v: number | null) => (v == null ? "n.a." : m.pct ? `${(v * 100).toFixed(1).replace(".", ",")}%` : compact(v));

/** Log-scaled intensity per column so one dominant account does not flatten the rest. */
function heat(v: number | null, max: number) {
  if (v == null) return "transparent";
  const t = max > 0 ? Math.log10(1 + v) / Math.log10(1 + max) : 0;
  const a = 0.15 + 0.75 * t;
  return `rgba(0, 163, 196, ${a.toFixed(2)})`;
}

export function SocialSection({ children }: { children?: React.ReactNode }) {
  const { data } = useStore();
  const rows = useMemo(() => latest(data.social) as Row[], [data.social]);
  return (
    <>
      <CompetitorHeatmap rows={rows} />
      <InteractiveComparison rows={rows} />
      <ContentPerformance />
      {children}
    </>
  );
}

function CompetitorHeatmap({ rows }: { rows: Row[] }) {
  const { open } = useStore();
  const nm = useBrandName();
  const comps = PRESENCE_SET;
  const grid = comps.map((c) => METRICS.map((m) => m.get(rows, c)));
  const max = METRICS.map((_, j) => Math.max(0, ...grid.map((g) => g[j].v ?? 0)));
  const leader = METRICS.map((_, j) => grid.reduce((best, g, i) => ((g[j].v ?? -1) > (grid[best][j].v ?? -1) ? i : best), 0));
  const snap = rows.reduce((d, r) => (r.snapshotDate && r.snapshotDate > d ? r.snapshotDate : d), drive.auditDate);
  return (
    <Card eyebrow={`Snapshot akun terbaru ${fmtDate(snap)} (nilai kosong diisi dari snapshot sebelumnya) · sampel konten ${drive.period.split(".")[0]}`} title="Competitor Social Media Heatmap">
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full min-w-[980px] border-separate border-spacing-[2px] text-xs">
          <thead>
            <tr>
              <th />
              {METRICS.map((m) => (
                <th key={m.key} title={m.label} className="px-1 pb-1 text-[10px] font-semibold uppercase leading-tight text-muted">
                  {m.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comps.map((c, i) => (
              <tr key={c}>
                <th className={cx("whitespace-nowrap pr-3 text-left font-semibold", c === "bluescope" ? "text-cyan" : "text-ink")}>{nm(c)}</th>
                {METRICS.map((m, j) => {
                  const cell = grid[i][j];
                  return (
                    <td key={m.key} className="p-0">
                      <button
                        disabled={!cell.rec}
                        onClick={() => cell.rec && open({ kind: "record", title: `${nm(c)} · ${m.label}`, record: cell.rec, dataset: "social" })}
                        title={`${nm(c)} · ${m.label}: ${fmtV(m, cell.v)}`}
                        className={cx("num h-9 w-full rounded-[3px] text-center", cell.v == null ? "bg-card/40 text-dim" : "font-bold text-white", leader[j] === i && cell.v != null && "ring-1 ring-yellow-300/70")}
                        style={{ background: cell.v == null ? undefined : heat(cell.v, max[j]) }}
                      >
                        {fmtV(m, cell.v)}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-dim">
        Warna = intensitas relatif per kolom (skala log); bingkai kuning = tertinggi di kolom. n.a. = belum ada data terverifikasi (mis. Instagram login wall), bukan nol. Jangan menjumlahkan pengikut antarplatform. Sumber: {drive.source} + snapshot halaman publik.
      </p>
    </Card>
  );
}

function InteractiveComparison({ rows }: { rows: Row[] }) {
  const { open } = useStore();
  const nm = useBrandName();
  const [mk, setMk] = useState("tt");
  const [log, setLog] = useState(false);
  const [onlyData, setOnlyData] = useState(true);
  const m = METRICS.find((x) => x.key === mk)!;
  const series = PRESENCE_SET.map((c) => ({ c, name: nm(c), ...m.get(rows, c) }))
    .filter((x) => !onlyData || x.v != null)
    .map((x) => ({ ...x, plot: x.v == null ? 0 : m.pct ? x.v * 100 : log ? Math.max(x.v, 1) : x.v }))
    .sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
  const bs = series.find((x) => x.c === "bluescope");
  const top = series[0];
  return (
    <Card eyebrow="Grafik interaktif" title="Social Media Comparison">
      <div className="no-print mb-3 flex flex-wrap items-center gap-2">
        {METRICS.map((x) => (
          <Btn key={x.key} active={mk === x.key} onClick={() => setMk(x.key)}>
            {x.short}
          </Btn>
        ))}
      </div>
      <div className="no-print mb-2 flex flex-wrap gap-4 text-xs text-muted">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={log} disabled={!!m.pct} onChange={(e) => setLog(e.target.checked)} /> Skala log (untuk selisih besar)
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={onlyData} onChange={(e) => setOnlyData(e.target.checked)} /> Sembunyikan n.a.
        </label>
      </div>
      {series.length ? (
        <ResponsiveContainer width="100%" height={Math.max(180, series.length * 38 + 40)}>
          <BarChart data={series} layout="vertical" margin={{ left: 10, right: 60 }}>
            <CartesianGrid stroke="#1C3766" horizontal={false} />
            <XAxis type="number" scale={log && !m.pct ? "log" : "auto"} domain={log && !m.pct ? [1, "auto"] : [0, "auto"]} allowDataOverflow tick={{ fill: "#8A93A6", fontSize: 11 }} tickFormatter={(v: number) => (m.pct ? `${v}%` : compact(v))} />
            <YAxis type="category" dataKey="name" width={200} tick={{ fill: "#E7E8EC", fontSize: 12 }} interval={0} />
            <Tooltip {...TT} formatter={(_v: number, _n, p) => [fmtV(m, (p.payload as { v: number | null }).v), m.label]} />
            <Bar dataKey="plot" radius={[0, 3, 3, 0]} label={{ position: "right", fill: "#E7E8EC", fontSize: 11, formatter: (v: number) => (m.pct ? `${v.toFixed(1)}%` : compact(v)) }} onClick={(d: { rec?: AnyRecord; name: string }) => d.rec && open({ kind: "record", title: `${d.name} · ${m.label}`, record: d.rec, dataset: "social" })} className="cursor-pointer">
              {series.map((x) => (
                <Cell key={x.c} fill={x.c === "bluescope" ? "#FFE600" : "#00A3C4"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="rounded-md border border-dashed border-line p-6 text-center text-sm text-muted">Insufficient Verified Data untuk metrik ini.</div>
      )}
      <p className="mt-2 text-xs text-ink/90">
        {bs?.v != null && top && top.c !== "bluescope" && top.v ? (
          <>
            <b className="text-cyan">BlueScope</b> {fmtV(m, bs.v)} vs pemimpin <b>{top.name}</b> {fmtV(m, top.v)}
            {!m.pct && bs.v > 0 && <> — selisih {Math.round(top.v / bs.v).toLocaleString("id-ID")}×</>}.
          </>
        ) : bs?.v == null ? (
          <span className="text-muted">Data BlueScope untuk metrik ini belum tersedia.</span>
        ) : (
          <>
            <b className="text-cyan">BlueScope</b> memimpin metrik ini ({fmtV(m, bs.v)}).
          </>
        )}{" "}
        <span className="text-dim">Kuning = BlueScope. Klik batang untuk detail & sumber.</span>
      </p>
    </Card>
  );
}

function ContentPerformance() {
  const nm = useBrandName();
  const [plat, setPlat] = useState<"Semua" | "YouTube" | "TikTok">("Semua");
  const posts = (drive.content as DriveContent[]).filter((p) => p.views != null && p.date && (plat === "Semua" || p.platform === plat));
  const toTs = (d: string) => Date.parse(`${d}T00:00:00Z`);
  const groups = [...new Set(posts.map((p) => `${p.competitorId}|${p.platform}`))];
  const days = [...new Set(posts.map((p) => toTs(p.date!)))].sort((a, b) => a - b);
  const DAY = 86400000;
  const xTicks = days.length ? Array.from({ length: Math.round((days[days.length - 1] - days[0]) / DAY) + 1 }, (_, i) => days[0] + i * DAY) : [];
  const yMax = Math.max(100, ...posts.map((p) => p.views ?? 0)) * 2;
  const COLORS = ["#00A3C4", "#E76624", "#338CED", "#1AA88F", "#C463D6"];
  return (
    <Card eyebrow={`Konten terbit ${drive.period.split(" WIB")[0]}`} title="Content Performance (views per unggahan)">
      <div className="no-print mb-3 flex gap-2">
        {(["Semua", "YouTube", "TikTok"] as const).map((p) => (
          <Btn key={p} active={plat === p} onClick={() => setPlat(p)}>
            {p}
          </Btn>
        ))}
      </div>
      {posts.length ? (
        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart margin={{ left: 10, right: 20, top: 10 }}>
            <CartesianGrid stroke="#1C3766" />
            <XAxis type="number" dataKey="x" domain={[(days[0] ?? 0) - DAY / 2, (days[days.length - 1] ?? 0) + DAY / 2]} ticks={xTicks} tickFormatter={(v: number) => new Date(v).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" })} tick={{ fill: "#8A93A6", fontSize: 11 }} name="Tanggal" />
            <YAxis type="number" dataKey="y" scale="log" domain={[10, yMax]} ticks={[10, 100, 1000, 10000, 100000].filter((t) => t <= yMax)} allowDataOverflow tickFormatter={(v: number) => compact(v)} tick={{ fill: "#8A93A6", fontSize: 11 }} name="Views" />
            <ZAxis type="number" dataKey="z" range={[60, 400]} name="Interaksi" />
            <Tooltip
              {...TT}
              cursor={{ strokeDasharray: "3 3" }}
              content={({ payload }) => {
                const p = payload?.[0]?.payload as (DriveContent & { y: number }) | undefined;
                if (!p) return null;
                return (
                  <div className="max-w-[280px] rounded-sm border border-line bg-bg p-2 text-xs">
                    <div className="font-semibold text-ink">{p.topic}</div>
                    <div className="text-muted">
                      {nm(p.competitorId ?? "")} · {p.platform} · {p.format} · {fmtDate(p.date ?? "")}
                    </div>
                    <div className="num mt-1 text-ink">
                      {compact(p.views)} views{p.interactions != null && ` · ${p.interactions} interaksi · ER ${((p.erViews ?? 0) * 100).toFixed(1)}%`}
                    </div>
                    {p.dateEvidence === "Estimasi ID" && <div className="mt-1 text-warn">Tanggal indikatif (estimasi dari ID video)</div>}
                  </div>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {groups.map((g, i) => {
              const [c, p] = g.split("|");
              return <Scatter key={g} name={`${nm(c)} · ${p}`} fill={c === "bluescope" ? "#FFE600" : COLORS[i % COLORS.length]} data={posts.filter((x) => `${x.competitorId}|${x.platform}` === g).map((x) => ({ ...x, x: toTs(x.date!), y: Math.max(x.views ?? 0, 10), z: x.interactions ?? 1 }))} />;
            })}
          </ScatterChart>
        </ResponsiveContainer>
      ) : (
        <div className="rounded-md border border-dashed border-line p-6 text-center text-sm text-muted">Belum ada konten dengan tanggal & views.</div>
      )}
      <div className="mt-3 grid gap-2 md:grid-cols-3">
        {drive.insights.map((x) => (
          <div key={x.label} className="rounded-sm border border-line bg-card/50 p-2.5 text-xs">
            <div className="num text-lg font-bold text-cyan">{(x.share * 100).toFixed(0)}%</div>
            <div className="font-semibold text-ink">{x.label}</div>
            <div className="mt-0.5 text-muted">{x.text}</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-dim">
        {drive.lessonTitle} · Skala log pada sumbu views; ukuran titik = interaksi (suka + komentar). {drive.conclusion}
      </p>
      <SampleTable />
    </Card>
  );
}

function SampleTable() {
  const nm = useBrandName();
  return (
    <div className="mt-3">
      <DataTable
        rows={drive.videoSample as unknown as Record<string, unknown>[]}
        dense
        cols={[
          { key: "competitorId", label: "Perusahaan", render: (r) => <span className={cx("font-semibold", r.competitorId === "bluescope" ? "text-cyan" : "text-ink")}>{nm(String(r.competitorId))}</span> },
          { key: "platform", label: "Platform" },
          { key: "videos", label: "Video sampel", render: (r) => <span className="num">{String(r.videos ?? "n.a.")}</span> },
          { key: "views", label: "Views", render: (r) => <span className="num">{compact(r.views as number)}</span> },
          { key: "medianViews", label: "Median views", render: (r) => <span className="num">{compact(r.medianViews as number)}</span> },
          { key: "interactions", label: "Interaksi", render: (r) => <span className="num">{r.interactions == null ? "n.a." : String(r.interactions)}</span> },
          { key: "erViews", label: "ER views", render: (r) => <span className="num">{r.erViews == null ? "n.a." : `${((r.erViews as number) * 100).toFixed(1)}%`}</span> },
          { key: "note", label: "Format & batas data" },
        ]}
      />
    </div>
  );
}

type Visual = { kind: string; title: string; url: string; image: string; note: string };
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function VisualThumb({ v }: { v: Visual }) {
  const [bad, setBad] = useState(false);
  const src = v.image.startsWith("http") ? v.image : `${BASE}/${v.image}`;
  const yt = v.kind.startsWith("youtube");
  return (
    <a href={v.url} target="_blank" rel="noreferrer" title={`${v.title} · ${v.note}`} className="group block min-w-0">
      <div className="relative overflow-hidden rounded-sm border border-line bg-bg">
        {bad ? (
          <div className="flex aspect-video items-center justify-center text-dim"><ImageOff className="h-4 w-4" /></div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={v.title} loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} className={cx("aspect-video w-full transition-transform duration-300 group-hover:scale-105", yt ? "object-cover" : "object-cover object-top")} />
        )}
        <span className="absolute left-1 top-1 flex items-center gap-1 rounded-sm bg-black/70 px-1 py-0.5 text-[9px] font-semibold text-white">
          {yt ? <FaYoutube className="h-2.5 w-2.5 text-[#FF0000]" /> : <FaGlobe className="h-2.5 w-2.5 text-cyan" />}
          {v.kind === "youtube-short" ? "Shorts" : yt ? "YouTube" : "Situs"}
        </span>
      </div>
      <div className="mt-1 line-clamp-2 text-[10px] leading-snug text-ink/80 group-hover:text-cyan">{v.title}</div>
      <div className="text-[9px] text-dim">{v.note}</div>
    </a>
  );
}

function VisualStrip({ id }: { id: string }) {
  const items = (visuals.items as Record<string, Visual[]>)[id];
  if (!items?.length) return null;
  return (
    <div className={cx("mt-2 grid gap-2", items.length >= 3 ? "grid-cols-3" : "grid-cols-2")}>
      {items.slice(0, 3).map((v) => <VisualThumb key={v.url + v.image} v={v} />)}
    </div>
  );
}

export function ContentStrategySection() {
  const nm = useBrandName();
  const [co, setCo] = useState("");
  const posts = drive.content.filter((p) => !co || p.competitorId === co);
  return (
    <>
      <Card eyebrow={`Sumber: ${drive.source}`} title="Content Strategy & Key Messages">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {drive.strategy.map((s) => (
            <div key={s.company} className={cx("rounded-md border p-3", s.competitorId === "bluescope" ? "border-cyan/50 bg-cyan/5" : "border-line bg-card/50")}>
              <div className="flex items-center justify-between gap-2">
                <span className={cx("text-sm font-semibold", s.competitorId === "bluescope" ? "text-cyan" : "text-ink")}>{nm(s.competitorId ?? "")}</span>
                <span className="text-[10px] uppercase tracking-wide text-dim">{s.basis}</span>
              </div>
              <VisualStrip id={s.competitorId ?? ""} />
              <dl className="mt-2 space-y-1.5 text-xs">
                <div><dt className="text-[10px] uppercase tracking-wide text-muted">Konten diamati</dt><dd className="text-ink/90">{s.observed}</dd></div>
                <div><dt className="text-[10px] uppercase tracking-wide text-muted">Audiens potensial</dt><dd className="text-ink/90">{s.audience}</dd></div>
                <div><dt className="text-[10px] uppercase tracking-wide text-muted">Pesan utama</dt><dd className="text-ink/90">{s.message}</dd></div>
                <div><dt className="text-[10px] uppercase tracking-wide text-cyan">Respons untuk NSBI</dt><dd className="text-cyan/90">{s.response}</dd></div>
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-dim">Audiens dan tujuan pemasaran adalah interpretasi atas materi publik (bukan data internal pesaing). Gambar: thumbnail video YouTube (ditautkan dari YouTube) dan screenshot situs resmi per {fmtDate(visuals.asOf)}; klik untuk membuka sumber. Instagram/Facebook tidak ditampilkan karena terhalang login.</p>
      </Card>

      <Card eyebrow={drive.period.split(".")[0]} title="Content Log (konten teridentifikasi)">
        <div className="no-print mb-3 flex flex-wrap gap-2">
          <Btn active={!co} onClick={() => setCo("")}>Semua</Btn>
          {[...new Set(drive.content.map((p) => p.competitorId))].map((c) => (
            <Btn key={c} active={co === c} onClick={() => setCo(c ?? "")}>
              {nm(c ?? "")}
            </Btn>
          ))}
        </div>
        <DataTable
          rows={posts as unknown as Record<string, unknown>[]}
          dense
          cols={[
            { key: "date", label: "Tanggal", render: (r) => <span className="num">{fmtDate(String(r.date))}{r.dateEvidence === "Estimasi ID" && <span className="text-warn"> *</span>}</span> },
            { key: "competitorId", label: "Perusahaan", render: (r) => nm(String(r.competitorId)) },
            { key: "format", label: "Format" },
            { key: "topic", label: "Topik", render: (r) => <span className="font-semibold text-ink">{String(r.topic)}</span> },
            { key: "views", label: "Views", render: (r) => <span className="num">{compact(r.views as number)}</span> },
            { key: "interactions", label: "Interaksi", render: (r) => <span className="num">{r.interactions == null ? "n.a." : String(r.interactions)}</span> },
            { key: "erViews", label: "ER views", render: (r) => <span className="num">{r.erViews == null ? "n.a." : `${((r.erViews as number) * 100).toFixed(1)}%`}</span> },
            { key: "message", label: "Pesan & ajakan" },
          ]}
        />
        <p className="mt-2 text-[11px] text-dim">* Tanggal TikTok indikatif (estimasi dari ID video). Views & interaksi kumulatif per {fmtDate(drive.auditDate)}; jangan membandingkan langsung tutorial dengan Shorts.</p>
      </Card>

      <Card eyebrow="Metode" title="Definisi KPI & batas pembacaan">
        <DataTable rows={drive.method as unknown as Record<string, unknown>[]} dense cols={[{ key: "measure", label: "Ukuran", render: (r) => <span className="font-semibold text-ink">{String(r.measure)}</span> }, { key: "how", label: "Cara membaca" }, { key: "limit", label: "Batas keputusan" }]} />
      </Card>
    </>
  );
}
