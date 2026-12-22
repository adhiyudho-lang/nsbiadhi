"use client";
import { Check, CircleDashed, Clapperboard, FileCheck2, FilePenLine, Globe, Minus, Share2, ShoppingCart, UsersRound, type LucideIcon } from "lucide-react";
import { DIGITAL_FEATURES } from "@/lib/constants";
import { fmtDate } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, DigitalFeature, DigitalStatus } from "@/lib/types";
import { useState } from "react";
import { AudienceMatrix } from "./AudienceMatrix";
import { BriefGenerator } from "./BriefGenerator";
import { DigitalPresence, SocialMetricsAndKpi, compact, latest } from "./DigitalPresence";
import { ContentStrategySection, SocialSection } from "./SocialMedia";
import { Btn, Card, DataTable, Empty, EvidenceBadge, ExportBtns, SectionTitle, cx } from "../ui";

const SUBTABS = ["Digital Presence", "Social Media", "E-Commerce", "Contents Strategy", "Audience & Value", "Campaign Brief"] as const;
type SubTab = (typeof SUBTABS)[number];
const SUB_STYLE: Record<SubTab, { I: LucideIcon; c: string; d: string }> = {
  "Digital Presence": { I: Globe, c: "#00B4D4", d: "Kehadiran kanal & fitur" },
  "Social Media": { I: Share2, c: "#C463D6", d: "Heatmap & perbandingan" },
  "E-Commerce": { I: ShoppingCart, c: "#FF9500", d: "Marketplace & aplikasi" },
  "Contents Strategy": { I: Clapperboard, c: "#16C45A", d: "Pesan & performa konten" },
  "Audience & Value": { I: UsersRound, c: "#FFD400", d: "Matrix segmen dan kebutuhan" },
  "Campaign Brief": { I: FilePenLine, c: "#FF6B8A", d: "Susun, edit, unduh Word" },
};
const ECOM_FEATURES: DigitalFeature[] = ["Shopee", "Tokopedia", "B2B Marketplace / e-Catalog", "WhatsApp Commerce", "Digital Quotation", "Kalkulator Material", "Katalog Produk Online", "AI Chatbot / Omnichannel", "Registrasi Pelanggan", "Registrasi Garansi"];

