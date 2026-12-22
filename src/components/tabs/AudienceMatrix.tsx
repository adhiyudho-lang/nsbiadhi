"use client";
import { ExternalLink, FileText } from "lucide-react";
import { useState } from "react";
import { A, cellOf, messagesFor, needLabel, proof, valuesFor, type CellState, type Segment } from "@/lib/audience";
import { fmtDate } from "@/lib/logic";
import { useCompetitorName, useStore } from "@/lib/store";
import type { AnyRecord } from "@/lib/types";
import { Btn, Card, EvidenceBadge, cx } from "../ui";
import { SegmentArt } from "./SegmentArt";

const SHORT: Record<string, string> = { kencana: "Kencana", tatalogam: "Tatalogam", regional: "Regional", sarana: "Sarana", alexindo: "Alexindo" };
const STATES: Record<CellState, { label: string; d: string; c: string }> = {
  contested: { label: "Bersaing", d: "Pesaing dan BlueScope sama-sama punya pesan", c: "#3F8CFF" },
  gap: { label: "Celah BlueScope", d: "Pesaing sudah bicara, bukti publik BlueScope belum ditemukan", c: "#FF6B5E" },
  open: { label: "Peluang", d: "BlueScope punya bukti, pesan pesaing belum tercatat", c: "#16C45A" },
  none: { label: "Belum ada pesan", d: "Belum ada pesan dari siapa pun yang tercatat", c: "#8CA0C3" },
};
type Sel = { seg?: string; need?: string };

