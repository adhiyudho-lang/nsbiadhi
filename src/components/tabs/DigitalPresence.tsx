"use client";
import type { IconType } from "react-icons";
import { FaCartShopping, FaFacebook, FaGlobe, FaInstagram, FaLinkedin, FaTiktok, FaWhatsapp, FaYoutube } from "react-icons/fa6";
import { Check, CircleDashed, Lock, Minus, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { fmtDate } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { AnyRecord, PresenceStatus, SocialPlatform, SocialSnapshot } from "@/lib/types";
import { BarList } from "../charts";
import { Btn, Card, DataTable, EvidenceBadge, ExportBtns, cx } from "../ui";

export const PRESENCE_SET = ["bluescope", "tatalogam", "kencana", "sunrise", "aplus", "sarana", "alexindo", "javapacific", "newasia"];
const PLATFORMS: SocialPlatform[] = ["Website", "Instagram", "Facebook", "TikTok", "YouTube", "LinkedIn", "WhatsApp", "Aplikasi"];
export const PLAT_ICON: Record<SocialPlatform, { I: IconType; c: string }> = {
  Website: { I: FaGlobe, c: "#00B4D4" },
  Instagram: { I: FaInstagram, c: "#E4405F" },
  Facebook: { I: FaFacebook, c: "#1877F2" },
  TikTok: { I: FaTiktok, c: "#FFFFFF" },
  YouTube: { I: FaYoutube, c: "#FF0000" },
  LinkedIn: { I: FaLinkedin, c: "#0A66C2" },
  WhatsApp: { I: FaWhatsapp, c: "#25D366" },
  Aplikasi: { I: FaCartShopping, c: "#FFE600" },
};
export function PlatformLogo({ p, size = 18 }: { p: SocialPlatform; size?: number }) {
  const { I, c } = PLAT_ICON[p];
  return <I aria-hidden size={size} color={c} />;
}
const PLAT_LABEL: Partial<Record<SocialPlatform, string>> = { Aplikasi: "Aplikasi / fitur beli", WhatsApp: "WhatsApp" };

const nf = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
export function compact(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  if (n >= 1e6) return `${nf.format(n / 1e6)} jt`;
  if (n >= 1e3) return `${nf.format(n / 1e3)} rb`;
  return nf.format(n);
}
const SHORT: Record<string, string> = { sunrise: "Sunrise", tatalogam: "Tatalogam", kencana: "Kencana", aplus: "Aplus", sarana: "Sarana", alexindo: "Alexindo", javapacific: "Java Pacific", newasia: "NAI" };
const pct = (n?: number | null) => (n == null || !Number.isFinite(n) ? "—" : `${nf.format(n)}%`);

const METRIC_KEYS = ["followers", "posts", "totalViews", "totalLikes", "recentMedianViews", "recentSample", "lastPostAge", "engagementRatePct", "downloads", "rating", "reviews", "url"] as const;
const acctKey = (r: SocialSnapshot) => `${r.competitorId}|${r.platform}|${(r.account || "").replace(/^@/, "").toLowerCase()}`;
/**
 * Latest snapshot per competitor+platform+account. Fields missing in the newest snapshot are taken from the most recent
 * older snapshot of the same account; the dates used are listed in `filledFrom` (shown in the record drawer).
 */
export function latest(rows: SocialSnapshot[]): (SocialSnapshot & { filledFrom?: string })[] {
  const groups = new Map<string, SocialSnapshot[]>();
  rows.forEach((r) => groups.set(acctKey(r), [...(groups.get(acctKey(r)) ?? []), r]));
  return [...groups.values()].map((g) => {
    const xs = [...g].sort((a, b) => b.snapshotDate.localeCompare(a.snapshotDate));
    const out: Record<string, unknown> = { ...xs[0] };
    const used = new Set<string>();
    METRIC_KEYS.forEach((k) => {
      if (out[k] == null) {
        const older = xs.find((x) => x[k] != null);
        if (older) { out[k] = older[k]; used.add(`${k} dari ${older.snapshotDate}`); }
      }
    });
    if (used.size) out.filledFrom = [...used].join("; ");
    return out as unknown as SocialSnapshot & { filledFrom?: string };
  });
}

function PresenceIcon({ s }: { s: PresenceStatus | undefined }) {
  const m = {
    "Ada – resmi": { i: <Check className="h-4 w-4" strokeWidth={3.5} />, c: "bg-[#16C45A] text-[#04210F] shadow-[0_0_10px_-2px_rgba(22,196,90,0.8)]", t: "Ada — ditautkan dari situs resmi" },
    "Ada – indikasi": { i: <TriangleAlert className="h-3.5 w-3.5" strokeWidth={2.5} />, c: "bg-[#FFB020]/25 text-[#FFB020] ring-1 ring-[#FFB020]/70", t: "Ada — indikasi (akun cocok, belum ditautkan situs resmi)" },
    "Tidak ditemukan": { i: <Minus className="h-3.5 w-3.5" />, c: "bg-card text-muted", t: "Tidak ditemukan" },
    "Belum dicek": { i: <CircleDashed className="h-3 w-3" />, c: "text-dim/60", t: "Belum dicek" },
  }[s ?? "Belum dicek"];
  return (
    <span title={m.t} className={cx("mx-auto flex h-7 w-7 items-center justify-center rounded-[3px]", m.c)}>
      {m.i}
    </span>
  );
}

export function DigitalPresence() {
  const { data, all, open } = useStore();
  const rows = latest(data.social);
  const comps = PRESENCE_SET.map((id) => all.competitors.find((c) => c.id === id)).filter(Boolean) as typeof all.competitors;
  const nm = (id: string) => (id === "bluescope" ? "NS BlueScope / Steel Solution" : comps.find((c) => c.id === id)?.name.split(" (")[0] ?? id);
  const get = (cid: string, p: SocialPlatform) => rows.filter((r) => r.competitorId === cid && r.platform === p);
  const snap = rows.reduce((m, r) => (r.snapshotDate > m ? r.snapshotDate : m), "");
  const active = (cid: string) => PLATFORMS.filter((p) => get(cid, p).some((r) => r.presence.startsWith("Ada"))).length;

  const cellMetric = (cid: string, p: SocialPlatform) => {
    const xs = get(cid, p);
    if (p === "Aplikasi") return xs.filter((x) => x.downloads).length ? `${xs.filter((x) => x.downloads).length} app` : "";
    const f = xs.find((x) => x.followers != null)?.followers;
    if (f != null) return compact(f);
    return xs.some((x) => x.metricsAccess === "Login wall") ? "lock" : "";
  };

  return (
    <>
      <Card
        eyebrow={`Snapshot ${snap ? fmtDate(snap) : "—"} · ${comps.length} brand`}
        title="Digital Presence Matrix"
        action={<ExportBtns rows={data.social as unknown as Record<string, unknown>[]} name="digital-presence" />}
      >
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[920px] border-separate border-spacing-[2px] text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-wide text-muted">
                <th className="text-left font-semibold">Brand</th>
                {PLATFORMS.map((p) => (
                  <th key={p} className="px-1 py-1.5 font-semibold">
                    <span className="flex flex-col items-center gap-1">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#050E1F] ring-1 ring-line">
                        <PlatformLogo p={p} />
                      </span>
                      <span>{PLAT_LABEL[p] ?? p}</span>
                    </span>
                  </th>
                ))}
                <th className="px-1 font-semibold">Kanal aktif</th>
              </tr>
            </thead>
            <tbody>
              {comps.map((c) => (
                <tr key={c.id} className={c.isSelf ? "bg-cyan/5" : ""}>
                  <th className={cx("whitespace-nowrap pr-3 text-left font-semibold", c.isSelf ? "text-cyan" : "text-ink")}>{nm(c.id)}</th>
                  {PLATFORMS.map((p) => {
                    const xs = get(c.id, p);
                    const best = xs.find((x) => x.presence === "Ada – resmi") ?? xs.find((x) => x.presence === "Ada – indikasi") ?? xs[0];
                    const m = cellMetric(c.id, p);
                    return (
                      <td key={p} className="py-1 text-center">
                        <button disabled={!best} onClick={() => best && open({ kind: "record", title: `${nm(c.id)} · ${p}`, record: best as unknown as AnyRecord, dataset: "social" })} className="w-full">
                          <PresenceIcon s={best?.presence} />
                          <div className="num mt-0.5 h-4 text-[10px] text-muted">{m === "lock" ? <Lock className="mx-auto h-3 w-3 text-dim" aria-label="login wall" /> : m}</div>
                        </button>
                      </td>
                    );
                  })}
                  <td className="num text-center font-bold text-ink">
                    {active(c.id)}/{PLATFORMS.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted">
          <span className="flex items-center gap-1.5"><PresenceIcon s="Ada – resmi" /> Ada (ditautkan situs resmi)</span>
          <span className="flex items-center gap-1.5"><PresenceIcon s="Ada – indikasi" /> Ada — indikasi (belum ditautkan)</span>
          <span className="flex items-center gap-1.5"><PresenceIcon s="Tidak ditemukan" /> Tidak ditemukan</span>
          <span className="flex items-center gap-1.5"><PresenceIcon s="Belum dicek" /> Belum dicek</span>
          <span className="flex items-center gap-1.5"><Lock className="h-3 w-3" /> Metrik terkunci login (isi manual)</span>
        </div>
        <p className="mt-2 text-[11px] text-dim">Angka di bawah ikon = followers/subscribers dari halaman publik pada tanggal snapshot. Fitur beli = aplikasi pemesanan/marketplace resmi.</p>
      </Card>

    </>
  );
}

/** Per-platform metric table + KPI framework (Social Media sub-tab). */
export function SocialMetricsAndKpi() {
  const { data, all } = useStore();
  const rows = latest(data.social);
  const nm = (id: string) => (id === "bluescope" ? "NS BlueScope / Steel Solution" : all.competitors.find((c) => c.id === id)?.name.split(" (")[0] ?? id);
  return (
    <>
      <SocialMetrics rows={rows} nm={nm} />
      <KpiSuggestions rows={rows} />
    </>
  );
}

type Tab = "YouTube" | "TikTok" | "Instagram" | "Facebook" | "Aplikasi";
function SocialMetrics({ rows, nm }: { rows: SocialSnapshot[]; nm: (id: string) => string }) {
  const { open } = useStore();
  const [tab, setTab] = useState<Tab>("YouTube");
  const xs = rows.filter((r) => r.platform === tab && PRESENCE_SET.includes(r.competitorId) && r.presence.startsWith("Ada"));
  const R = (r: Record<string, unknown>) => r as unknown as SocialSnapshot;
  const brand = { key: "competitorId", label: "Brand", render: (r: Record<string, unknown>) => <span className={cx("font-semibold", r.competitorId === "bluescope" ? "text-cyan" : "text-ink")}>{nm(String(r.competitorId))}</span> };
  const acct = { key: "account", label: "Akun", render: (r: Record<string, unknown>) => (R(r).url ? <a href={R(r).url} target="_blank" rel="noreferrer" className="text-cyan hover:underline" onClick={(e) => e.stopPropagation()}>{R(r).account}</a> : R(r).account) };
  const ev = { key: "evidenceStatus", label: "Bukti", render: (r: Record<string, unknown>) => <EvidenceBadge s={String(r.evidenceStatus)} /> };
  const n = (k: keyof SocialSnapshot, label: string) => ({ key: k as string, label, render: (r: Record<string, unknown>) => <span className="num">{compact(R(r)[k] as number)}</span> });
  const cols: Record<Tab, { key: string; label: string; render?: (r: Record<string, unknown>) => React.ReactNode }[]> = {
    YouTube: [brand, acct, n("followers", "Subscribers"), n("posts", "Video"), n("totalViews", "Total views"), n("recentMedianViews", "Median views 10 video terbaru"),
      { key: "vr", label: "View rate*", render: (r) => <span className="num">{pct(R(r).recentMedianViews != null && R(r).followers ? (R(r).recentMedianViews! / R(r).followers!) * 100 : null)}</span> },
      { key: "lastPostAge", label: "Upload terakhir" }, ev],
    TikTok: [brand, acct, n("followers", "Followers"), n("posts", "Video"), n("totalLikes", "Total likes"),
      { key: "lpv", label: "Likes / video", render: (r) => <span className="num">{compact(R(r).totalLikes != null && R(r).posts ? R(r).totalLikes! / R(r).posts! : null)}</span> },
      { key: "lpf", label: "Likes / follower", render: (r) => <span className="num">{R(r).totalLikes != null && R(r).followers ? nf.format(R(r).totalLikes! / R(r).followers!) : "—"}</span> }, ev],
    Instagram: [brand, acct, n("followers", "Followers"), n("posts", "Post"), { key: "engagementRatePct", label: "Engagement rate", render: (r) => <span className="num">{pct(R(r).engagementRatePct)}</span> }, { key: "metricsAccess", label: "Akses metrik" }, ev],
    Facebook: [brand, acct, n("followers", "Followers"), n("posts", "Post"), { key: "engagementRatePct", label: "Engagement rate", render: (r) => <span className="num">{pct(R(r).engagementRatePct)}</span> }, { key: "metricsAccess", label: "Akses metrik" }, ev],
    Aplikasi: [brand, acct, { key: "downloads", label: "Unduhan (Google Play)" }, { key: "rating", label: "Rating", render: (r) => <span className="num">{R(r).rating ?? "—"}</span> }, n("reviews", "Ulasan"), { key: "notes", label: "Catatan" }, ev],
  };
  const bars = xs.filter((r) => r.followers != null).map((r) => ({ label: nm(r.competitorId), key: r.id, value: r.followers! })).sort((a, b) => b.value - a.value);
  const locked = xs.length > 0 && xs.every((r) => r.followers == null && tab !== "Aplikasi");

  return (
    <Card eyebrow="Metrik digital marketing" title="Social Media Performance Comparison">
      <div className="no-print mb-3 flex flex-wrap gap-2">
        {(["YouTube", "TikTok", "Instagram", "Facebook", "Aplikasi"] as Tab[]).map((t) => (
          <Btn key={t} active={tab === t} onClick={() => setTab(t)}>
            {t === "Aplikasi" ? "Aplikasi / fitur beli" : t}
          </Btn>
        ))}
      </div>
      {locked && (
        <div className="mb-3 flex items-start gap-2 rounded-sm border border-warn/30 bg-warn/5 px-3 py-2 text-xs text-warn">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {tab} menampilkan followers/engagement hanya setelah login, sehingga tidak diambil otomatis. Isi lewat tab Kelola Data → dataset &quot;Digital Presence &amp; Social Metrics&quot; (ekspor Meta Business Suite untuk akun sendiri; tool social listening untuk kompetitor), satu baris per akun per tanggal snapshot.
        </div>
      )}
      <div className={cx("grid gap-5", bars.length > 1 && "xl:grid-cols-[1.6fr_1fr]")}>
        <DataTable
          rows={xs as unknown as Record<string, unknown>[]}
          dense
          onRow={(r) => open({ kind: "record", title: `${nm(String(r.competitorId))} · ${tab}`, record: r as AnyRecord, dataset: "social" })}
          cols={cols[tab]}
        />
        {bars.length > 1 && (
          <div>
            <div className="eyebrow mb-2">{tab === "YouTube" ? "Subscribers" : "Followers"}</div>
            <BarList items={bars} unit="" />
          </div>
        )}
      </div>
      <p className="mt-3 text-[11px] text-dim">
        *View rate = median views 10 video terbaru (tab Videos, tanpa Shorts) ÷ subscribers × 100. Likes/video TikTok = total likes ÷ jumlah video (lifetime). Engagement rate per post = (likes + komentar + share + save) ÷ followers × 100, rata-rata 30 hari; hanya ditampilkan bila data per post tersedia. Angka bulat (mis. 23,1 rb) mengikuti pembulatan platform.
      </p>
    </Card>
  );
}

function KpiSuggestions({ rows }: { rows: SocialSnapshot[] }) {
  const v = (cid: string, p: SocialPlatform) => rows.find((r) => r.competitorId === cid && r.platform === p);
  const comps = PRESENCE_SET.filter((c) => c !== "bluescope");
  const yr = (cid: string) => { const r = v(cid, "YouTube"); return r?.recentMedianViews != null && r.followers && r.followers >= 100 && (r.recentSample ?? 0) >= 5 ? (r.recentMedianViews / r.followers) * 100 : null; };
  const lpv = (cid: string) => { const r = v(cid, "TikTok"); return r?.totalLikes != null && r.posts ? r.totalLikes / r.posts : null; };
  const soa = (p: SocialPlatform) => { const t = PRESENCE_SET.reduce((a, c) => a + (v(c, p)?.followers ?? 0), 0); const b = v("bluescope", p)?.followers; return t && b != null ? (b / t) * 100 : null; };
  const best = (f: (c: string) => number | null | undefined, fmt: (n: number) => string) => {
    const xs = comps.map((c) => ({ c, n: f(c) })).filter((x) => x.n != null) as { c: string; n: number }[];
    if (!xs.length) return "—"; const m = xs.reduce((a, b) => (b.n > a.n ? b : a)); return `${fmt(m.n)} (${SHORT[m.c] ?? m.c})`;
  };
  const apps = (cid: string) => rows.filter((r) => r.competitorId === cid && r.platform === "Aplikasi" && r.downloads).length;
  const K: { g: string; kpi: string; def: string; freq: string; base: string; bench: string; target: string }[] = [
    { g: "Awareness", kpi: "Followers / subscribers per platform", def: "Jumlah followers akun resmi pada tanggal snapshot", freq: "Mingguan", base: `TikTok ${compact(v("bluescope", "TikTok")?.followers)} · YouTube ${compact(v("bluescope", "YouTube")?.followers)}`, bench: `TikTok ${best((c) => v(c, "TikTok")?.followers, compact)} · YouTube ${best((c) => v(c, "YouTube")?.followers, compact)}`, target: "Tetapkan per kuartal setelah 4 snapshot; ukur gap ke pemimpin kategori" },
    { g: "Awareness", kpi: "Follower growth % (MoM)", def: "(Followers bulan ini − bulan lalu) ÷ bulan lalu × 100", freq: "Bulanan", base: "Butuh ≥2 snapshot", bench: "Butuh ≥2 snapshot", target: "≥ pertumbuhan median kompetitor utama" },
    { g: "Awareness", kpi: "Share of Audience (SoA)", def: "Followers BlueScope ÷ total followers 8 brand × 100, per platform", freq: "Bulanan", base: `TikTok ${pct(soa("TikTok"))} · YouTube ${pct(soa("YouTube"))}`, bench: "—", target: "Naik setiap kuartal; fokus TikTok (gap terbesar)" },
    { g: "Engagement", kpi: "Engagement rate per post (IG / FB / TikTok)", def: "(Likes + komentar + share + save) ÷ followers × 100, rata-rata 30 hari", freq: "Mingguan", base: "Input manual (Meta Business Suite / TikTok Studio)", bench: "Input manual (social listening)", target: "≥ median kompetitor pada platform yang sama" },
    { g: "Engagement", kpi: "YouTube view rate", def: "Median views 10 video terbaru ÷ subscribers × 100", freq: "Bulanan", base: pct(yr("bluescope")), bench: best(yr, pct), target: "≥ benchmark kompetitor (kualitas konten, bukan volume)" },
    { g: "Engagement", kpi: "TikTok likes per video", def: "Total likes ÷ jumlah video (lifetime; ganti ke 30 hari bila data per video tersedia)", freq: "Bulanan", base: compact(lpv("bluescope")), bench: best(lpv, compact), target: "Tutup gap ke benchmark secara bertahap" },
    { g: "Engagement", kpi: "Posting cadence", def: "Jumlah posting per minggu per platform", freq: "Mingguan", base: "Input manual", bench: "Input manual", target: "Konsisten (mis. ≥3/minggu TikTok & IG), tetapkan dari kapasitas tim" },
    { g: "Konversi", kpi: "Social → website sessions", def: "Sesi GA4 dari UTM social ÷ total sesi", freq: "Mingguan", base: "Data internal GA4", bench: "Tidak tersedia untuk kompetitor", target: "Tetapkan dari baseline 1 bulan" },
    { g: "Konversi", kpi: "WhatsApp / quotation leads", def: "Klik click-to-chat + form quotation tercatat dari kanal digital", freq: "Mingguan", base: "Data internal (CRM / WA Business)", bench: "Tidak tersedia untuk kompetitor", target: "Tetapkan dari baseline; ukur cost per lead untuk iklan berbayar" },
    { g: "Commerce", kpi: "Fitur beli & aplikasi", def: "Kanal pemesanan resmi (app / marketplace / e-catalog) + unduhan & rating app", freq: "Kuartalan", base: `${apps("bluescope")} aplikasi`, bench: `Tatalogam ${apps("tatalogam")} aplikasi (MetalMen 10 rb+, Roof Calculator 50 rb+)`, target: "Keputusan strategis (SteelHub), bukan target bulanan" },
  ];
  return (
    <Card eyebrow="Saran KPI" title="Digital Marketing KPI Framework">
      <DataTable
        rows={K as unknown as Record<string, unknown>[]}
        dense
        cols={[
          { key: "g", label: "Tahap" },
          { key: "kpi", label: "KPI", render: (r) => <span className="font-semibold text-ink">{String(r.kpi)}</span> },
          { key: "def", label: "Definisi / rumus" },
          { key: "freq", label: "Frekuensi" },
          { key: "base", label: "Baseline BlueScope", render: (r) => <span className="num text-cyan">{String(r.base)}</span> },
          { key: "bench", label: "Benchmark kompetitor terbaik" },
          { key: "target", label: "Saran target" },
        ]}
      />
      <p className="mt-3 text-[11px] text-dim">Baseline & benchmark dihitung otomatis dari snapshot terbaru. Target tidak diisi angka absolut sebelum ada data tren; channel dengan &lt;100 subscriber atau &lt;5 video terbaru dikecualikan dari benchmark view rate.</p>
    </Card>
  );
}
