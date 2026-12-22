"use client";
import { Check, Copy, FileDown, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { A, valuesFor } from "@/lib/audience";
import { briefText, buildBrief, CHANNELS, downloadBriefDocx, GOALS, type BriefForm } from "@/lib/brief";
import { tr, useLang } from "@/lib/i18n";
import { download } from "@/lib/io";
import { useCompetitorName, useStore } from "@/lib/store";
import { Btn, Card, cx } from "../ui";

const KEY = "nsbi-brief-v1";
type Saved = { form: BriefForm; edits: Record<string, string> };

const fresh = (id: string): BriefForm => {
  const s = A.segments.find((x) => x.id === id) ?? A.segments[0];
  return { title: "", segment: s.id, goal: "edukasi", value: valuesFor(s)[0].id, channels: s.channels, start: "", end: "" };
};
const load = (): Saved | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    return s && A.segments.some((x) => x.id === s.form?.segment) && GOALS[s.form.goal] && Array.isArray(s.form.channels) ? { form: s.form, edits: s.edits ?? {} } : null;
  } catch {
    return null;
  }
};

const FIELD = "h-10 w-full rounded-sm border border-line bg-card px-2.5 text-sm text-ink [color-scheme:dark]";
const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
    {children}
  </label>
);

/** `segment` is set when the visitor comes from the audience map; otherwise the last draft is restored. */
export function BriefGenerator({ segment }: { segment: string }) {
  const { all } = useStore();
  const name = useCompetitorName();
  const lang = useLang();
  const [{ form, edits }, setState] = useState<Saved>(() => {
    const s = load();
    if (!segment || s?.form.segment === segment) return s ?? { form: fresh("aplikator"), edits: {} };
    return { form: fresh(segment), edits: {} };
  });
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ form, edits }));
    } catch {}
  }, [form, edits]);

  const seg = A.segments.find((s) => s.id === form.segment)!;
  const values = valuesFor(seg);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const draft = useMemo(() => buildBrief(form, all.events, name, tr), [form, all.events, name, lang]);
  const secs = draft.map((s) => ({ ...s, body: edits[s.id] ?? s.body }));
  const title = form.title.trim() || `Campaign Brief: ${tr(seg.name)}`;
  const nEdits = Object.keys(edits).length;
  const set = (p: Partial<BriefForm>) => setState((s) => ({ ...s, form: { ...s.form, ...p } }));
  const edit = (id: string, v?: string) =>
    setState((s) => {
      const e = { ...s.edits };
      if (v === undefined) delete e[id];
      else e[id] = v;
      return { ...s, edits: e };
    });
  const pickSegment = (id: string) => {
    const f = fresh(id);
    set({ segment: f.segment, value: f.value, channels: f.channels });
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(briefText(title, secs));
      setError("");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Browser menolak akses salin. Gunakan tombol Unduh Word.");
    }
  };
  const word = async () => {
    try {
      const blob = await downloadBriefDocx(title, secs, tr("Draf untuk ditinjau. Disusun dari template dan data publik di NSBI Market Intelligence."));
      download(blob, `${title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 80) || "campaign-brief"}.docx`);
      setError("");
    } catch {
      setError("File Word gagal dibuat. Muat ulang halaman lalu coba lagi, atau gunakan Salin teks.");
    }
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[340px_1fr]">
      <Card className="no-print xl:sticky xl:top-32" eyebrow="Langkah 1" title="Pilih arah kampanye">
        <div className="space-y-4">
          <Field label="Nama kampanye">
            <input value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Boleh dikosongkan" className={FIELD} />
          </Field>
          <Field label="Segmen audiens">
            <select value={form.segment} onChange={(e) => pickSegment(e.target.value)} className={FIELD}>
              {A.segments.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Tujuan">
            <select value={form.goal} onChange={(e) => set({ goal: e.target.value })} className={FIELD}>
              {Object.entries(GOALS).map(([k, g]) => <option key={k} value={k}>{g.label}</option>)}
            </select>
          </Field>
          <Field label="Pesan utama">
            <select value={values.some((v) => v.id === form.value) ? form.value : values[0].id} onChange={(e) => set({ value: e.target.value })} className={FIELD}>
              {values.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-xs font-semibold text-muted">Kanal</legend>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => {
                const on = form.channels.includes(c);
                return (
                  <button key={c} aria-pressed={on} onClick={() => set({ channels: on ? form.channels.filter((x) => x !== c) : CHANNELS.filter((x) => x === c || form.channels.includes(x)) })} className={cx("rounded-sm border px-2.5 py-1.5 text-xs font-semibold", on ? "border-cyan bg-cyan/15 text-cyan" : "border-line bg-card text-muted hover:text-ink")}>
                    {c}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Mulai"><input type="date" value={form.start} max={form.end || undefined} onChange={(e) => set({ start: e.target.value })} className={FIELD} /></Field>
            <Field label="Berakhir"><input type="date" value={form.end} min={form.start || undefined} onChange={(e) => set({ end: e.target.value })} className={FIELD} /></Field>
          </div>
          <p className="text-[11px] leading-relaxed text-dim">Brief disusun dari template dan data dashboard, bukan ditulis AI. Isian hanya tersimpan di browser ini.</p>
        </div>
      </Card>

      <Card
        eyebrow="Langkah 2"
        title="Tinjau dan edit draf"
        action={
          <>
            <Btn onClick={copy}>{copied ? <Check className="h-3.5 w-3.5 text-good" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Tersalin" : "Salin teks"}</Btn>
            <Btn active onClick={word}><FileDown className="h-3.5 w-3.5" /> Unduh Word</Btn>
          </>
        }
      >
        {error && <p role="alert" className="mb-3 text-sm text-crit">{error}</p>}
        {nEdits > 0 && (
          <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-sm bg-warn/10 px-3 py-2 text-xs text-warn">
            <span>Bagian yang sudah Anda edit tidak ikut berubah saat pilihan di Langkah 1 diganti.</span>
            <Btn onClick={() => setState((s) => ({ ...s, edits: {} }))}><RotateCcw className="h-3.5 w-3.5" /> Hapus semua editan</Btn>
          </div>
        )}
        <h4 data-no-i18n className="mb-4 text-xl font-bold text-ink">{title}</h4>
        <div className="space-y-4">
          {secs.map((s) => (
            <div key={s.id}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label data-no-i18n htmlFor={`brief-${s.id}`} className="text-sm font-bold text-cyan">{s.title}</label>
                {s.id in edits && <button onClick={() => edit(s.id)} className="no-print text-[11px] text-warn hover:underline">Kembalikan draf</button>}
              </div>
              <textarea id={`brief-${s.id}`} value={s.body} onChange={(e) => edit(s.id, e.target.value)} rows={2} className="block w-full resize-y rounded-sm border border-line bg-card/50 px-3 py-2 text-sm leading-relaxed text-ink [field-sizing:content] focus:border-cyan" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
