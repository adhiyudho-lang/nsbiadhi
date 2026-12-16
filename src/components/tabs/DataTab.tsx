"use client";
import { AlertTriangle, CheckCircle2, Download, Upload } from "lucide-react";
import { useState } from "react";
import { EVIDENCE } from "@/lib/constants";
import { DATASET_KEYS, DATASET_LABEL, TEMPLATE_COLS } from "@/lib/data";
import { fmtDate, validateRecord } from "@/lib/logic";
import { downloadTemplate, exportJSON, exportXLSX, parseFile, prepareImport } from "@/lib/io";
import { useStore } from "@/lib/store";
import type { AnyRecord, DatasetKey } from "@/lib/types";
import { BarList } from "../charts";
import { Btn, Card, SectionTitle } from "../ui";

const STEPS = [
  "Kumpulkan perkembangan kompetitor dari website resmi, distributor, marketplace, publikasi industri, dan pengumuman publik.",
  "Ekstrak informasi produk, harga, promosi, distribusi, dan digital marketing.",
  "Catat URL sumber dan tanggal publikasi.",
  "Validasi kualitas data dan kelengkapan spesifikasi (grade, BMT/TCT, coating mass, lebar efektif).",
  "Identifikasi perubahan nyata dibanding laporan sebelumnya (SKU & penjual yang sama).",
  "Klasifikasikan ancaman dan peluang (impact, confidence, prioritas).",
  "Tetapkan Top 5 Weekly Competitive Movements (otomatis dari skor).",
  "Impor file ke dashboard; chart, peta, dan profil diperbarui otomatis.",
  "Ekspor executive summary / slide highlights dari tab Laporan.",
];

