"use client";
import { ArrowDown, ArrowUp, ChevronsUpDown, Database, ExternalLink, FileSpreadsheet, FileText, Info } from "lucide-react";
import { useState, type ReactNode } from "react";
import { EVIDENCE_DESC } from "@/lib/constants";
import { sortRows } from "@/lib/logic";
import { exportCSV, exportXLSX } from "@/lib/io";
import type { EvidenceStatus } from "@/lib/types";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ children, className, title, eyebrow, action, glow }: { children: ReactNode; className?: string; title?: ReactNode; eyebrow?: ReactNode; action?: ReactNode; glow?: boolean }) {
  return (
    <section className={cx("print-break rounded-md border border-line bg-panel/80 p-4 md:p-5", glow && "glow", className)}>
      {(title || eyebrow || action) && (
        <header className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
            {title && <h3 className="text-[15px] font-bold text-ink">{title}</h3>}
          </div>
          {action && <div className="no-print flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

const EV_STYLE: Record<string, string> = {
  Verified: "bg-good/15 text-good border-good/40",
  "Verified Public Listing": "bg-good/15 text-good border-good/40",
  "Verified Quotation": "bg-good/15 text-good border-good/40",
  "Verified Transaction": "bg-good/15 text-good border-good/40",
  "Company Claim": "bg-midblue/20 text-[#8fb4ff] border-midblue/50",
  "Market Indication": "bg-warn/15 text-warn border-warn/40",
  "Historical Benchmark": "bg-[#6b7690]/20 text-[#c2c8d6] border-[#6b7690]/50",
  Unverified: "bg-[#6b7690]/10 text-muted border-[#6b7690]/40 border-dashed",
};
const EV_MARK: Record<string, string> = { Verified: "●", "Company Claim": "◆", "Market Indication": "▲", "Historical Benchmark": "■", Unverified: "○" };

export function EvidenceBadge({ s }: { s?: string }) {
  if (!s) return null;
  const mark = EV_MARK[s] ?? (s.startsWith("Verified") ? "●" : "○");
  return (
    <span title={EVIDENCE_DESC[s as EvidenceStatus] ?? s} className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold", EV_STYLE[s] ?? EV_STYLE.Unverified)}>
      <span aria-hidden>{mark}</span>
      {s}
    </span>
  );
}

const TONE: Record<string, string> = {
  High: "text-crit border-crit/40 bg-crit/10",
  Medium: "text-warn border-warn/40 bg-warn/10",
  Low: "text-good border-good/40 bg-good/10",
  P1: "text-crit border-crit/40 bg-crit/10",
  P2: "text-warn border-warn/40 bg-warn/10",
  P3: "text-muted border-line bg-card",
  Tinggi: "text-good border-good/40 bg-good/10",
  Sedang: "text-warn border-warn/40 bg-warn/10",
  Rendah: "text-muted border-line bg-card",
};
export function Pill({ v, prefix }: { v?: string; prefix?: string }) {
  if (!v) return <span className="text-dim">—</span>;
  return (
    <span className={cx("inline-flex items-center whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold", TONE[v] ?? "border-line bg-card text-ink")}>
      {prefix && <span className="mr-1 font-normal opacity-70">{prefix}</span>}
      {v}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-sm border border-line bg-card px-1.5 py-0.5 text-[11px] text-muted">{children}</span>;
}

export function Empty({ title = "Insufficient Verified Data", hint, onAction, actionLabel }: { title?: string; hint?: ReactNode; onAction?: () => void; actionLabel?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line bg-card/40 px-4 py-8 text-center">
      <Database className="h-5 w-5 text-dim" aria-hidden />
      <div className="text-sm font-semibold text-muted">{title}</div>
      {hint && <div className="max-w-md text-xs leading-relaxed text-dim">{hint}</div>}
      {onAction && (
        <button onClick={onAction} className="no-print mt-1 rounded-sm border border-cyan/50 px-3 py-1 text-xs font-semibold text-cyan hover:bg-cyan/10">
          {actionLabel ?? "Impor data"}
        </button>
      )}
    </div>
  );
}

export function Btn({ children, onClick, title, active, className }: { children: ReactNode; onClick?: () => void; title?: string; active?: boolean; className?: string }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-semibold transition-colors",
        active ? "border-cyan bg-cyan/15 text-cyan" : "border-line bg-card text-muted hover:border-cyan/50 hover:text-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ExportBtns({ rows, name }: { rows: Record<string, unknown>[]; name: string }) {
  return (
    <>
      <Btn title="Ekspor CSV" onClick={() => exportCSV(rows, name)}>
        <FileText className="h-3.5 w-3.5" /> CSV
      </Btn>
      <Btn title="Ekspor Excel" onClick={() => exportXLSX({ [name]: rows }, name)}>
        <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
      </Btn>
    </>
  );
}

export function SourceLink({ url, name }: { url?: string; name?: string }) {
  if (!url)
    return (
      <span className="inline-flex items-center gap-1 text-xs text-dim" title="URL sumber belum dilampirkan">
        <Info className="h-3 w-3" /> {name || "Sumber belum dilampirkan"}
      </span>
    );
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-cyan hover:underline">
      {name || new URL(url).hostname} <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export interface Col<T> {
  key: keyof T | string;
  label: string;
  render?: (r: T) => ReactNode;
  sortable?: boolean;
  className?: string;
}

export function DataTable<T extends Record<string, unknown>>({ rows, cols, onRow, empty, dense }: { rows: T[]; cols: Col<T>[]; onRow?: (r: T) => void; empty?: ReactNode; dense?: boolean }) {
  const [sk, setSk] = useState<string>("");
  const [dir, setDir] = useState<1 | -1>(1);
  if (!rows.length) return <>{empty ?? <Empty />}</>;
  const sorted = sortRows(rows, sk as keyof T, dir);
  return (
    <div className="scroll-thin overflow-x-auto rounded-sm border border-line">
      <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
        <thead className="bg-dark/70">
          <tr>
            {cols.map((c) => (
              <th key={String(c.key)} className={cx("whitespace-nowrap border-b border-line px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-ink/90", c.className)}>
                {c.sortable !== false ? (
                  <button
                    className="inline-flex items-center gap-1 hover:text-cyan"
                    onClick={() => {
                      if (sk === c.key) setDir(dir === 1 ? -1 : 1);
                      else {
                        setSk(String(c.key));
                        setDir(1);
                      }
                    }}
                  >
                    {c.label}
                    {sk === c.key ? dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ChevronsUpDown className="h-3 w-3 opacity-40" />}
                  </button>
                ) : (
                  c.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => (
            <tr key={String(r.id ?? i)} onClick={onRow ? () => onRow(r) : undefined} className={cx("border-b border-line/60 odd:bg-card/30", onRow && "cursor-pointer hover:bg-cyan/5")}>
              {cols.map((c) => (
                <td key={String(c.key)} className={cx("px-3 align-top", dense ? "py-1.5" : "py-2.5", c.className)}>
                  {c.render ? c.render(r) : String((r[c.key as keyof T] as unknown) ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KPI({ label, value, sub, onClick, tone }: { label: string; value: ReactNode; sub?: ReactNode; onClick?: () => void; tone?: "crit" | "warn" | "good" | "cyan" }) {
  const t = { crit: "text-crit", warn: "text-warn", good: "text-good", cyan: "text-cyan" }[tone ?? "cyan"];
  return (
    <button onClick={onClick} className="print-break group flex flex-col items-start rounded-md border border-line bg-card/70 p-4 text-left transition hover:border-cyan/60 hover:bg-card">
      <span className="eyebrow">{label}</span>
      <span className={cx("num mt-2 text-3xl font-bold", t)}>{value}</span>
      {sub && <span className="mt-1 text-xs text-muted">{sub}</span>}
      <span className="no-print mt-2 text-[11px] text-dim group-hover:text-cyan">Lihat record →</span>
    </button>
  );
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-4 mt-2">
      <h2 className="font-head text-xl tracking-tight text-ink md:text-2xl">{children}</h2>
      {sub && <p className="mt-1 max-w-4xl text-sm text-muted">{sub}</p>}
    </div>
  );
}
