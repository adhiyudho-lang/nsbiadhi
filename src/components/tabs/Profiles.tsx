"use client";
import { useState } from "react";
import { fmtDate, pressureIndex, rankEvents } from "@/lib/logic";
import { useStore } from "@/lib/store";
import type { AnyRecord, Competitor, CompetitorType } from "@/lib/types";
import { Btn, Card, EvidenceBadge, SectionTitle, SourceLink, Tag, cx } from "../ui";

const TYPES: CompetitorType[] = ["Direct Competitor", "Downstream Manufacturer", "Roll Former", "Distributor", "Potential Partner"];
const NA = <span className="text-dim">Insufficient Verified Data</span>;

function useProfile(id: string) {
  const { all, data } = useStore();
  const c = all.competitors.find((x) => x.id === id) as Competitor;
  const ev = data.events.filter((e) => e.competitorId === id);
  return {
    c,
    ev,
    products: data.products.filter((p) => p.competitorId === id),
    promos: data.promotions.filter((p) => p.competitorId === id),
    locs: data.locations.filter((p) => p.competitorId === id),
    digital: data.digital.filter((d) => d.competitorId === id && d.status !== "Not Assessed"),
    prices: data.prices.filter((p) => p.competitorId === id),
    index: pressureIndex(ev),
  };
}

const list = (xs?: string[]) => (xs?.length ? <ul className="list-disc space-y-0.5 pl-4">{xs.map((x) => <li key={x}>{x}</li>)}</ul> : NA);

