"use client";
import { Check, CircleDashed, FileCheck2, Minus } from "lucide-react";
import { DIGITAL_FEATURES } from "@/lib/constants";
import { fmtDate } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, DigitalFeature, DigitalStatus } from "@/lib/types";
import { Card, Empty, EvidenceBadge, ExportBtns, SectionTitle, cx } from "../ui";

const JOURNEY: { stage: string; f: DigitalFeature[] }[] = [
  { stage: "Awareness", f: ["SEO Content", "Google Ads", "Meta Ads", "TikTok"] },
  { stage: "Consideration", f: ["Website Resmi", "Katalog Produk Online", "Kalkulator Material"] },
  { stage: "Purchase", f: ["Shopee", "Tokopedia", "B2B Marketplace / e-Catalog", "WhatsApp Commerce", "AI Chatbot / Omnichannel", "Digital Quotation"] },
  { stage: "Post-purchase", f: ["Registrasi Pelanggan", "Registrasi Garansi"] },
];
const ST_W: Record<DigitalStatus, number | null> = { Tested: 1, Documented: 0.7, "Not Found": 0, "Not Assessed": null };

function StatusCell({ s }: { s: DigitalStatus }) {
  const m = {
    Tested: { i: <Check className="h-3.5 w-3.5" />, c: "bg-good/20 text-good", t: "Diuji independen" },
    Documented: { i: <FileCheck2 className="h-3.5 w-3.5" />, c: "bg-midblue/25 text-[#8fb4ff]", t: "Terdokumentasi, belum diuji" },
    "Not Found": { i: <Minus className="h-3.5 w-3.5" />, c: "bg-card text-muted", t: "Tidak ditemukan" },
    "Not Assessed": { i: <CircleDashed className="h-3 w-3" />, c: "text-dim/60", t: "Belum dinilai" },
  }[s];
  return (
    <span title={m.t} className={cx("mx-auto flex h-7 w-7 items-center justify-center rounded-[3px]", m.c)}>
      {m.i}
    </span>
  );
}

