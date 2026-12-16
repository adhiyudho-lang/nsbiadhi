"use client";
import { Handshake } from "lucide-react";
import { useState } from "react";
import { REGIONS, SERIES, regionLabel } from "@/lib/constants";
import { fmtDate } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, RegionId } from "@/lib/types";
import { IndonesiaMap, regionCounts, seqColor } from "../charts";
import { Card, DataTable, Empty, EvidenceBadge, ExportBtns, SectionTitle, Tag } from "../ui";

const MAP_REGIONS = REGIONS.filter((r) => !["nasional", "lainnya"].includes(r.id));

export function ChannelTab() {
  const { data, open, goTab } = useStore();
  const name = useCompetitorName();
  const [sel, setSel] = useState<RegionId | "">("");
  // Only verified addresses are plotted (rule: never invent branches/sites).
  const verifiedLoc = data.locations.filter((l) => l.evidenceStatus === "Verified" && l.address);
  const shown = verifiedLoc.filter((l) => !sel || l.regions.includes(sel));
  const comps = [...new Set(data.locations.map((l) => l.competitorId))];
  const colorOf = (cid: string) => SERIES[Math.max(0, comps.indexOf(cid)) % SERIES.length];
  const distEvents = data.events.filter((e) => e.category === "Channel & Distribution" || ["Distribution Expansion", "Roll Former Development", "Capacity Expansion"].includes(e.eventType));
  const rollFormers = data.locations.filter((l) => l.locationType === "Roll Former");
  const matrixMax = Math.max(1, ...comps.flatMap((c) => MAP_REGIONS.map((r) => data.locations.filter((l) => l.competitorId === c && l.regions.includes(r.id)).length)));
  const opps = [...data.locations.filter((l) => l.partnershipOpportunity), ...distEvents.filter((e) => /mitra|partner/i.test(e.recommendedAction))];

  const fulfil = comps.map((c) => {
    const xs = data.locations.filter((l) => l.competitorId === c);
    const pick = (k: "leadTime" | "moq" | "deliveryCost") => [...new Set(xs.map((x) => x[k]).filter(Boolean))].join("; ") || "—";
    return { id: c, competitorId: c, n: xs.length, leadTime: pick("leadTime"), moq: pick("moq"), deliveryCost: pick("deliveryCost"), omni: [...new Set(xs.map((x) => x.onlineOffline).filter(Boolean))].join(", ") || "—" };
  });

  return (
    <div className="space-y-5">
      <SectionTitle sub="Pertanyaan #4: di mana kompetitor memperluas jaringan distribusi? Hanya alamat dan lokasi terverifikasi yang diplot; cabang, pabrik, atau kapasitas tidak pernah diasumsikan.">Channel & Distribution</SectionTitle>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card eyebrow="Interactive Indonesia Distribution Map" title={sel ? `Wilayah: ${regionLabel(sel)}` : "Kehadiran kompetitor per wilayah"} action={sel && <button onClick={() => setSel("")} className="text-xs text-cyan">Reset wilayah</button>}>
          <IndonesiaMap
            values={regionCounts(data.locations)}
            unit="lokasi"
            selected={sel}
            onSelect={(r) => setSel(r === sel ? "" : r)}
            markers={verifiedLoc.filter((l) => l.lat != null && l.lng != null).map((l) => ({ id: l.id, lat: l.lat!, lng: l.lng!, label: `${name(l.competitorId)} · ${l.name}`, color: colorOf(l.competitorId), onClick: () => open({ kind: "record", title: l.name, record: l as unknown as AnyRecord, dataset: "locations" }) }))}
          />
          {!data.locations.length && (
            <div className="mt-3">
              <Empty hint="Belum ada lokasi distributor, dealer, atau roll former terverifikasi. Impor data lokasi (alamat, kota, koordinat, URL sumber) di tab Kelola Data." onAction={() => goTab("data")} />
            </div>
          )}
        </Card>
        <Card eyebrow={sel ? regionLabel(sel) : "Semua wilayah"} title="Lokasi terverifikasi">
          {!shown.length ? (
            <Empty hint="Tidak ada lokasi terverifikasi untuk pilihan ini." />
          ) : (
            <ul className="scroll-thin max-h-[380px] space-y-2 overflow-y-auto">
              {shown.map((l) => (
                <li key={l.id}>
                  <button onClick={() => open({ kind: "record", title: l.name, record: l as unknown as AnyRecord, dataset: "locations" })} className="w-full rounded-sm border border-line bg-card/50 p-2.5 text-left hover:border-cyan/50">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(l.competitorId) }} />
                      <span className="text-sm font-semibold text-ink">{l.name}</span>
                      <Tag>{l.locationType}</Tag>
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      {name(l.competitorId)} · {l.address}, {l.city}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card eyebrow="Coverage" title="Distributor Coverage Matrix" action={<ExportBtns rows={data.locations as unknown as Record<string, unknown>[]} name="distribution-locations" />}>
        {!comps.length ? (
          <Empty />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-[2px] text-xs">
              <thead>
                <tr>
                  <th />
                  {MAP_REGIONS.map((r) => (
                    <th key={r.id} className="px-1 pb-1 text-[10px] font-semibold uppercase text-muted">
                      {r.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comps.map((c) => (
                  <tr key={c}>
                    <th className="pr-2 text-left font-semibold text-ink">{name(c)}</th>
                    {MAP_REGIONS.map((r) => {
                      const n = data.locations.filter((l) => l.competitorId === c && l.regions.includes(r.id)).length;
                      return (
                        <td key={r.id} className="num h-9 rounded-[3px] text-center font-bold text-white" style={{ background: seqColor(n, matrixMax) }}>
                          {n || ""}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card eyebrow="Ekosistem" title="Roll Former Ecosystem Map">
          <DataTable
            rows={rollFormers as unknown as Record<string, unknown>[]}
            dense
            onRow={(r) => open({ kind: "record", title: String(r.name), record: r as AnyRecord, dataset: "locations" })}
            empty={<Empty hint="Belum ada fasilitas roll former terverifikasi." />}
            cols={[
              { key: "name", label: "Roll former" },
              { key: "competitorId", label: "Afiliasi", render: (r) => name(r.competitorId as string) },
              { key: "city", label: "Kota" },
              { key: "evidenceStatus", label: "Bukti", render: (r) => <EvidenceBadge s={r.evidenceStatus as string} /> },
            ]}
          />
        </Card>
        <Card eyebrow="Kronologi" title="Distribution Expansion Timeline">
          {!distEvents.length ? (
            <Empty />
          ) : (
            <ul className="space-y-2">
              {distEvents.map((e) => (
                <li key={e.id}>
                  <button onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="w-full rounded-sm border border-line bg-card/50 p-2.5 text-left hover:border-cyan/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{e.title}</span>
                      <EvidenceBadge s={e.evidenceStatus} />
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      {name(e.competitorId)} · {e.eventDate ? fmtDate(e.eventDate) : "tanggal belum diverifikasi"} · {e.regions.length ? e.regions.map(regionLabel).join(", ") : "wilayah belum dicatat"}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card eyebrow="Fulfillment" title="Fulfillment Capability Comparison">
        <DataTable
          rows={fulfil as unknown as Record<string, unknown>[]}
          empty={<Empty hint="Lead time, MOQ, dan biaya kirim akan tampil setelah data lokasi/distributor diimpor." />}
          cols={[
            { key: "competitorId", label: "Kompetitor", render: (r) => name(r.competitorId as string) },
            { key: "n", label: "Lokasi" },
            { key: "leadTime", label: "Lead time" },
            { key: "moq", label: "MOQ" },
            { key: "deliveryCost", label: "Biaya kirim" },
            { key: "omni", label: "Online/Offline" },
          ]}
        />
      </Card>

      <Card eyebrow="Steel Solution by BlueScope" title={<span className="flex items-center gap-2"><Handshake className="h-4 w-4 text-cyan" /> Potential Fulfillment Partnership Opportunities</span>}>
        {!opps.length ? (
          <Empty />
        ) : (
          <ul className="space-y-2">
            {opps.map((o) => (
              <li key={o.id} className="rounded-sm border-l-4 border-cyan bg-card/50 p-3 text-sm">
                <div className="font-semibold text-ink">{"title" in o ? (o as { title: string }).title : (o as { name: string }).name}</div>
                <div className="mt-1 text-xs text-muted">{"partnershipOpportunity" in o && o.partnershipOpportunity ? String(o.partnershipOpportunity) : o.recommendedAction}</div>
                <div className="mt-1.5">
                  <EvidenceBadge s={o.evidenceStatus} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