export function AudienceMatrix({ onBrief }: { onBrief: (segment: string) => void }) {
  const name = useCompetitorName();
  const [sel, setSel] = useState<Sel>({ seg: "aplikator" });
  const seg = A.segments.find((s) => s.id === sel.seg);
  const all = A.segments.flatMap((s) => A.needs.map((n) => cellOf(s, n.id))).filter((c) => c !== null);
  const states = (Object.keys(STATES) as CellState[]).map((k) => ({ k, n: all.filter((c) => c.state === k).length })).filter((x) => x.n);

  return (
    <>
      <Card eyebrow="Matrix interaktif" title="Matrix Audiens & Value Proposition">
        <p className="mb-3 text-xs text-muted">Klik sel untuk melihat buktinya, atau klik segmen dan kebutuhan untuk ringkasannya. Tanda strip berarti tidak berhubungan.</p>
        <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-2">
          {states.map(({ k, n }) => (
            <li key={k} className="flex items-start gap-2 text-xs">
              <span className="mt-0.5 h-3 w-3 shrink-0 rounded-sm" style={{ background: STATES[k].c }} />
              <span>
                <b className="text-ink">{STATES[k].label}</b> <span className="tabular-nums text-ink">({n})</span>
                <span className="block text-[11px] text-muted">{STATES[k].d}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] table-fixed border-separate border-spacing-1">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-28 bg-panel p-2 text-left align-bottom text-xs font-semibold text-muted sm:w-56">Segmen audiens</th>
                {A.needs.map((n) => {
                  const on = sel.need === n.id;
                  return (
                    <th key={n.id} scope="col" className="p-0 align-bottom">
                      <button
                        onClick={() => setSel({ need: n.id })}
                        aria-pressed={on && !sel.seg}
                        className={cx("w-full rounded-md px-2 py-2 text-left text-xs font-semibold leading-snug hover:text-cyan", on ? "text-cyan" : "text-ink")}
                      >
                        {n.label}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {A.segments.map((s) => (
                <tr key={s.id} className="h-px">
                  <th scope="row" className="sticky left-0 z-10 h-full bg-panel p-0 text-left font-normal">
                    <button
                      onClick={() => setSel({ seg: s.id })}
                      aria-pressed={sel.seg === s.id && !sel.need}
                      className="flex h-full w-full flex-col items-start gap-2 rounded-md border p-2 text-left transition sm:flex-row sm:items-center sm:gap-3"
                      style={{ borderColor: sel.seg === s.id ? s.color : "transparent", background: sel.seg === s.id ? `${s.color}1F` : undefined }}
                    >
                      <span className="shrink-0 rounded-lg p-1.5" style={{ background: `${s.color}24` }}>
                        <SegmentArt id={s.id} color={s.color} className="h-10 w-10 sm:h-12 sm:w-12" />
                      </span>
                      <span>
                        <span className="block text-[13px] font-bold leading-snug text-ink">{s.name}</span>
                        <span className="hidden text-[11px] leading-snug text-muted sm:block">{s.who}</span>
                      </span>
                    </button>
                  </th>
                  {A.needs.map((n) => {
                    const c = cellOf(s, n.id);
                    if (!c) return <td key={n.id} className="h-full rounded-md bg-card/30 text-center text-dim">–</td>;
                    const st = STATES[c.state];
                    const on = sel.seg === s.id && sel.need === n.id;
                    const near = on || (sel.seg === s.id && !sel.need) || (sel.need === n.id && !sel.seg);
                    const who = [...new Set(c.messages.map((m) => m.competitorId))];
                    return (
                      <td key={n.id} className="h-full p-0">
                        <button
                          onClick={() => setSel({ seg: s.id, need: n.id })}
                          aria-pressed={on}
                          title={st.label}
                          className="flex h-full min-h-[84px] w-full flex-col items-start justify-between gap-1.5 rounded-md border-2 p-2 text-left transition hover:brightness-125"
                          style={{ background: `${st.c}${near ? "3D" : "1F"}`, borderColor: on ? st.c : "transparent" }}
                        >
                          <span className="text-xs leading-snug text-ink">
                            {who.length ? who.map((id) => <span key={id} className="block">{SHORT[id] ?? name(id)}</span>) : <span className="text-muted">Pesaing: belum ada</span>}
                          </span>
                          {c.values.length ? (
                            <span className="rounded-sm bg-cyan px-1.5 py-0.5 text-[11px] font-bold text-bg">BlueScope</span>
                          ) : (
                            <span className="text-[11px] font-bold" style={{ color: st.c }}>{st.label}</span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[11px] text-dim">{A.note} Diperiksa {fmtDate(A.asOf)}.</p>
      </Card>
      {seg && sel.need ? <CellDetail s={seg} need={sel.need} onPick={setSel} onBrief={onBrief} /> : seg ? <SegmentDetail s={seg} onBrief={onBrief} /> : sel.need ? <NeedDetail need={sel.need} onPick={setSel} /> : null}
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

function CellDetail({ s, need, onPick, onBrief }: { s: Segment; need: string; onPick: (x: Sel) => void; onBrief: (id: string) => void }) {
  const c = cellOf(s, need);
  if (!c) return null;
  const st = STATES[c.state];
  return (
    <Card
      eyebrow={s.name}
      title={needLabel(need)}
      action={
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => onPick({ seg: s.id })}>Lihat detail segmen</Btn>
          <Btn active onClick={() => onBrief(s.id)}>
            <FileText className="h-3.5 w-3.5" /> Buat brief segmen ini
          </Btn>
        </div>
      }
    >
      <p className="mb-4 text-sm text-ink">
        <b style={{ color: st.c }}>{st.label}</b>
        <span className="block text-xs text-muted">{st.d}</span>
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h4 className="mb-2 text-sm font-bold text-ink">Pesan pesaing</h4>
          <div className="space-y-4">
            {c.messages.map((m) => <MessageItem key={m.id} m={m} />)}
            {!c.messages.length && <p className="text-xs text-muted">Belum ada pesan pesaing yang tercatat untuk kebutuhan ini.</p>}
          </div>
        </div>
        <div>
          <h4 className="mb-2 text-sm font-bold text-ink">Nilai BlueScope dan buktinya</h4>
          <div className="space-y-4">
            {c.values.map((v) => (
              <div key={v.id}>
                <div className="text-sm font-semibold text-cyan">{v.label}</div>
                <ProofList ids={v.proofs} />
              </div>
            ))}
            {!c.values.length && <p className="text-xs text-muted">Belum ditemukan bukti publik BlueScope untuk kebutuhan ini.</p>}
          </div>
        </div>
      </div>
    </Card>
  );
}

function NeedDetail({ need, onPick }: { need: string; onPick: (x: Sel) => void }) {
  const rows = A.segments.flatMap((s) => {
    const c = cellOf(s, need);
    return c ? [{ s, c }] : [];
  });
  return (
    <Card eyebrow="Kebutuhan (hipotesis)" title={needLabel(need)}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ s, c }) => (
          <button key={s.id} onClick={() => onPick({ seg: s.id, need })} className="flex items-start gap-3 rounded-md bg-card p-3 text-left hover:brightness-125">
            <SegmentArt id={s.id} color={s.color} className="h-10 w-10 shrink-0" />
            <span>
              <span className="block text-sm font-bold text-ink">{s.name}</span>
              <span className="block text-xs font-semibold" style={{ color: STATES[c.state].c }}>{STATES[c.state].label}</span>
              {c.messages.map((m) => <span key={m.id} className="mt-1 block text-xs text-muted">{m.text}</span>)}
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}
