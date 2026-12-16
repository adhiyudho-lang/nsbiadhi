// Business logic — pure functions, reproducible from stored source data.
import { W_CONF, W_EVID, W_IMPACT } from "./constants";
import type {
  AnyRecord,
  CompetitorEvent,
  Confidence,
  Dataset,
  Impact,
  PriceObservation,
  Recommendation,
} from "./types";

// ---------- Filters ----------
export interface Filters {
  dateFrom: string;
  dateTo: string;
  competitors: string[];
  productCategories: string[];
  regions: string[];
  intelCategories: string[];
  sourceTypes: string[];
  confidence: string[];
  novelty: string[];
  impact: string[];
  priority: string[];
  evidence: string[];
}

export const EMPTY_FILTERS: Filters = {
  dateFrom: "",
  dateTo: "",
  competitors: [],
  productCategories: [],
  regions: [],
  intelCategories: [],
  sourceTypes: [],
  confidence: [],
  novelty: [],
  impact: [],
  priority: [],
  evidence: [],
};

export const activeFilterCount = (f: Filters) =>
  (f.dateFrom ? 1 : 0) +
  (f.dateTo ? 1 : 0) +
  (Object.keys(f) as (keyof Filters)[]).reduce((n, k) => n + (Array.isArray(f[k]) && (f[k] as string[]).length ? 1 : 0), 0);

const inList = (sel: string[], v: unknown) => !sel.length || (v != null && v !== "" && sel.includes(String(v)));

/** Generic filter: a criterion only applies to records that have the field in their schema. */
export function applyFilters<T extends AnyRecord>(rows: T[], f: Filters): T[] {
  return rows.filter((r) => {
    if ("competitorId" in r && !inList(f.competitors, r.competitorId)) return false;
    if ("category" in r && !inList(f.intelCategories, r.category)) return false;
    if (f.productCategories.length && "productCategory" in r && !inList(f.productCategories, r.productCategory)) return false;
    if ("sourceType" in r && !inList(f.sourceTypes, r.sourceType)) return false;
    if ("confidence" in r && !inList(f.confidence, r.confidence)) return false;
    if ("novelty" in r && !inList(f.novelty, r.novelty)) return false;
    if ("businessImpact" in r && !inList(f.impact, r.businessImpact)) return false;
    if ("priority" in r && !inList(f.priority, r.priority)) return false;
    if ("evidenceStatus" in r && !inList(f.evidence, r.evidenceStatus)) return false;
    if (f.regions.length && "regions" in r) {
      const rg = (r.regions as string[]) ?? [];
      if (!rg.includes("nasional") && !rg.some((x) => f.regions.includes(x))) return false;
    }
    if ((f.dateFrom || f.dateTo) && ("eventDate" in r || "publicationDate" in r)) {
      const d = String(r.eventDate || r.publicationDate || "");
      if (!d) return false;
      if (f.dateFrom && d.slice(0, f.dateFrom.length) < f.dateFrom.slice(0, d.length)) return false;
      if (f.dateTo && d.slice(0, f.dateTo.length) > f.dateTo.slice(0, d.length)) return false;
    }
    return true;
  });
}

export function filterDataset(d: Dataset, f: Filters): Dataset {
  return {
    ...d,
    events: applyFilters(d.events as unknown as AnyRecord[], f) as unknown as Dataset["events"],
    products: applyFilters(d.products as unknown as AnyRecord[], f) as unknown as Dataset["products"],
    prices: applyFilters(d.prices as unknown as AnyRecord[], f) as unknown as Dataset["prices"],
    promotions: applyFilters(d.promotions as unknown as AnyRecord[], f) as unknown as Dataset["promotions"],
    locations: applyFilters(d.locations as unknown as AnyRecord[], f) as unknown as Dataset["locations"],
    digital: applyFilters(d.digital as unknown as AnyRecord[], f) as unknown as Dataset["digital"],
    social: d.social.filter((r) => !f.competitors.length || f.competitors.includes(r.competitorId)),
    recommendations: d.recommendations.filter(
      (r) => (!f.priority.length || f.priority.includes(r.priority)) && (!f.impact.length || f.impact.includes(r.impact)),
    ),
  };
}

