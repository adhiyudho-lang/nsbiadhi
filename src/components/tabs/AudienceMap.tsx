"use client";
import { ExternalLink, FileText, MapPinned } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { A, activeEdges, EDGES, kindOf, messagesFor, needLabel, proof, valuesFor, type Kind, type Segment } from "@/lib/audience";
import { fmtDate } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord } from "@/lib/types";
import { Btn, Card, EvidenceBadge, cx } from "../ui";

const COLS: { k: Kind; t: string; d: string }[] = [
  { k: "segment", t: "Segmen audiens", d: "Siapa yang dituju" },
  { k: "need", t: "Kebutuhan", d: "Hipotesis, perlu riset" },
  { k: "message", t: "Pesan pesaing", d: "Ada record bukti" },
  { k: "value", t: "Nilai BlueScope", d: "Bukti dari situs resmi" },
];

export function AudienceMap({ onBrief }: { onBrief: (segment: string) => void }) {
  const name = useCompetitorName();
  const [sel, setSel] = useState("aplikator");
  const box = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const [pos, setPos] = useState<Record<string, { l: number; r: number; y: number }>>({});

  const measure = useCallback(() => {
    const b = box.current?.getBoundingClientRect();
    if (!b) return;
    const p: typeof pos = {};
    nodes.current.forEach((el, id) => {
      const r = el.getBoundingClientRect();
      p[id] = { l: r.left - b.left, r: r.right - b.left, y: r.top - b.top + r.height / 2 };
    });
    setPos(p);
  }, []);
  useLayoutEffect(measure, [measure, sel]);
  useEffect(() => {
    // Node boxes also change when the language switch rewrites their text.
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    nodes.current.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [measure]);

  const active = useMemo(() => activeEdges(sel), [sel]);
  const on = useMemo(() => new Set([sel, ...active.flatMap((e) => [e.from, e.to])]), [active, sel]);
  const seg = A.segments.find((s) => s.id === sel);
  const color = seg?.color ?? "#00B4D4";
  const items: Record<Kind, { id: string; label: string; sub?: string; c?: string }[]> = {
    segment: A.segments.map((s) => ({ id: s.id, label: s.name, sub: s.who, c: s.color })),
    need: A.needs.map((n) => ({ id: n.id, label: n.label })),
    message: A.messages.map((m) => ({ id: m.id, label: m.text, sub: name(m.competitorId) })),
    value: A.values.map((v) => ({ id: v.id, label: v.label })),
  };
  const lines = (list: typeof EDGES) => [...new Map(list.map((e) => [`${e.from}>${e.to}`, e])).values()];
  const path = (from: string, to: string) => {
    const a = pos[from], b = pos[to];
    if (!a || !b) return "";
    const m = (a.r + b.l) / 2;
    return `M${a.r},${a.y} C${m},${a.y} ${m},${b.y} ${b.l},${b.y}`;
  };

  return (
    <>
      <Card
        eyebrow="Peta interaktif"
        title="Peta Audiens & Value Proposition"
        action={
          <Btn active={!sel} onClick={() => setSel("")}>
            <MapPinned className="h-3.5 w-3.5" /> Tampilkan semua
          </Btn>
        }
      >
        <p className="mb-4 text-xs text-muted">Klik kotak mana pun untuk melihat jalurnya: segmen, kebutuhan, pesan pesaing, lalu nilai yang bisa ditawarkan BlueScope.</p>
        <div ref={box} className="relative grid gap-5 lg:grid-cols-4 lg:gap-x-12 xl:gap-x-16">
          <svg className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block" aria-hidden>
            {sel && lines(EDGES).map((e) => <path key={`b${e.from}${e.to}`} d={path(e.from, e.to)} fill="none" stroke="#1c3766" strokeWidth={1} opacity={0.35} />)}
            {lines(active).map((e) => (
              <path
                key={`a${e.from}${e.to}`}
                d={path(e.from, e.to)}
                fill="none"
                stroke={sel ? color : A.segments.find((s) => s.id === e.from)?.color ?? "#3269c3"}
                strokeWidth={sel ? 2 : 1.25}
                strokeDasharray={kindOf(e.from) === "need" && kindOf(e.to) === "value" ? "5 4" : undefined}
                opacity={sel ? 0.85 : 0.5}
              />
            ))}
          </svg>
          {COLS.map((c) => (
            <div key={c.k} className="relative flex flex-col">
              <div className="mb-2">
                <div className="text-sm font-bold text-ink">{c.t}</div>
                <div className="text-[11px] text-dim">{c.d}</div>
              </div>
              <div className="flex flex-1 flex-col justify-around gap-2">
                {items[c.k].map((n) => {
                  const lit = !sel || on.has(n.id);
                  const cc = n.c ?? color;
                  const edge = n.id === sel ? cc : "#1c3766";
                  return (
                    <button
                      key={n.id}
                      ref={(el) => void (el ? nodes.current.set(n.id, el) : nodes.current.delete(n.id))}
                      onClick={() => setSel(n.id === sel ? "" : n.id)}
                      aria-pressed={n.id === sel}
                      className={cx(
                        "w-full rounded-md border-l-4 border px-3 py-2 text-left transition",
                        lit ? "bg-card" : cx("bg-card/60 hover:opacity-90", c.k === "segment" ? "opacity-65" : "opacity-35"),
                        // Small screens have no connector lines, so only the selected path stays visible.
                        !lit && c.k !== "segment" && "max-lg:hidden",
                      )}
                      style={{ borderTopColor: edge, borderRightColor: edge, borderBottomColor: edge, borderLeftColor: lit ? cc : "#1c3766", background: n.id === sel ? `${cc}26` : undefined }}
                    >
                      {c.k === "message" && <span className="block text-[11px] font-semibold text-muted">{n.sub}</span>}
                      <span className="block text-[13px] font-semibold leading-snug text-ink">{n.label}</span>
                      {c.k === "segment" && <span className="block text-[11px] leading-snug text-muted">{n.sub}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-dim">
          {A.note} Garis putus-putus: belum ada pesan pesaing yang tercatat untuk kebutuhan itu. Diperiksa {fmtDate(A.asOf)}.
        </p>
      </Card>
      {seg ? <SegmentDetail s={seg} onBrief={onBrief} /> : sel ? <NodeDetail id={sel} onPick={setSel} /> : null}
    </>
  );
}

function ProofList({ ids }: { ids: string[] }) {
  return (
    <ul className="mt-1.5 space-y-1.5">
      {ids.map((id) => {
        const p = proof(id);
        return (
          <li key={id} className="text-xs leading-relaxed text-ink/85">
            <span>{p.text}</span>
            {p.terms && <span className="text-warn"> (syarat dan ketentuan berlaku)</span>}{" "}
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 whitespace-nowrap text-cyan hover:underline">
              Sumber <ExternalLink className="h-3 w-3" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function MessageItem({ m }: { m: (typeof A.messages)[number] }) {
  const { all, open } = useStore();
  const name = useCompetitorName();
  const ev = all.events.filter((e) => m.events.includes(e.id));
  return (
    <div className="border-l-2 border-line pl-3">
      <div className="text-sm font-semibold text-ink">{name(m.competitorId)}</div>
      <div className="text-xs text-muted">{m.text}</div>
      {ev.map((e) => (
        <button key={e.id} onClick={() => open({ kind: "record", title: e.title, record: e as unknown as AnyRecord, dataset: "events" })} className="mt-1.5 flex w-full items-start justify-between gap-2 text-left text-xs text-cyan hover:underline">
          <span>{e.title}</span>
          <EvidenceBadge s={e.evidenceStatus} />
        </button>
      ))}
    </div>
  );
}

function SegmentDetail({ s, onBrief }: { s: Segment; onBrief: (id: string) => void }) {
  return (
    <Card
      eyebrow="Detail segmen"
      title={s.name}
      action={
        <Btn active onClick={() => onBrief(s.id)}>
          <FileText className="h-3.5 w-3.5" /> Buat brief segmen ini
        </Btn>
      }
    >
      <div className="rounded-md p-4" style={{ background: `${s.color}1A` }}>
        <div className="text-xs font-semibold text-muted">Usulan value proposition</div>
        <p className="mt-1 max-w-4xl text-base font-semibold leading-relaxed text-ink">{s.statement}</p>
        <p className="mt-1 text-[11px] text-dim">Usulan analis, perlu persetujuan tim brand sebelum dipakai ke publik.</p>
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-3">
        <div>
          <h4 className="mb-2 text-sm font-bold text-ink">Nilai BlueScope dan buktinya</h4>
          <div className="space-y-4">
            {valuesFor(s).map((v) => (
              <div key={v.id}>
                <div className="text-sm font-semibold text-cyan">{v.label}</div>
                <ProofList ids={v.proofs} />
              </div>
            ))}
          </div>
        </div>
        <div>
          <h4 className="mb-2 text-sm font-bold text-ink">Pesan pesaing ke segmen ini</h4>
          <div className="space-y-4">
            {messagesFor(s).map((m) => <MessageItem key={m.id} m={m} />)}
          </div>
        </div>
        <div>
          <h4 className="mb-2 text-sm font-bold text-ink">Kebutuhan (hipotesis)</h4>
          <ul className="space-y-1 text-xs text-ink/85">
            {s.needs.map((n) => <li key={n}>{needLabel(n)}</li>)}
          </ul>
          <h4 className="mb-2 mt-5 text-sm font-bold text-ink">Yang perlu ditanyakan ke pelanggan</h4>
          <ul className="space-y-1.5 text-xs text-ink/85">
            {s.validate.map((q) => <li key={q}>{q}</li>)}
          </ul>
          <h4 className="mb-2 mt-5 text-sm font-bold text-ink">Kanal yang disarankan</h4>
          <p className="text-xs text-ink/85">{s.channels.join(", ")}</p>
        </div>
      </div>
    </Card>
  );
}

function NodeDetail({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const k = kindOf(id);
  const m = A.messages.find((x) => x.id === id);
  const v = A.values.find((x) => x.id === id);
  const near = new Set(activeEdges(id).flatMap((e) => e.segments));
  const title = m?.text ?? v?.label ?? needLabel(id);
  return (
    <Card eyebrow={k === "need" ? "Kebutuhan (hipotesis)" : k === "message" ? "Pesan pesaing" : "Nilai BlueScope"} title={title}>
      {m && <MessageItem m={m} />}
      {v && <ProofList ids={v.proofs} />}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Relevan untuk segmen:</span>
        {A.segments.filter((s) => near.has(s.id)).map((s) => (
          <Btn key={s.id} onClick={() => onPick(s.id)}>{s.name}</Btn>
        ))}
      </div>
    </Card>
  );
}
