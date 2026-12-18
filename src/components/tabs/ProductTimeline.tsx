"use client";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import { fmtDate } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord, CompetitorEvent } from "@/lib/types";
import { Btn, EvidenceBadge, Pill, cx } from "../ui";

const PALETTE = ["#00A3C4", "#E76624", "#338CED", "#1AA88F", "#C463D6", "#D9A441", "#8A93A6", "#F05252"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Image hotlinked from the source page; never stored in the repo. Falls back to a placeholder when blocked. */
export function SourceImage({ src, alt, caption, href, className }: { src?: string; alt: string; caption?: string; href?: string; className?: string }) {
  const [bad, setBad] = useState(false);
  if (!src) return null;
  return (
    <figure className={cx("overflow-hidden rounded-sm border border-line bg-bg", className)}>
      {bad ? (
        <div className="flex aspect-video items-center justify-center gap-2 text-xs text-dim">
          <ImageOff className="h-4 w-4" /> Gambar sumber tidak dapat dimuat
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} className="aspect-video w-full object-cover" />
      )}
      {(caption || href) && (
        <figcaption className="px-2 py-1 text-[10px] leading-snug text-dim">
          {caption}{" "}
          {href && (
            <a href={href} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-cyan hover:underline">
              Sumber →
            </a>
          )}
        </figcaption>
      )}
    </figure>
  );
}

export function ProductTimeline({ events }: { events: CompetitorEvent[] }) {
  const { open } = useStore();
  const name = useCompetitorName();
  const dated = events.filter((e) => /^\d{4}-\d{2}/.test(e.eventDate || ""));
  const undated = events.filter((e) => !/^\d{4}-\d{2}/.test(e.eventDate || ""));
  const years = [...new Set(dated.map((e) => e.eventDate!.slice(0, 4)))].sort().reverse();
  const [yearSel, setYearSel] = useState<string>("");
  const year = years.includes(yearSel) ? yearSel : years[0];
  const comps = [...new Set(events.map((e) => e.competitorId))];
  const color = (cid: string) => PALETTE[comps.indexOf(cid) % PALETTE.length];
  const inYear = dated.filter((e) => e.eventDate!.startsWith(year ?? "")).sort((a, b) => (a.eventDate || "").localeCompare(b.eventDate || ""));
  const byMonth = MONTHS.map((_, i) => inYear.filter((e) => Number(e.eventDate!.slice(5, 7)) === i + 1));
  const cols = byMonth.map((xs) => (xs.length ? "minmax(200px,1fr)" : "44px")).join(" ");
  const minW = byMonth.reduce((a, xs) => a + (xs.length ? 200 : 44) + 6, 0);
  const go = (e: CompetitorEvent) => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" });
  const yearsCount = (y: string) => dated.filter((e) => e.eventDate!.startsWith(y)).length;

  return (
    <div>
      <div className="no-print mb-3 flex flex-wrap items-center gap-2">
        {years.map((y) => (
          <Btn key={y} active={y === year} onClick={() => setYearSel(y)}>
            {y} <span className="num text-dim">· {yearsCount(y)}</span>
          </Btn>
        ))}
        <span className="ml-auto flex flex-wrap gap-3 text-[11px] text-muted">
          {comps.map((c) => (
            <span key={c} className="flex items-center gap-1">
              <i className="inline-block h-2 w-2 rounded-full" style={{ background: color(c) }} /> {name(c)}
            </span>
          ))}
        </span>
      </div>

      <div className="scroll-thin overflow-x-auto pb-2">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: cols, minWidth: minW }}>
          {MONTHS.map((m, i) => (
            <div key={m} className={cx("rounded-t-sm border-b-2 px-1 py-1 text-center text-[11px] font-semibold", byMonth[i].length ? "border-cyan bg-cyan/10 text-cyan" : "border-line text-dim")}>
              {m}
              {byMonth[i].length > 0 && <span className="num ml-1 text-[10px] text-muted">({byMonth[i].length})</span>}
            </div>
          ))}
          {byMonth.map((xs, i) => (
            <div key={i} className={cx("min-h-[120px] space-y-2 rounded-b-sm pt-1", !xs.length && "bg-card/20")}>
              {xs.map((e) => (
                <button key={e.id} onClick={() => go(e)} className="block w-full overflow-hidden rounded-sm border border-line bg-card/60 text-left hover:border-cyan/60" style={{ borderLeft: `3px solid ${color(e.competitorId)}` }}>
                  {e.imageUrl && <SourceImage src={e.imageUrl} alt={e.title} className="rounded-none border-0 border-b" />}
                  <div className="p-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="num text-[10px] text-cyan">{e.eventDate!.length > 7 ? fmtDate(e.eventDate!) : `${MONTHS[i]} ${year}`}</span>
                      <Pill v={e.novelty === "New" ? "Baru" : "Existing"} />
                    </div>
                    <div className="mt-1 line-clamp-3 text-xs font-semibold leading-snug text-ink">{e.title}</div>
                    <div className="mt-1 text-[10px] text-muted">{name(e.competitorId)}</div>
                    <div className="mt-1.5">
                      <EvidenceBadge s={e.evidenceStatus} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {undated.length > 0 && (
        <div className="mt-3 rounded-sm border border-dashed border-line p-2.5">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-warn">Tanggal belum diverifikasi ({undated.length})</div>
          <div className="flex flex-wrap gap-2">
            {undated.map((e) => (
              <button key={e.id} onClick={() => go(e)} className="rounded-sm border border-line bg-card/50 px-2 py-1 text-left text-xs text-ink hover:border-cyan/60" style={{ borderLeft: `3px solid ${color(e.competitorId)}` }}>
                {e.title} <span className="text-muted">· {name(e.competitorId)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="mt-2 text-[11px] text-dim">Kolom bulan kosong diciutkan. Gambar dimuat langsung dari situs sumber (tidak disalin) dan bisa hilang bila sumber mengubahnya. Tanggal = tanggal event/pengumuman, bukan tanggal tersedia di pasar.</p>
    </div>
  );
}
