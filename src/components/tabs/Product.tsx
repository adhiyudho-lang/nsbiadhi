"use client";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { PRODUCT_CATEGORIES } from "@/lib/constants";
import { fmtDate, rankEvents, recordScore } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, Product as P } from "@/lib/types";
import { BarList } from "../charts";
import { Btn, Card, DataTable, Empty, EvidenceBadge, ExportBtns, Pill, SectionTitle, Tag } from "../ui";

const SPEC: { k: keyof P; l: string }[] = [
  { k: "steelGrade", l: "Grade" },
  { k: "thicknessMm", l: "Tebal (mm)" },
  { k: "thicknessBasis", l: "BMT/TCT" },
  { k: "coatingType", l: "Coating" },
  { k: "coatingMass", l: "Coating mass" },
  { k: "profile", l: "Profil" },
  { k: "effectiveWidthMm", l: "Lebar efektif" },
  { k: "warranty", l: "Garansi" },
  { k: "certification", l: "SNI / Sertifikasi" },
  { k: "applications", l: "Aplikasi" },
  { k: "sustainability", l: "Sustainability" },
  { k: "differentiation", l: "Diferensiasi" },
];

export function ProductTab() {
  const { data, open } = useStore();
  const name = useCompetitorName();
  const [cat, setCat] = useState<string>("");
  const products = data.products.filter((p) => !cat || p.productCategory === cat);
  const events = data.events.filter((e) => e.category === "Product & Innovation" && (!cat || e.productCategory === cat));
  const spotlight = products.filter((p) => p.status === "Baru Diluncurkan" || p.status === "Diumumkan");
  const threat = PRODUCT_CATEGORIES.map((c) => ({ label: c, key: c, value: Number(events.filter((e) => e.productCategory === c).reduce((a, e) => a + recordScore(e), 0).toFixed(2)) })).filter((x) => x.value > 0);

  return (
    <div className="space-y-5">
      <SectionTitle sub="Pertanyaan #5: inovasi produk mana yang mengancam posisi BlueScope? Produk baru dibedakan dari produk existing yang sedang dipromosikan.">Product & Innovation</SectionTitle>
      <div className="no-print flex flex-wrap gap-2">
        <Btn active={!cat} onClick={() => setCat("")}>Semua kategori</Btn>
        {PRODUCT_CATEGORIES.map((c) => (
          <Btn key={c} active={cat === c} onClick={() => setCat(c)}>
            {c}
          </Btn>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Card eyebrow="Spotlight" title="New Product Spotlight">
          {!spotlight.length ? (
            <Empty hint="Belum ada produk baru/diumumkan dengan tanggal terverifikasi pada kategori ini." />
          ) : (
            <div className="space-y-3">
              {spotlight.map((p) => (
                <button key={p.id} onClick={() => open({ kind: "record", title: p.name, record: p as unknown as AnyRecord, dataset: "products" })} className="flex w-full items-start gap-3 rounded-md border border-cyan/30 bg-cyan/5 p-4 text-left hover:border-cyan">
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-cyan" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-ink">{p.name}</span>
                      <Tag>{p.status}</Tag>
                      <EvidenceBadge s={p.evidenceStatus} />
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      {name(p.competitorId)} · {p.productCategory} · Peluncuran: {p.launchDate ?? "—"}
                    </div>
                    {p.differentiation && <div className="mt-1.5 text-sm text-ink/90">{p.differentiation}</div>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>
        <Card eyebrow="Penilaian ancaman" title="Innovation Threat Assessment">
          {!threat.length ? <Empty /> : <BarList items={threat} color="#E76624" unit="skor" onClick={(c) => setCat(c)} />}
          <p className="mt-3 text-[11px] text-dim">Skor = Σ (impact × confidence × bobot bukti) dari event produk per kategori.</p>
        </Card>
      </div>

      <Card eyebrow="Kronologi" title="Product Innovation Timeline">
        {!events.length ? (
          <Empty />
        ) : (
          <div className="scroll-thin flex gap-3 overflow-x-auto pb-2">
            {rankEvents(events)
              .sort((a, b) => (b.eventDate || "").localeCompare(a.eventDate || ""))
              .map((e) => (
                <button key={e.id} onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="w-64 shrink-0 rounded-md border border-line bg-card/60 p-3 text-left hover:border-cyan/60">
                  <div className="flex items-center justify-between">
                    <span className="num text-xs text-cyan">{e.eventDate ? fmtDate(e.eventDate) : "Tanggal belum diverifikasi"}</span>
                    <Pill v={e.novelty === "New" ? "Baru" : "Existing"} />
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-ink">{e.title}</div>
                  <div className="mt-1 text-xs text-muted">{name(e.competitorId)}</div>
                  <div className="mt-2">
                    <EvidenceBadge s={e.evidenceStatus} />
                  </div>
                </button>
              ))}
          </div>
        )}
      </Card>

      <Card eyebrow="Spesifikasi teknis" title="Competitor Product Comparison Matrix" action={<ExportBtns rows={products as unknown as Record<string, unknown>[]} name="product-matrix" />}>
        <DataTable
          rows={products as unknown as Record<string, unknown>[]}
          dense
          onRow={(r) => open({ kind: "record", title: String(r.name), record: r as AnyRecord, dataset: "products" })}
          cols={[
            { key: "competitorId", label: "Brand", render: (r) => <span className="font-semibold">{name(r.competitorId as string)}</span> },
            { key: "name", label: "Produk", render: (r) => <span className="font-semibold text-ink">{String(r.name)}</span> },
            { key: "productCategory", label: "Kategori", render: (r) => <span className="text-xs text-muted">{String(r.productCategory)}</span> },
            { key: "status", label: "Status", render: (r) => <Tag>{String(r.status)}</Tag> },
            ...SPEC.map((s) => ({
              key: s.k as string,
              label: s.l,
              render: (r: Record<string, unknown>) => (r[s.k] == null || r[s.k] === "" ? <span className="text-dim" title="Spesifikasi belum tersedia">n/a</span> : <span className="text-xs">{String(r[s.k])}</span>),
            })),
            { key: "evidenceStatus", label: "Bukti", render: (r) => <EvidenceBadge s={r.evidenceStatus as string} /> },
          ]}
        />
        <p className="mt-2 text-[11px] text-dim">n/a = spesifikasi belum diverifikasi. BMT (Base Metal Thickness) dan TCT (Total Coated Thickness) tidak boleh dibandingkan langsung.</p>
      </Card>
    </div>
  );
}