export function DigitalTab() {
  const { data, all, open } = useStore();
  const name = useCompetitorName();
  const comps = all.competitors.filter((c) => c.isSelf || data.digital.some((d) => d.competitorId === c.id) || !c.isSelf);
  const status = (cid: string, f: DigitalFeature): DigitalStatus => data.digital.find((d) => d.competitorId === cid && d.feature === f)?.status ?? "Not Assessed";
  const rec = (cid: string, f: DigitalFeature) => data.digital.find((d) => d.competitorId === cid && d.feature === f);
  const score = (cid: string) => {
    const w = DIGITAL_FEATURES.map((f) => ST_W[status(cid, f)]).filter((x) => x != null) as number[];
    return { assessed: w.length, score: w.length >= 5 ? Math.round((w.reduce((a, b) => a + b, 0) / w.length) * 100) : null };
  };
  const digitalEvents = data.events.filter((e) => e.category === "Digital & E-Commerce");
  const content = digitalEvents.filter((e) => e.eventType === "Content & Community");

  return (
    <div className="space-y-5">
      <SectionTitle sub="Fitur 'Documented' (terdokumentasi oleh perusahaan/pihak ketiga) dibedakan dari 'Tested' (diuji independen). Traffic, ad spend, conversion, dan ranking SEO tidak ditampilkan tanpa data terukur.">Digital Marketing & E-Commerce</SectionTitle>

      <Card eyebrow="Scorecard" title="Digital Maturity Scorecard">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
          {comps.map((c) => {
            const s = score(c.id);
            return (
              <div key={c.id} className={cx("rounded-md border p-3", c.isSelf ? "border-cyan/50 bg-cyan/5" : "border-line bg-card/50")}>
                <div className="truncate text-xs font-semibold text-ink" title={c.name}>
                  {c.name}
                </div>
                <div className="num mt-1 text-2xl font-bold text-cyan">{s.score ?? "—"}</div>
                <div className="text-[11px] text-dim">
                  {s.score == null ? "Insufficient data" : "skor 0–100"} · dinilai {s.assessed}/{DIGITAL_FEATURES.length}
                </div>
                <div className="mt-2 h-1.5 rounded-sm bg-bg">
                  <div className="h-1.5 rounded-sm bg-cyan/60" style={{ width: `${(s.assessed / DIGITAL_FEATURES.length) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-dim">Skor = rata-rata (Tested 1 · Documented 0,7 · Not Found 0) atas fitur yang sudah dinilai; ditampilkan hanya jika ≥ 5 dari 15 fitur dinilai. Bar = cakupan penilaian.</p>
      </Card>

      <Card eyebrow="Matrix" title="Digital Feature Comparison Matrix" action={<ExportBtns rows={data.digital as unknown as Record<string, unknown>[]} name="digital-capabilities" />}>
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-[2px] text-xs">
            <thead>
              <tr>
                <th />
                {DIGITAL_FEATURES.map((f) => (
                  <th key={f} className="h-24 w-12 align-bottom">
                    <span className="inline-block origin-bottom-left translate-x-5 -rotate-45 whitespace-nowrap text-[10px] font-semibold text-muted">{f}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comps.map((c) => (
                <tr key={c.id} className={c.isSelf ? "bg-cyan/5" : ""}>
                  <th className={cx("whitespace-nowrap pr-3 text-left font-semibold", c.isSelf ? "text-cyan" : "text-ink")}>{c.name}</th>
                  {DIGITAL_FEATURES.map((f) => {
                    const r = rec(c.id, f);
                    return (
                      <td key={f} className="text-center">
                        <button disabled={!r} onClick={() => r && open({ kind: "record", title: `${c.name} · ${f}`, record: r as unknown as AnyRecord, dataset: "digital" })}>
                          <StatusCell s={status(c.id, f)} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted">
          <span className="flex items-center gap-1.5"><StatusCell s="Tested" /> Tested (diuji independen)</span>
          <span className="flex items-center gap-1.5"><StatusCell s="Documented" /> Documented</span>
          <span className="flex items-center gap-1.5"><StatusCell s="Not Found" /> Tidak ditemukan</span>
          <span className="flex items-center gap-1.5"><StatusCell s="Not Assessed" /> Belum dinilai</span>
        </div>
        <p className="mt-2 text-[11px] text-warn">Kapabilitas Steel Solution by BlueScope belum diinput — isi baris BlueScope agar perbandingan bermakna.</p>
      </Card>

      <Card eyebrow="Customer journey" title="Customer Journey Benchmark">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[640px] text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1.5">Kompetitor</th>
                {JOURNEY.map((j) => (
                  <th key={j.stage} className="py-1.5">
                    {j.stage}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comps.map((c) => (
                <tr key={c.id} className="border-t border-line/60">
                  <td className={cx("py-2 font-semibold", c.isSelf ? "text-cyan" : "text-ink")}>{c.name}</td>
                  {JOURNEY.map((j) => {
                    const doc = j.f.filter((f) => ["Tested", "Documented"].includes(status(c.id, f))).length;
                    const assessed = j.f.filter((f) => status(c.id, f) !== "Not Assessed").length;
                    return (
                      <td key={j.stage} className="py-2">
                        {assessed ? (
                          <span className="num">
                            <b className="text-ink">{doc}</b>/{j.f.length} fitur
                          </span>
                        ) : (
                          <span className="text-dim">belum dinilai</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card eyebrow="Kampanye" title="Digital Campaign Timeline">
          {!digitalEvents.length ? (
            <Empty />
          ) : (
            <ul className="space-y-2">
              {digitalEvents.map((e) => (
                <li key={e.id}>
                  <button onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="w-full rounded-sm border border-line bg-card/50 p-2.5 text-left hover:border-cyan/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{e.title}</span>
                      <EvidenceBadge s={e.evidenceStatus} />
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      {name(e.competitorId)} · {e.eventDate ? fmtDate(e.eventDate) : "tanggal belum diverifikasi"}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card eyebrow="Konten" title="Competitor Content Strategy">
          {!content.length ? (
            <Empty />
          ) : (
            <ul className="space-y-3">
              {content.map((e) => (
                <li key={e.id} className="border-l-2 border-cyan pl-3">
                  <div className="text-sm font-semibold text-ink">
                    {name(e.competitorId)} — {e.title}
                  </div>
                  <div className="mt-0.5 text-xs text-muted">{e.description}</div>
                  <div className="mt-1 text-xs text-cyan">→ {e.recommendedAction}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
