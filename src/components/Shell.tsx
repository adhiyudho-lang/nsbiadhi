"use client";
import {
  BarChart3,
  Boxes,
  CalendarClock,
  Filter,
  Gauge as GaugeIcon,
  Globe2,
  Lightbulb,
  Megaphone,
  MonitorSmartphone,
  Printer,
  Search,
  Settings2,
  Tag as TagIcon,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CONFIDENCE, EVIDENCE, IMPACTS, INTEL_CATEGORIES, PRIORITIES, PRODUCT_CATEGORIES, REGIONS, SOURCE_TYPES, TITLE } from "@/lib/constants";
import { DATASET_KEYS, DATASET_LABEL } from "@/lib/data";
import { EMPTY_FILTERS, activeFilterCount, fmtDate, type Filters } from "@/lib/logic";
import { getLang, setLang, translate, useLang } from "@/lib/i18n";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord } from "@/lib/types";
import { Btn, EvidenceBadge, cx } from "./ui";

export const TABS = [
  { id: "overview", label: "Executive Overview", short: "Overview", icon: GaugeIcon },
  { id: "strategy", label: "Strategic Insights", short: "Strategi", icon: Lightbulb },
  { id: "digital", label: "Digital Marketing & E-Commerce", short: "Digital", icon: MonitorSmartphone },
  { id: "product", label: "Product & Innovation", short: "Produk", icon: Boxes },
  { id: "channel", label: "Channel & Distribution", short: "Channel", icon: Truck },
  { id: "pricing", label: "Pricing Intelligence", short: "Harga", icon: TagIcon },
  { id: "promo", label: "Promotion & Commercial", short: "Promosi", icon: Megaphone },
  { id: "profiles", label: "Competitor Profiles", short: "Profil", icon: Users },
  { id: "reports", label: "Weekly Reports & Trends", short: "Laporan", icon: CalendarClock },
  { id: "data", label: "Kelola Data & Governance", short: "Data", icon: Settings2 },
] as const;
export type TabId = (typeof TABS)[number]["id"];

function Logo() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-bsblue shadow-inner" aria-hidden>
      <svg viewBox="0 0 40 40" className="h-7 w-7">
        <path d="M4 28 C 14 10, 24 34, 36 12" stroke="#00B4D4" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M4 20 C 14 4, 24 26, 36 6" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".85" />
      </svg>
    </div>
  );
}

function Clock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    f();
    const i = setInterval(f, 1000);
    return () => clearInterval(i);
  }, []);
  return <span className="num">{t || "--.--.--"} WIB</span>;
}