const JOURNEY: { stage: string; f: DigitalFeature[] }[] = [
  { stage: "Awareness", f: ["SEO Content", "Google Ads", "Meta Ads", "TikTok"] },
  { stage: "Consideration", f: ["Website Resmi", "Katalog Produk Online", "Kalkulator Material"] },
  { stage: "Purchase", f: ["Shopee", "Tokopedia", "B2B Marketplace / e-Catalog", "WhatsApp Commerce", "AI Chatbot / Omnichannel", "Digital Quotation"] },
  { stage: "Post-purchase", f: ["Registrasi Pelanggan", "Registrasi Garansi"] },
];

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
  const comps = all.competitors.filter((c) => !c.offRadar);
  const status = (cid: string, f: DigitalFeature): DigitalStatus => data.digital.find((d) => d.competitorId === cid && d.feature === f)?.status ?? "Not Assessed";
  const rec = (cid: string, f: DigitalFeature) => data.digital.find((d) => d.competitorId === cid && d.feature === f);
  const digitalEvents = data.events.filter((e) => e.category === "Digital & E-Commerce");
  const content = digitalEvents.filter((e) => e.eventType === "Content & Community");
  const [sub, setSub] = useState<SubTab>("Digital Presence");
  const [briefFor, setBriefFor] = useState("");

  return (
    <div className="space-y-5">
      <SectionTitle sub="Fitur 'Documented' (terdokumentasi oleh perusahaan/pihak ketiga) dibedakan dari 'Tested' (diuji independen). Followers dan views diambil dari halaman publik per tanggal snapshot dan dari file tim digital 'Digital Marketing nsbi.xlsx' (Google Drive); metrik di balik login diisi manual. Traffic, ad spend, conversion, dan ranking SEO tidak ditampilkan tanpa data terukur.">Digital Marketing & E-Commerce</SectionTitle>

      <div className="no-print flex flex-wrap gap-2 border-b border-line pb-3">
        {SUBTABS.map((t) => {
          const { I, c, d } = SUB_STYLE[t];
          const on = sub === t;
          return (
            <button
              key={t}
              onClick={() => (setBriefFor(""), setSub(t))}
              aria-pressed={on}
              className={cx("flex items-center gap-2.5 rounded-md border-2 px-3.5 py-2 text-left transition", on ? "shadow-lg" : "hover:brightness-125")}
              style={{ borderColor: on ? c : `${c}66`, background: on ? c : `${c}1A`, boxShadow: on ? `0 0 18px -4px ${c}` : undefined }}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: on ? "#050E1F" : `${c}33` }}>
                <I className="h-4 w-4" style={{ color: c }} />
              </span>
              <span>
                <span className="block text-sm font-bold leading-tight" style={{ color: on ? "#050E1F" : c }}>{t}</span>
                <span className="block text-[10px] leading-tight" style={{ color: on ? "#050E1Fcc" : "#9DA2B3" }}>{d}</span>
              </span>
            </button>
          );
        })}
      </div>

      {sub === "Digital Presence" && (
        <>
          <DigitalPresence />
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

        </>
      )}

      {sub === "Audience & Value" && <AudienceMatrix onBrief={(s) => (setBriefFor(s), setSub("Campaign Brief"), window.scrollTo({ top: 0 }))} />}
      {sub === "Campaign Brief" && <BriefGenerator segment={briefFor} />}

      {sub === "Social Media" && (
        <SocialSection>
          <SocialMetricsAndKpi />
        </SocialSection>
      )}

      {sub === "E-Commerce" && (
        <>
      <Card eyebrow="Marketplace · WhatsApp · quotation · registrasi" title="E-Commerce Capability Matrix" action={<ExportBtns rows={data.digital as unknown as Record<string, unknown>[]} name="ecommerce-capabilities" />}>
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-[2px] text-xs">
            <thead>
              <tr>
                <th />
                {ECOM_FEATURES.map((f) => (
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
                  {ECOM_FEATURES.map((f) => {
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

          <AppsCard />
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

        </>
      )}

      {sub === "Contents Strategy" && (
        <>
          <ContentStrategySection />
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
        </>
      )}
    </div>
  );
}

function AppsCard() {
  const { data, open } = useStore();
  const name = useCompetitorName();
  const apps = latest(data.social).filter((r) => r.platform === "Aplikasi");
  return (
    <Card eyebrow="Google Play · snapshot publik" title="Aplikasi Pelanggan & Aplikator">
      <DataTable
        rows={apps as unknown as Record<string, unknown>[]}
        dense
        onRow={(r) => open({ kind: "record", title: `${name(String(r.competitorId))} · ${String(r.account ?? "Aplikasi")}`, record: r as unknown as AnyRecord, dataset: "social" })}
        empty={<Empty hint="Belum ada aplikasi yang tercatat." />}
        cols={[
          { key: "competitorId", label: "Perusahaan", render: (r) => <span className="font-semibold text-ink">{name(String(r.competitorId))}</span> },
          { key: "account", label: "Aplikasi", render: (r) => String(r.account ?? "—") },
          { key: "presence", label: "Status" },
          { key: "downloads", label: "Unduhan", render: (r) => <span className="num">{r.downloads == null ? "n.a." : String(r.downloads)}</span> },
          { key: "rating", label: "Rating", render: (r) => <span className="num">{r.rating == null ? "n.a." : String(r.rating).replace(".", ",")}</span> },
          { key: "snapshotDate", label: "Snapshot", render: (r) => <span className="num">{fmtDate(String(r.snapshotDate))}</span> },
        ]}
      />
      <p className="mt-2 text-[11px] text-dim">Unduhan = rentang yang ditampilkan Google Play (mis. 10K+), bukan pengguna aktif. Transaksi dan GMV tidak tersedia secara publik.</p>
    </Card>
  );
}