// ---------- Scoring ----------
/** Evidence-weighted severity of a record: impact (1–3) × confidence (0.4–1) × evidence (0.2–1). Max 3. */
export function recordScore(r: { businessImpact?: Impact; confidence?: Confidence; evidenceStatus?: string }) {
  return (
    (W_IMPACT[r.businessImpact ?? "Low"] ?? 1) *
    (W_CONF[r.confidence ?? "Rendah"] ?? 0.4) *
    (W_EVID[r.evidenceStatus ?? "Unverified"] ?? 0.2)
  );
}

/** Competitive Pressure Index 0–100 = Σ score / (3 × n) × 100 — average evidence-weighted severity. */
export function pressureIndex(rows: { businessImpact?: Impact; confidence?: Confidence; evidenceStatus?: string }[]) {
  if (!rows.length) return null;
  const s = rows.reduce((a, r) => a + recordScore(r), 0);
  return Math.round((s / (3 * rows.length)) * 100);
}

export function pressureLabel(v: number | null) {
  if (v == null) return { label: "Insufficient Data", tone: "muted" as const };
  if (v >= 70) return { label: "Tekanan Sangat Tinggi", tone: "critical" as const };
  if (v >= 50) return { label: "Tekanan Tinggi", tone: "serious" as const };
  if (v >= 30) return { label: "Tekanan Moderat", tone: "warning" as const };
  return { label: "Tekanan Rendah", tone: "good" as const };
}

export function rankEvents(ev: CompetitorEvent[]) {
  return [...ev].sort((a, b) => recordScore(b) - recordScore(a) || (b.eventDate || "").localeCompare(a.eventDate || ""));
}

export interface ScoredRec extends Recommendation {
  score: number;
  triggers: CompetitorEvent[];
  verifiedBasis: boolean;
}

const P_W = { P1: 1.5, P2: 1, P3: 0.6 } as const;

/** Dynamically prioritises recommendations from the (filtered) competitor events that trigger them. */
export function scoreRecommendations(recs: Recommendation[], events: CompetitorEvent[]): ScoredRec[] {
  const byId = new Map(events.map((e) => [e.id, e]));
  return recs
    .map((r) => {
      const triggers = r.triggerEventIds.map((id) => byId.get(id)).filter(Boolean) as CompetitorEvent[];
      const score = triggers.reduce((a, e) => a + recordScore(e), 0) * P_W[r.priority];
      return { ...r, score, triggers, verifiedBasis: triggers.some((t) => t.evidenceStatus === "Verified") };
    })
    .filter((r) => r.triggers.length)
    .sort((a, b) => b.score - a.score);
}

// ---------- Validation ----------
export interface Flag {
  level: "error" | "warn";
  msg: string;
}