export function Sidebar({ tab, setTab }: { tab: TabId; setTab: (t: TabId) => void }) {
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex overflow-x-auto border-t border-line bg-bg/95 backdrop-blur md:inset-y-0 md:left-0 md:right-auto md:w-[92px] md:flex-col md:overflow-y-auto md:border-r md:border-t-0 md:pt-24">
      {TABS.map((t) => {
        const A = t.icon;
        const on = t.id === tab;
        return (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            title={t.label}
            className={cx(
              "relative flex min-w-[72px] flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-semibold md:flex-none md:py-3.5",
              on ? "text-cyan" : "text-muted hover:text-ink",
            )}
          >
            {on && <span className="absolute inset-x-3 top-0 h-0.5 bg-cyan md:inset-x-auto md:inset-y-3 md:left-0 md:h-auto md:w-0.5" />}
            <A className="h-5 w-5" />
            <span className="text-center leading-tight">{t.short}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function Header({ onSearch }: { onSearch: () => void }) {
  const { all, summaryMode, setSummaryMode, editor, setEditor, overlay } = useStore();
  const local = !!overlay.updatedAt;
  return (
    <header className="no-print sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 md:px-6">
        <span className="hidden sm:block"><Logo /></span>
        <div className="min-w-0 flex-1">
          <h1 className="font-head text-[13px] leading-tight text-ink sm:truncate md:text-lg">
            <span className="sm:hidden">NSBI Market Intelligence</span>
            <span className="hidden sm:inline">{TITLE}</span>
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-good" aria-hidden /> <Clock />
            </span>
            <span title={all.meta.updateNote} className="whitespace-nowrap">
              Update terakhir: <b className={local ? "text-warn" : "text-ink"}>{fmtDate(all.meta.lastSuccessfulUpdate)}</b>
              {local && <span className="ml-1 text-warn">(lokal)</span>}
            </span>
            <span className="hidden lg:inline">Jadwal: Senin 08:00 WIB · riset web terjadwal (bukan live)</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button onClick={onSearch} className="flex h-10 shrink-0 items-center gap-2 rounded-md border border-line bg-card px-3 text-sm text-muted hover:border-cyan/50 hover:text-ink" title="Cari semua record (/)">
            <Search className="h-4 w-4" />
            <span className="hidden lg:inline">Cari intelijen…</span>
            <kbd className="hidden rounded-sm border border-line px-1 text-[10px] lg:inline">/</kbd>
          </button>
          <span className="hidden sm:block">
            <Btn active={summaryMode} onClick={() => setSummaryMode(!summaryMode)} title="Management summary mode: maks. 5 temuan & 3 aksi" className="h-10">
              <BarChart3 className="h-4 w-4" /> Summary
            </Btn>
          </span>
          <Btn onClick={() => window.print()} title="Ekspor PDF (cetak halaman aktif)" className="h-10">
            <Printer className="h-4 w-4" /> <span className="hidden sm:inline">PDF</span>
          </Btn>
          <span className="hidden md:block">
            <Btn active={editor} onClick={() => setEditor(!editor)} title="Mode editor: tambah, edit, verifikasi record (tersimpan di browser ini)" className="h-10">
              <Settings2 className="h-4 w-4" /> Editor
            </Btn>
          </span>
          <LangSwitch />
        </div>
      </div>
      <Ticker />
    </header>
  );
}

/** EN / ID switch; the choice is remembered in this browser. */
function LangSwitch() {
  const lang = useLang();
  return (
    <div data-no-i18n role="group" aria-label="Language / Bahasa" className="flex h-10 shrink-0 items-center gap-0.5 rounded-md border border-line bg-card p-1">
      {(["en", "id"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} title={l === "en" ? "Switch to English" : "Ganti ke Bahasa Indonesia"} className={cx("h-full rounded-sm px-2 text-xs font-bold uppercase transition-colors", lang === l ? "bg-cyan text-[#04121F]" : "text-muted hover:text-ink")}>
          {l}
        </button>
      ))}
    </div>
  );
}

function Ticker() {
  const { all, open } = useStore();
  const name = useCompetitorName();
  const items = [...all.events].sort((a, b) => (b.eventDate || "0").localeCompare(a.eventDate || "0")).slice(0, 12);
  if (!items.length) return null;
  const loop = [...items, ...items];
  return (
    <div className="overflow-hidden border-t border-line/60 bg-panel/60">
      <div className="ticker flex w-max gap-8 px-4 py-2">
        {loop.map((e, i) => (
          <button key={i} onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="flex items-center gap-2 whitespace-nowrap text-[13px] hover:text-cyan">
            <span className="font-bold text-ink">{name(e.competitorId)}</span>
            <span className="text-muted">{e.title}</span>
            <EvidenceBadge s={e.evidenceStatus} />
          </button>
        ))}
      </div>
    </div>
  );
}

function MultiSelect({ label, options, value, onChange }: { label: string; options: { v: string; l: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  const [o, setO] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setO(!o)} className={cx("flex h-8 items-center gap-1 rounded-sm border px-2 text-xs", value.length ? "border-cyan/60 bg-cyan/10 text-cyan" : "border-line bg-card text-muted hover:text-ink")}>
        {label}
        {value.length > 0 && <span className="num rounded-sm bg-cyan/20 px-1">{value.length}</span>}
      </button>
      {o && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setO(false)} />
          <div className="scroll-thin absolute left-0 z-40 mt-1 max-h-72 w-64 overflow-auto rounded-md border border-line bg-panel p-1 shadow-2xl">
            {options.map((op) => (
              <label key={op.v} className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-card">
                <input type="checkbox" className="accent-[#00B4D4]" checked={value.includes(op.v)} onChange={(e) => onChange(e.target.checked ? [...value, op.v] : value.filter((x) => x !== op.v))} />
                <span className="text-ink">{op.l}</span>
              </label>
            ))}
            {value.length > 0 && (
              <button className="mt-1 w-full rounded-sm px-2 py-1 text-left text-xs text-cyan hover:bg-card" onClick={() => onChange([])}>
                Hapus pilihan
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function FilterBar() {
  const { filters: f, setFilters, all } = useStore();
  const [show, setShow] = useState(false);
  const set = (p: Partial<Filters>) => setFilters({ ...f, ...p });
  const n = activeFilterCount(f);
  const o = (xs: readonly string[]) => xs.map((x) => ({ v: x, l: x }));
  return (
    <div className="no-print mb-5 rounded-md border border-line bg-panel/60 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setShow(!show)} className="flex h-8 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink md:hidden">
          <Filter className="h-4 w-4 text-cyan" /> Filter global {n > 0 && <span className="num text-cyan">({n})</span>}
        </button>
        <span className="hidden items-center gap-1.5 pr-1 text-xs font-bold uppercase tracking-wider text-ink md:flex">
          <Filter className="h-4 w-4 text-cyan" /> Filter
        </span>
        <div className={cx("w-full flex-wrap items-center gap-2 md:flex md:w-auto", show ? "flex" : "hidden")}>
          <label className="flex h-8 items-center gap-1 rounded-sm border border-line bg-card px-2 text-xs text-muted">
            Dari <input type="date" value={f.dateFrom} onChange={(e) => set({ dateFrom: e.target.value })} className="bg-transparent text-ink [color-scheme:dark]" />
          </label>
          <label className="flex h-8 items-center gap-1 rounded-sm border border-line bg-card px-2 text-xs text-muted">
            s/d <input type="date" value={f.dateTo} onChange={(e) => set({ dateTo: e.target.value })} className="bg-transparent text-ink [color-scheme:dark]" />
          </label>
          <MultiSelect label="Kompetitor" options={all.competitors.filter((c) => !c.isSelf && !c.offRadar).map((c) => ({ v: c.id, l: c.name }))} value={f.competitors} onChange={(v) => set({ competitors: v })} />
          <MultiSelect label="Produk" options={o(PRODUCT_CATEGORIES)} value={f.productCategories} onChange={(v) => set({ productCategories: v })} />
          <MultiSelect label="Wilayah" options={REGIONS.map((r) => ({ v: r.id, l: r.label }))} value={f.regions} onChange={(v) => set({ regions: v })} />
          <MultiSelect label="Kategori Intel" options={o(INTEL_CATEGORIES)} value={f.intelCategories} onChange={(v) => set({ intelCategories: v })} />
          <MultiSelect label="Sumber" options={o(SOURCE_TYPES)} value={f.sourceTypes} onChange={(v) => set({ sourceTypes: v })} />
          <MultiSelect label="Bukti" options={o(EVIDENCE)} value={f.evidence} onChange={(v) => set({ evidence: v })} />
          <MultiSelect label="Confidence" options={o(CONFIDENCE)} value={f.confidence} onChange={(v) => set({ confidence: v })} />
          <MultiSelect label="Baru/Existing" options={[{ v: "New", l: "New" }, { v: "Existing", l: "Existing" }]} value={f.novelty} onChange={(v) => set({ novelty: v })} />
          <MultiSelect label="Impact" options={o(IMPACTS)} value={f.impact} onChange={(v) => set({ impact: v })} />
          <MultiSelect label="Prioritas" options={o(PRIORITIES)} value={f.priority} onChange={(v) => set({ priority: v })} />
          {n > 0 && (
            <button onClick={() => setFilters(EMPTY_FILTERS)} className="flex h-8 items-center gap-1 px-2 text-xs text-cyan hover:underline">
              <X className="h-3.5 w-3.5" /> Reset ({n})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Record text for search; in English mode the translated text is searchable too. */
function searchText(r: AnyRecord) {
  const vals = Object.values(r).flat().filter((v) => v != null && typeof v !== "object").map(String);
  return (JSON.stringify(r) + " " + (getLang() === "en" ? vals.map(translate).join(" ") : "")).toLowerCase();
}

export function SearchModal({ onClose }: { onClose: () => void }) {
  const { all, open } = useStore();
  const name = useCompetitorName();
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: { ds: (typeof DATASET_KEYS)[number]; r: AnyRecord; label: string }[] = [];
    for (const k of DATASET_KEYS) {
      for (const r of all[k] as unknown as AnyRecord[]) {
        const blob = searchText(r) + " " + name(r.competitorId as string).toLowerCase();
        if (blob.includes(s)) out.push({ ds: k, r, label: String(r.title ?? r.name ?? r.productName ?? r.offer ?? r.feature ?? r.label ?? r.id) });
      }
    }
    return out.slice(0, 60);
  }, [q, all, name]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[10vh]" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-md border border-line bg-panel shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 text-cyan" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kompetitor, produk, promosi, lokasi, sumber…" className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-dim" onKeyDown={(e) => e.key === "Escape" && onClose()} />
          <button onClick={onClose} aria-label="Tutup">
            <X className="h-4 w-4 text-muted" />
          </button>
        </div>
        <div className="scroll-thin max-h-[60vh] overflow-auto p-2">
          {q.length >= 2 && !results.length && <div className="p-6 text-center text-sm text-muted">Tidak ada record yang cocok.</div>}
          {results.map(({ ds, r, label }) => (
            <button
              key={ds + r.id}
              onClick={() => {
                open({ kind: "record", title: label, record: r, dataset: ds });
                onClose();
              }}
              className="flex w-full items-center justify-between gap-3 rounded-sm px-3 py-2 text-left hover:bg-card"
            >
              <div className="min-w-0">
                <div className="truncate text-sm text-ink">{label}</div>
                <div className="text-[11px] text-muted">
                  {DATASET_LABEL[ds]} · {name(r.competitorId as string)}
                </div>
              </div>
              <EvidenceBadge s={r.evidenceStatus as string} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TabIcon({ id }: { id: TabId }) {
  const t = TABS.find((x) => x.id === id)!;
  const A = t.icon ?? Globe2;
  return <A className="h-5 w-5 text-cyan" />;
}
