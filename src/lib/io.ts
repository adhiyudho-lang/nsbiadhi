// Import / export (client-side). No server, no automated collection.
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { BOOL_FIELDS, LIST_FIELDS, NUM_FIELDS, TEMPLATE_COLS } from "./data";
import type { DatasetKey } from "./types";

const flat = (v: unknown) => (Array.isArray(v) ? v.join("; ") : v ?? "");

function flatten(rows: Record<string, unknown>[]) {
  return rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, flat(v)])));
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function exportCSV(rows: Record<string, unknown>[], name: string) {
  const csv = Papa.unparse(flatten(rows));
  download(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), `${name}.csv`);
}

export function exportXLSX(sheets: Record<string, Record<string, unknown>[]>, name: string) {
  const wb = XLSX.utils.book_new();
  for (const [sheet, rows] of Object.entries(sheets)) {
    const ws = XLSX.utils.json_to_sheet(rows.length ? flatten(rows) : [{ info: "Insufficient Verified Data" }]);
    XLSX.utils.book_append_sheet(wb, ws, sheet.slice(0, 31));
  }
  XLSX.writeFile(wb, `${name}.xlsx`);
}

export function exportJSON(data: unknown, name: string) {
  download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `${name}.json`);
}

export function downloadTemplate(key: DatasetKey) {
  const csv = Papa.unparse({ fields: TEMPLATE_COLS[key], data: [] });
  download(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), `template-${key}.csv`);
}

/** Accepts 0.75 · 1,250.5 · 1.250,5 (ID) · 90.000 (ID thousands) · Rp 90.000 */
export function parseNumber(raw: string): number | undefined {
  let t = raw.replace(/[^\d.,-]/g, "");
  if (!t) return undefined;
  if (t.includes(",") && t.includes(".")) t = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else if (t.includes(",")) t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isNaN(n) ? undefined : n;
}

function coerce(row: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k0, v] of Object.entries(row)) {
    const k = k0.trim();
    if (!k || v === "" || v == null) continue;
    if (LIST_FIELDS.has(k)) out[k] = Array.isArray(v) ? v : String(v).split(/[;,]/).map((s) => s.trim()).filter(Boolean);
    else if (NUM_FIELDS.has(k)) {
      const n = typeof v === "number" ? v : parseNumber(String(v));
      if (n != null) out[k] = n;
    } else if (BOOL_FIELDS.has(k)) out[k] = ["true", "ya", "yes", "1", "y"].includes(String(v).toLowerCase());
    else out[k] = typeof v === "string" ? v.trim() : v;
  }
  return out;
}

export async function parseFile(file: File): Promise<Record<string, unknown>[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".json")) {
    const j = JSON.parse(await file.text());
    return (Array.isArray(j) ? j : [j]).map(coerce);
  }
  if (name.endsWith(".csv")) {
    const res = Papa.parse<Record<string, unknown>>(await file.text(), { header: true, skipEmptyLines: true });
    if (res.errors.length) throw new Error(res.errors.slice(0, 3).map((e) => `Baris ${e.row}: ${e.message}`).join("; "));
    return res.data.map(coerce);
  }
  if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
    const wb = XLSX.read(await file.arrayBuffer());
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" }).map(coerce);
  }
  throw new Error("Format tidak didukung. Gunakan CSV, Excel (.xlsx) atau JSON.");
}

/** Assign IDs where missing and report rows lacking required fields. */
export function prepareImport(key: DatasetKey, rows: Record<string, unknown>[]) {
  const required: Partial<Record<DatasetKey, string[]>> = {
    events: ["competitorId", "title", "category", "evidenceStatus"],
    prices: ["competitorId", "productName", "priceIdr", "priceBasis", "evidenceStatus"],
    promotions: ["competitorId", "brand", "offer", "evidenceStatus"],
    locations: ["competitorId", "name", "address", "city", "evidenceStatus"],
    products: ["competitorId", "name", "productCategory"],
    digital: ["competitorId", "feature", "status"],
    social: ["competitorId", "platform", "presence", "snapshotDate"],
    competitors: ["id", "name"],
    recommendations: ["id", "title", "priority"],
    reports: ["id", "label"],
    sources: ["id", "name"],
  };
  const prefix = key.slice(0, 3).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  const errors: string[] = [];
  const ok = rows
    .map((r, i) => {
      const miss = (required[key] ?? []).filter((c) => r[c] == null || r[c] === "");
      if (miss.length) {
        errors.push(`Baris ${i + 2}: kolom wajib kosong — ${miss.join(", ")}`);
        return null;
      }
      return { ...r, id: r.id ?? `${prefix}-${stamp}-${i + 1}` };
    })
    .filter(Boolean) as Record<string, unknown>[];
  return { ok, errors };
}