export function validateRecord(r: AnyRecord): Flag[] {
  const f: Flag[] = [];
  const ev = String(r.evidenceStatus ?? "");
  const verified = ev.startsWith("Verified");
  if ("sourceUrl" in r || "evidenceStatus" in r) {
    if (!r.sourceUrl) f.push({ level: verified ? "error" : "warn", msg: verified ? "Status Verified tanpa URL sumber — tidak valid." : "URL sumber belum dilampirkan." });
    else if (!/^https?:\/\//.test(String(r.sourceUrl))) f.push({ level: "error", msg: "Format URL sumber tidak valid." });
  }
  if ("publicationDate" in r && !r.publicationDate) f.push({ level: "warn", msg: "Tanggal publikasi tidak diketahui." });
  if (verified && !r.verificationDate) f.push({ level: "error", msg: "Status Verified tanpa tanggal verifikasi." });
  if ("eventDate" in r && !r.eventDate) f.push({ level: "warn", msg: "Tanggal kejadian tidak diketahui." });
  if ("priceIdr" in r) {
    const miss = ["thicknessMm", "thicknessBasis", "coatingMass", "steelGrade"].filter((k) => r[k] == null || r[k] === "");
    if (miss.length) f.push({ level: "warn", msg: `Spesifikasi tidak lengkap: ${miss.join(", ")} — tidak dapat dibandingkan setara.` });
    if (r.vatIncluded == null) f.push({ level: "warn", msg: "Status PPN tidak diketahui." });
  }
  if ("promoType" in r && r.novelty === "New" && !r.launchDateVerified) f.push({ level: "error", msg: "Promosi ditandai 'New' tanpa tanggal peluncuran terverifikasi." });
  return f;
}

// ---------- Pricing normalisation ----------
export interface Normalized {
  perMeter?: number;
  perM2Nominal?: number;
  perM2Effective?: number;
  formula: string[];
  specKey: string;
  specComplete: boolean;
}

export function normalizePrice(p: PriceObservation): Normalized {
  const formula: string[] = [];
  let perMeter: number | undefined;
  const nomW = p.nominalWidthMm ? p.nominalWidthMm / 1000 : undefined;
  const effW = p.effectiveWidthMm ? p.effectiveWidthMm / 1000 : undefined;
  switch (p.priceBasis) {
    case "per meter lari":
      perMeter = p.priceIdr;
      formula.push(`Harga/m' = ${idr(p.priceIdr)} (harga asli per meter lari)`);
      break;
    case "per batang":
    case "per lembar":
      if (p.lengthM) {
        perMeter = p.priceIdr / p.lengthM;
        formula.push(`Harga/m' = ${idr(p.priceIdr)} ÷ ${p.lengthM} m = ${idr(perMeter)}`);
      } else formula.push(`Panjang ${p.priceBasis} tidak diketahui — tidak dapat dinormalisasi ke m'.`);
      break;
    case "per m² nominal":
      if (nomW) {
        perMeter = p.priceIdr * nomW;
        formula.push(`Harga/m' = ${idr(p.priceIdr)} × ${nomW} m (lebar nominal) = ${idr(perMeter)}`);
      }
      break;
    default:
      formula.push("Basis harga per unit — tidak dinormalisasi.");
  }
  const perM2Nominal = p.priceBasis === "per m² nominal" ? p.priceIdr : perMeter && nomW ? perMeter / nomW : undefined;
  if (perM2Nominal && p.priceBasis !== "per m² nominal") formula.push(`Harga/m² nominal = Harga/m' ÷ ${nomW} m = ${idr(perM2Nominal)}`);
  const perM2Effective = perMeter && effW ? perMeter / effW : undefined;
  if (perM2Effective) formula.push(`Harga/m² efektif (coverage) = Harga/m' ÷ ${effW} m = ${idr(perM2Effective)}`);
  else if (perMeter) formula.push("Lebar efektif tidak diketahui — harga/m² efektif tidak dihitung.");
  const specComplete = !!(p.thicknessMm && p.thicknessBasis && p.coatingMass && p.steelGrade);
  const specKey = [p.productCategory || "Kategori ?", p.thicknessMm ?? "?", p.thicknessBasis ?? "?", p.steelGrade ?? "?", p.coatingMass ?? "?"].join(" | ");
  return { perMeter, perM2Nominal, perM2Effective, formula, specKey, specComplete };
}

export function premiumPct(value?: number, bench?: number) {
  if (!value || !bench) return undefined;
  return ((value - bench) / bench) * 100;
}

// ---------- Formatting ----------
export const idr = (n?: number) =>
  n == null || Number.isNaN(n) ? "—" : "Rp " + Math.round(n).toLocaleString("id-ID");

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export function fmtDate(d?: string) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  if (!m) return y;
  const mm = BULAN[Number(m) - 1] ?? m;
  return day ? `${Number(day)} ${mm} ${y}` : `${mm} ${y}`;
}

export function sortRows<T>(rows: T[], key: keyof T | "", dir: 1 | -1): T[] {
  if (!key) return rows;
  return [...rows].sort((a, b) => {
    const x = a[key] as unknown, y = b[key] as unknown;
    if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
    return String(x ?? "").localeCompare(String(y ?? "")) * dir;
  });
}