export function CompetitorProfile({ id, compact }: { id: string; compact?: boolean }) {
  const { open } = useStore();
  const p = useProfile(id);
  if (!p.c) return null;
  const rows: [string, React.ReactNode][] = [
    ["Company & brand overview", p.c.overview || (p.c.brands.length ? `Brand: ${p.c.brands.join(", ")}` : NA)],
    ["Product portfolio", p.products.length ? p.products.map((x) => x.name).join(", ") : p.c.productFocus.join(", ")],
    ["Market positioning", p.c.positioning || NA],
    ["Geographic presence", p.c.geographicPresence || (p.locs.length ? `${p.locs.length} lokasi tercatat` : NA)],
    ["Distribution model", p.c.distributionModel || NA],
    ["Pricing positioning", p.c.pricingPositioning || (p.prices.length ? `${p.prices.length} observasi harga` : NA)],
    ["Innovation strategy", p.c.innovationStrategy || (p.ev.some((e) => e.category === "Product & Innovation") ? "Lihat perkembangan produk di bawah" : NA)],
    ["Digital capabilities", p.digital.length ? p.digital.map((d) => `${d.feature} (${d.status})`).join(", ") : NA],
    ["Promotion activities", p.promos.length ? `${p.promos.length} promosi tercatat` : NA],
    ["Strengths", list(p.c.strengths)],
    ["Weaknesses", list(p.c.weaknesses)],
    ["Competitive threats to BlueScope", p.c.threats?.length ? list(p.c.threats) : p.ev.filter((e) => e.businessImpact === "High").length ? list(p.ev.filter((e) => e.businessImpact === "High").map((e) => e.title)) : NA],
  ];
  return (
    <div className={cx("space-y-4", !compact && "")}>
      <div className="flex flex-wrap items-center gap-2">
        <Tag>{p.c.type}</Tag>
        <span className="text-[11px] text-dim">Klasifikasi:</span>
        <EvidenceBadge s={p.c.classificationStatus} />
        {p.c.website && <SourceLink url={p.c.website} name="Website resmi" />}
        <span className="num ml-auto text-xs text-muted">
          Indeks tekanan: <b className="text-cyan">{p.index ?? "—"}</b>
        </span>
      </div>
      <dl className="grid gap-x-5 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-dim">{k}</dt>
            <dd className="mt-0.5 text-ink/90">{v}</dd>
          </div>
        ))}
      </dl>
      <div>
        <div className="eyebrow mb-2">Latest developments & source references</div>
        {!p.ev.length ? (
          <div className="text-sm text-dim">Belum ada perkembangan tercatat.</div>
        ) : (
          <ul className="space-y-1.5">
            {rankEvents(p.ev).map((e) => (
              <li key={e.id}>
                <button onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="flex w-full items-start justify-between gap-2 rounded-sm border border-line bg-card/40 p-2 text-left text-xs hover:border-cyan/50">
                  <span>
                    <b className="text-ink">{e.title}</b>
                    <span className="block text-dim">
                      {e.eventDate ? fmtDate(e.eventDate) : "tanggal belum diverifikasi"} · {e.sourceName}
                    </span>
                  </span>
                  <EvidenceBadge s={e.evidenceStatus} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function CompareTable({ ids }: { ids: string[] }) {
  const { all, data } = useStore();
  const cs = ids.map((id) => all.competitors.find((c) => c.id === id)!);
  const metric: [string, (id: string) => React.ReactNode][] = [
    ["Tipe", (id) => all.competitors.find((c) => c.id === id)?.type],
    ["Fokus produk", (id) => all.competitors.find((c) => c.id === id)?.productFocus.join(", ")],
    ["Event tercatat", (id) => data.events.filter((e) => e.competitorId === id).length],
    ["Event Verified", (id) => data.events.filter((e) => e.competitorId === id && e.evidenceStatus === "Verified").length],
    ["Indeks tekanan", (id) => pressureIndex(data.events.filter((e) => e.competitorId === id)) ?? "—"],
    ["Produk baru/diumumkan", (id) => data.products.filter((p) => p.competitorId === id && ["Baru Diluncurkan", "Diumumkan"].includes(p.status)).map((p) => p.name).join(", ") || "—"],
    ["Fitur digital terdokumentasi", (id) => data.digital.filter((d) => d.competitorId === id && ["Documented", "Tested"].includes(d.status)).length],
    ["Observasi harga", (id) => data.prices.filter((p) => p.competitorId === id).length],
    ["Promosi", (id) => data.promotions.filter((p) => p.competitorId === id).length],
    ["Lokasi distribusi", (id) => data.locations.filter((p) => p.competitorId === id).length],
  ];
  return (
    <div className="scroll-thin overflow-x-auto">
      <table className="w-full min-w-[600px] text-sm">
        <thead className="bg-dark/70">
          <tr>
            <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wider text-ink/80">Dimensi</th>
            {cs.map((c) => (
              <th key={c.id} className="px-3 py-2 text-left font-bold text-ink">
                {c.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metric.map(([k, f]) => (
            <tr key={k} className="border-b border-line/60 odd:bg-card/30">
              <td className="px-3 py-2 text-xs text-muted">{k}</td>
              {ids.map((id) => (
                <td key={id} className={cx("px-3 py-2 text-ink", typeof f(id) === "number" && "num")}>
                  {f(id)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProfilesTab() {
  const { all } = useStore();
  const comps = all.competitors.filter((c) => !c.isSelf);
  const [sel, setSel] = useState<string>("kencana");
  const [cmp, setCmp] = useState<string[]>(["tatalogam", "kencana"]);
  const toggle = (id: string) => setCmp((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length >= 4 ? x : [...x, id]));
  return (
    <div className="space-y-5">
      <SectionTitle sub="Profil dibangun dari record terstruktur. Kolom tanpa bukti ditandai 'Insufficient Verified Data' — tidak diisi asumsi.">Competitor Profiles</SectionTitle>
      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <Card eyebrow="Daftar" title="Kompetitor & ekosistem">
          {TYPES.map((t) => {
            const xs = comps.filter((c) => c.type === t);
            return (
              <div key={t} className="mb-3">
                <div className="eyebrow mb-1">{t}</div>
                {!xs.length ? (
                  <div className="text-xs text-dim">Belum ada</div>
                ) : (
                  xs.map((c) => (
                    <div key={c.id} className={cx("flex items-center justify-between rounded-sm px-2 py-1.5", sel === c.id ? "bg-cyan/10" : "hover:bg-card")}>
                      <button onClick={() => setSel(c.id)} className={cx("text-left text-sm", sel === c.id ? "font-bold text-cyan" : "text-ink")}>
                        {c.name}
                      </button>
                      <label className="no-print flex items-center gap-1 text-[10px] text-dim" title="Bandingkan (maks. 4)">
                        <input type="checkbox" className="accent-[#00B4D4]" checked={cmp.includes(c.id)} onChange={() => toggle(c.id)} /> banding
                      </label>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </Card>
        <Card eyebrow="Profil" title={all.competitors.find((c) => c.id === sel)?.name}>
          <CompetitorProfile id={sel} />
        </Card>
      </div>
      <Card eyebrow={`Side-by-side · ${cmp.length}/4`} title="Competitor Comparison Matrix" action={<Btn onClick={() => setCmp([])}>Kosongkan</Btn>}>
        {cmp.length < 2 ? <div className="text-sm text-muted">Pilih 2–4 kompetitor dengan centang “banding”.</div> : <CompareTable ids={cmp} />}
      </Card>
    </div>
  );
}