export function DataTab() {
  const { all, overlay, upsert, resetLocal, editor } = useStore();
  const [key, setKey] = useState<DatasetKey>("events");
  const [preview, setPreview] = useState<{ ok: Record<string, unknown>[]; errors: string[]; file: string } | null>(null);
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");

  const allRecords = (["events", "products", "prices", "promotions", "locations", "digital"] as DatasetKey[]).flatMap((k) => (all[k] as unknown as AnyRecord[]).map((r) => ({ k, r })));
  const flags = allRecords.map(({ k, r }) => ({ k, r, f: validateRecord(r) }));
  const errors = flags.filter((x) => x.f.some((f) => f.level === "error")).length;
  const warns = flags.filter((x) => x.f.length).length;
  const evid = EVIDENCE.map((e) => ({ label: e, value: allRecords.filter(({ r }) => r.evidenceStatus === e || (e === "Verified" && String(r.evidenceStatus).startsWith("Verified"))).length }));

  const onFile = async (f?: File) => {
    setErr("");
    setDone("");
    setPreview(null);
    if (!f) return;
    try {
      const rows = await parseFile(f);
      setPreview({ ...prepareImport(key, rows), file: f.name });
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <SectionTitle sub="Dashboard tidak live dan tidak mensimulasikan update. Data diperbarui setiap Senin (siap sekitar 08:00 WIB) oleh sesi riset Claude terjadwal yang mengecek sumber publik lalu commit ke repo (docs/UPDATE_PLAYBOOK.md), atau lewat impor file manual.">Kelola Data & Evidence Governance</SectionTitle>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card eyebrow="Status data" title="Update terakhir yang berhasil">
          <div className="num text-2xl font-bold text-ink">{fmtDate(all.meta.lastSuccessfulUpdate)}</div>
          <p className="mt-1 text-xs text-muted">{all.meta.updateNote}</p>
          <p className="mt-2 text-xs text-muted">
            Jadwal berikutnya: <b className="text-ink">{all.meta.nextScheduledUpdate}</b>
          </p>
          {overlay.updatedAt && (
            <div className="mt-3 rounded-sm border border-warn/40 bg-warn/5 p-2 text-xs text-warn">
              Ada data lokal di browser ini yang belum dipublikasikan.
              <div className="mt-2 flex gap-2">
                <Btn onClick={() => exportJSON(overlay, `overlay-${overlay.updatedAt}`)}>Ekspor perubahan</Btn>
                <Btn onClick={() => confirm("Hapus semua data lokal di browser ini?") && resetLocal()}>Reset lokal</Btn>
              </div>
            </div>
          )}
        </Card>
        <Card eyebrow="Governance" title="Kualitas bukti">
          <BarList items={evid} unit="record" color="#338CED" />
          <div className="mt-3 flex gap-4 text-xs">
            <span className="flex items-center gap-1 text-crit">
              <AlertTriangle className="h-3.5 w-3.5" /> {errors} record error
            </span>
            <span className="flex items-center gap-1 text-warn">
              <AlertTriangle className="h-3.5 w-3.5" /> {warns} record perlu dilengkapi
            </span>
          </div>
        </Card>
        <Card eyebrow="Ekspor" title="Dataset lengkap">
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => exportXLSX(Object.fromEntries(DATASET_KEYS.map((k) => [k, all[k] as unknown as Record<string, unknown>[]])), "nsbi-market-intelligence")}>
              <Download className="h-3.5 w-3.5" /> Excel (semua sheet)
            </Btn>
            {DATASET_KEYS.map((k) => (
              <Btn key={k} onClick={() => exportJSON(all[k], k)} title={`Unduh data/${k}.json untuk dipublikasikan`}>
                {k}.json
              </Btn>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-dim">Untuk mempublikasikan ke semua pengguna: unduh file JSON, lalu ganti file di folder <code>data/</code> repositori. GitHub Actions akan membangun ulang situs otomatis.</p>
        </Card>
      </div>

      <Card eyebrow="Impor CSV / Excel / JSON" title="Import mechanism">
        {!editor && <div className="mb-3 rounded-sm border border-line bg-card/40 px-3 py-2 text-xs text-muted">Aktifkan <b className="text-ink">Editor</b> di header untuk mengimpor, mengedit, dan memverifikasi record. Catatan: mode editor adalah kontrol tampilan, bukan autentikasi — perubahan hanya tersimpan di browser Anda.</div>}
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs text-dim">
            Dataset tujuan
            <select value={key} onChange={(e) => { setKey(e.target.value as DatasetKey); setPreview(null); }} className="mt-0.5 block h-9 rounded-sm border border-line bg-bg px-2 text-sm text-ink">
              {DATASET_KEYS.map((k) => (
                <option key={k} value={k}>
                  {DATASET_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-sm px-4 text-sm font-bold text-white ${editor ? "bg-bsblue hover:bg-midblue" : "pointer-events-none bg-card text-dim"}`}>
            <Upload className="h-4 w-4" /> Pilih file
            <input type="file" accept=".csv,.xlsx,.xls,.json" className="hidden" disabled={!editor} onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <Btn onClick={() => downloadTemplate(key)}>
            <Download className="h-3.5 w-3.5" /> Template CSV
          </Btn>
        </div>
        <p className="mt-2 text-[11px] text-dim">Kolom: {TEMPLATE_COLS[key].join(", ")}. Daftar (regions, brands, dll.) dipisah dengan titik koma.</p>
        {err && <div className="mt-3 text-sm text-crit">{err}</div>}
        {preview && (
          <div className="mt-4 rounded-sm border border-line bg-card/40 p-3">
            <div className="text-sm text-ink">
              <b>{preview.file}</b>: {preview.ok.length} baris valid, {preview.errors.length} baris ditolak
            </div>
            {preview.errors.slice(0, 8).map((e) => (
              <div key={e} className="text-xs text-crit">
                {e}
              </div>
            ))}
            {preview.ok.slice(0, 5).map((r, i) => (
              <div key={i} className="mt-1 truncate text-[11px] text-muted">
                {JSON.stringify(r)}
              </div>
            ))}
            <div className="mt-3 flex gap-2">
              <button
                disabled={!preview.ok.length}
                onClick={() => {
                  upsert(key, preview.ok, `Impor ${preview.file} (${preview.ok.length} record ${DATASET_LABEL[key]}) — ${new Date().toLocaleString("id-ID")}. Lokal, belum dipublikasikan.`);
                  setDone(`${preview.ok.length} record diimpor ke ${DATASET_LABEL[key]}.`);
                  setPreview(null);
                }}
                className="rounded-sm bg-bsblue px-4 py-1.5 text-xs font-bold text-white hover:bg-midblue disabled:opacity-40"
              >
                Konfirmasi impor
              </button>
              <Btn onClick={() => setPreview(null)}>Batal</Btn>
            </div>
          </div>
        )}
        {done && (
          <div className="mt-3 flex items-center gap-1.5 text-sm text-good">
            <CheckCircle2 className="h-4 w-4" /> {done}
          </div>
        )}
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card eyebrow="Proses" title="Weekly Data Update Process (Senin 08:00 WIB)">
          <ol className="space-y-2 text-sm">
            {STEPS.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-bsblue text-xs font-bold text-white">{i + 1}</span>
                <span className="text-ink/90">{s}</span>
              </li>
            ))}
          </ol>
        </Card>
        <Card eyebrow="Klasifikasi bukti" title="Evidence classification">
          <dl className="space-y-2 text-sm">
            {[
              ["Verified", "Didukung sumber bertanggal yang dapat diakses (wajib URL + tanggal verifikasi)."],
              ["Company Claim", "Dipublikasikan perusahaan, belum diverifikasi independen."],
              ["Market Indication", "Didukung bukti tidak lengkap atau tidak langsung."],
              ["Historical Benchmark", "Referensi historis yang valid, belum tentu terkini."],
              ["Unverified", "Bukti belum cukup."],
              ["Harga", "Verified Public Listing ≠ Verified Quotation ≠ Verified Transaction."],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-semibold text-ink">{k}</dt>
                <dd className="text-xs text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <Card eyebrow={`${flags.filter((x) => x.f.length).length} record`} title="Source validation log">
        <div className="scroll-thin max-h-80 space-y-1 overflow-y-auto text-xs">
          {flags
            .filter((x) => x.f.length)
            .map(({ k, r, f }) => (
              <div key={k + r.id} className="flex gap-3 border-b border-line/50 py-1.5">
                <span className="num w-40 shrink-0 text-dim">{r.id}</span>
                <span className="w-56 shrink-0 truncate text-ink">{String(r.title ?? r.name ?? r.productName ?? r.feature ?? "")}</span>
                <span className="text-warn">{f.map((x) => x.msg).join(" · ")}</span>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}
