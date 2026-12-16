"use client";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { regionLabel } from "@/lib/constants";
import { fmtDate, recordScore, validateRecord } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, DatasetKey, RegionId } from "@/lib/types";
import { CompetitorProfile } from "./tabs/Profiles";
import { EvidenceBadge, Pill, SourceLink, cx } from "./ui";

const LABELS: Record<string, string> = {
  competitorId: "Kompetitor",
  category: "Kategori intelijen",
  productCategory: "Kategori produk",
  regions: "Wilayah",
  eventDate: "Tanggal kejadian",
  publicationDate: "Tanggal publikasi",
  verificationDate: "Tanggal verifikasi",
  sourceType: "Tipe sumber",
  confidence: "Confidence",
  businessImpact: "Business impact",
  priority: "Prioritas",
  novelty: "Baru / Existing",
  reportingWeek: "Periode laporan",
  recommendedAction: "Rekomendasi aksi",
  notes: "Catatan",
};
const HIDE = new Set(["id", "title", "description", "sourceUrl", "sourceName", "evidenceStatus"]);

export function RecordDetail({ r, dataset }: { r: AnyRecord; dataset?: DatasetKey }) {
  const name = useCompetitorName();
  const { editor, upsert } = useStore();
  const flags = validateRecord(r);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  useEffect(() => setEdit(false), [r.id]);
  const fields = Object.entries(r).filter(([k]) => !HIDE.has(k));
  const fmt = (k: string, v: unknown) => {
    if (k === "competitorId") return name(String(v));
    if (k === "regions") return ((v as RegionId[]) ?? []).map(regionLabel).join(", ") || "—";
    if (k.toLowerCase().includes("date")) return fmtDate(String(v));
    if (Array.isArray(v)) return v.join(", ");
    if (typeof v === "boolean") return v ? "Ya" : "Tidak";
    if (typeof v === "number") return v.toLocaleString("id-ID");
    return String(v ?? "—") || "—";
  };
  const save = (extra: Record<string, unknown> = {}) => {
    if (!dataset) return;
    upsert(dataset, [{ ...r, ...draft, ...extra }]);
    setEdit(false);
  };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <EvidenceBadge s={r.evidenceStatus as string} />
        {r.businessImpact && <Pill v={r.businessImpact as string} prefix="Impact" />}
        {r.confidence && <Pill v={r.confidence as string} prefix="Confidence" />}
        {r.priority && <Pill v={r.priority as string} />}
        {r.businessImpact && <span className="num text-[11px] text-dim">Skor {recordScore(r as never).toFixed(2)} / 3</span>}
      </div>
      {r.description && <p className="text-sm leading-relaxed text-ink/90">{String(r.description)}</p>}
      <div className="rounded-sm border border-line bg-card/50 p-3">
        <div className="eyebrow mb-1.5">Sumber</div>
        <SourceLink url={r.sourceUrl as string} name={r.sourceName as string} />
      </div>
      {flags.length > 0 && (
        <div className="space-y-1.5 rounded-sm border border-warn/30 bg-warn/5 p-3">
          <div className="eyebrow !text-warn">Validasi sumber & data</div>
          {flags.map((f, i) => (
            <div key={i} className={cx("flex items-start gap-1.5 text-xs", f.level === "error" ? "text-crit" : "text-warn")}>
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {f.msg}
            </div>
          ))}
        </div>
      )}
      <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-2">
        {fields.map(([k, v]) => (
          <div key={k} className={cx(String(v ?? "").length > 60 && "sm:col-span-2")}>
            <dt className="text-[11px] uppercase tracking-wider text-dim">{LABELS[k] ?? k}</dt>
            <dd className="text-ink/90">{fmt(k, v)}</dd>
          </div>
        ))}
      </dl>
      <div className="text-[11px] text-dim">ID record: {r.id}</div>
      {editor && dataset && (
        <div className="no-print space-y-3 border-t border-line pt-4">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setEdit(!edit)} className="rounded-sm border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-cyan">
              {edit ? "Batal edit" : "Edit record"}
            </button>
            <button
              disabled={!r.sourceUrl}
              title={r.sourceUrl ? "Tandai Verified dengan tanggal verifikasi hari ini" : "Lampirkan URL sumber terlebih dahulu"}
              onClick={() => save({ evidenceStatus: dataset === "prices" ? "Verified Public Listing" : "Verified", verificationDate: today })}
              className="inline-flex items-center gap-1 rounded-sm border border-good/50 px-3 py-1.5 text-xs font-semibold text-good disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Verifikasi
            </button>
          </div>
          {edit && (
            <div className="space-y-2">
              {["title", "description", "sourceName", "sourceUrl", "publicationDate", "eventDate", "evidenceStatus", "confidence", "businessImpact", "recommendedAction", "notes"]
                .filter((k) => k in r || ["sourceUrl", "sourceName", "notes"].includes(k))
                .map((k) => (
                  <label key={k} className="block text-xs">
                    <span className="text-dim">{LABELS[k] ?? k}</span>
                    <input
                      defaultValue={String(r[k] ?? "")}
                      onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))}
                      className="mt-0.5 w-full rounded-sm border border-line bg-bg px-2 py-1.5 text-sm text-ink"
                    />
                  </label>
                ))}
              <button onClick={() => save()} className="rounded-sm bg-bsblue px-4 py-1.5 text-xs font-bold text-white hover:bg-midblue">
                Simpan (lokal)
              </button>
              <p className="text-[11px] text-dim">Perubahan tersimpan di browser ini. Ekspor JSON di tab Kelola Data untuk dipublikasikan.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function Drawer() {
  const { drawer, close, open, all } = useStore();
  const name = useCompetitorName();
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [close]);
  if (!drawer) return null;
  return (
    <div className="no-print fixed inset-0 z-40 flex justify-end bg-black/50" onClick={close}>
      <aside className="scroll-thin h-full w-full max-w-xl overflow-y-auto border-l border-line bg-panel p-5 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={drawer.title}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="eyebrow mb-1">{drawer.kind === "list" ? "Record pendukung" : drawer.kind === "competitor" ? "Profil kompetitor" : drawer.kind === "region" ? "Intelijen wilayah" : "Analisis detail"}</div>
            <h3 className="text-lg font-bold text-ink">{drawer.title}</h3>
          </div>
          <button onClick={close} className="rounded-sm p-1 hover:bg-card" aria-label="Tutup">
            <X className="h-5 w-5 text-muted" />
          </button>
        </div>
        {drawer.kind === "record" && drawer.record && <RecordDetail r={drawer.record} dataset={drawer.dataset} />}
        {drawer.kind === "competitor" && drawer.competitorId && <CompetitorProfile id={drawer.competitorId} compact />}
        {(drawer.kind === "list" || drawer.kind === "region") && (
          <div className="space-y-2">
            {!drawer.records?.length && (
              <div className="rounded-sm border border-dashed border-line p-6 text-center text-sm text-muted">
                Insufficient Verified Data — belum ada record untuk tampilan ini.
              </div>
            )}
            {drawer.records?.map((r) => (
              <button
                key={r.id}
                onClick={() => open({ kind: "record", title: String(r.title ?? r.name ?? r.productName ?? r.offer ?? r.id), record: r, dataset: drawer.dataset ?? "events" })}
                className="w-full rounded-sm border border-line bg-card/50 p-3 text-left hover:border-cyan/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{String(r.title ?? r.name ?? r.productName ?? r.offer ?? r.id)}</span>
                  <EvidenceBadge s={r.evidenceStatus as string} />
                </div>
                <div className="mt-1 text-xs text-muted">
                  {name(r.competitorId as string)} · {fmtDate(r.eventDate as string)} · {String(r.category ?? "")}
                </div>
              </button>
            ))}
            {drawer.kind === "region" && <p className="pt-2 text-[11px] text-dim">Record bercakupan nasional ikut ditampilkan. Hanya lokasi terverifikasi yang ditampilkan di peta distribusi.</p>}
          </div>
        )}
        <div className="mt-6 text-[11px] text-dim">{all.meta.updateNote}</div>
      </aside>
    </div>
  );
}
