// Data layer: static JSON (published with the site) + optional local overlay (browser imports / edits).
import meta from "../../data/meta.json";
import competitors from "../../data/competitors.json";
import events from "../../data/events.json";
import products from "../../data/products.json";
import prices from "../../data/prices.json";
import promotions from "../../data/promotions.json";
import locations from "../../data/locations.json";
import digital from "../../data/digital.json";
import social from "../../data/social.json";
import recommendations from "../../data/recommendations.json";
import reports from "../../data/reports.json";
import sources from "../../data/sources.json";
import type { Dataset, DatasetKey } from "./types";

export const BASE: Dataset = {
  meta,
  competitors,
  events,
  products,
  prices,
  promotions,
  locations,
  digital,
  social,
  recommendations,
  reports,
  sources,
} as unknown as Dataset;

export const DATASET_KEYS: DatasetKey[] = [
  "competitors",
  "events",
  "products",
  "prices",
  "promotions",
  "locations",
  "digital",
  "social",
  "recommendations",
  "reports",
  "sources",
];

export const DATASET_LABEL: Record<DatasetKey, string> = {
  competitors: "Competitors",
  events: "Competitor Events",
  products: "Products & Specifications",
  prices: "Price Observations",
  promotions: "Promotions",
  locations: "Distribution & Roll Former Locations",
  digital: "Digital Capabilities",
  social: "Digital Presence & Social Metrics (snapshot)",
  recommendations: "Strategic Recommendations",
  reports: "Weekly Reports",
  sources: "Sources",
};

/** Column template per dataset (used for CSV/Excel template download & import mapping). */
const EVIDENCE_COLS = [
  "id", "competitorId", "category", "regions", "eventDate", "publicationDate", "verificationDate",
  "description", "sourceName", "sourceUrl", "sourceType", "evidenceStatus", "confidence",
  "businessImpact", "recommendedAction", "reportingWeek", "priority", "novelty", "productCategory", "notes",
];
export const TEMPLATE_COLS: Record<DatasetKey, string[]> = {
  competitors: ["id", "name", "brands", "type", "classificationStatus", "productFocus", "website", "overview", "positioning", "geographicPresence", "distributionModel", "pricingPositioning", "innovationStrategy", "strengths", "weaknesses", "threats"],
  events: ["title", "eventType", ...EVIDENCE_COLS, "imageUrl", "imageCaption"],
  products: ["id", "competitorId", "name", "productCategory", "status", "launchDate", "steelGrade", "thicknessMm", "thicknessBasis", "coatingType", "coatingMass", "profile", "nominalWidthMm", "effectiveWidthMm", "warranty", "certification", "applications", "sustainability", "differentiation", "evidenceStatus", "sourceName", "sourceUrl", "publicationDate", "verificationDate", "imageUrl", "imageCaption"],
  prices: ["productName", "distributor", "channel", "priceIdr", "priceBasis", "lengthM", "thicknessMm", "thicknessBasis", "steelGrade", "coatingMass", "nominalWidthMm", "effectiveWidthMm", "vatIncluded", "shippingIncluded", "moq", "quotationValidity", "verifiedChangePct", ...EVIDENCE_COLS],
  promotions: ["brand", "distributor", "promoType", "offer", "originalPriceIdr", "promoPriceIdr", "discountPct", "startDate", "endDate", "minPurchase", "geoRestriction", "launchDateVerified", ...EVIDENCE_COLS],
  locations: ["name", "locationType", "address", "city", "lat", "lng", "leadTime", "moq", "deliveryCost", "onlineOffline", "partnershipOpportunity", ...EVIDENCE_COLS],
  digital: ["id", "competitorId", "feature", "status", "detail", "evidenceStatus", "sourceName", "sourceUrl", "publicationDate", "verificationDate"],
  social: ["id", "competitorId", "platform", "account", "url", "presence", "snapshotDate", "metricsAccess", "followers", "posts", "totalViews", "totalLikes", "recentMedianViews", "recentSample", "lastPostAge", "engagementRatePct", "downloads", "rating", "reviews", "evidenceStatus", "sourceName", "sourceUrl", "notes"],
  recommendations: ["id", "title", "trigger", "triggerEventIds", "implication", "action", "rationale", "priority", "owner", "targetDate", "status", "expectedOutcome", "opportunityArea", "impact", "probability", "urgency", "confidence"],
  reports: ["id", "label", "periodStart", "periodEnd", "type", "status", "summary", "themes"],
  sources: ["id", "name", "url", "sourceType", "publicationDate", "accessedDate", "note"],
};

export const LIST_FIELDS = new Set(["regions", "brands", "productFocus", "strengths", "weaknesses", "threats", "triggerEventIds", "themes"]);
export const NUM_FIELDS = new Set(["priceIdr", "lengthM", "thicknessMm", "nominalWidthMm", "effectiveWidthMm", "verifiedChangePct", "originalPriceIdr", "promoPriceIdr", "discountPct", "lat", "lng", "followers", "posts", "totalViews", "totalLikes", "recentMedianViews", "recentSample", "engagementRatePct", "rating", "reviews"]);
export const BOOL_FIELDS = new Set(["vatIncluded", "shippingIncluded", "launchDateVerified"]);

const LS_KEY = "nsbi-mi-overlay-v1";

export interface Overlay {
  updatedAt?: string;
  note?: string;
  records: Partial<Record<DatasetKey, Record<string, unknown>[]>>;
}

export function loadOverlay(): Overlay {
  if (typeof window === "undefined") return { records: {} };
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Overlay) : { records: {} };
  } catch {
    return { records: {} };
  }
}

export function saveOverlay(o: Overlay) {
  window.localStorage.setItem(LS_KEY, JSON.stringify(o));
}

export function clearOverlay() {
  window.localStorage.removeItem(LS_KEY);
}

/** Merge overlay into base by id (overlay wins). */
export function mergeDataset(base: Dataset, o: Overlay): Dataset {
  const out = { ...base, meta: { ...base.meta } } as Dataset;
  for (const k of DATASET_KEYS) {
    const extra = o.records[k];
    if (!extra?.length) continue;
    const map = new Map<string, unknown>((base[k] as { id: string }[]).map((r) => [r.id, r]));
    for (const r of extra) map.set(String((r as { id: string }).id), { ...(map.get(String((r as { id: string }).id)) as object), ...r });
    (out as unknown as Record<string, unknown>)[k] = [...map.values()];
  }
  // Competitors marked offRadar keep their profile (tab Profil) but leave every other view.
  const off = new Set(out.competitors.filter((c) => c.offRadar).map((c) => c.id));
  if (off.size) {
    for (const k of DATASET_KEYS) {
      const rows = (out as unknown as Record<string, unknown>)[k];
      if (k === "competitors" || !Array.isArray(rows)) continue;
      (out as unknown as Record<string, unknown>)[k] = rows.filter((r) => !off.has((r as { competitorId?: string }).competitorId ?? ""));
    }
  }
  if (o.updatedAt) {
    out.meta.lastSuccessfulUpdate = o.updatedAt;
    out.meta.updateNote = o.note ?? "Data lokal (impor/edit di browser ini) — belum dipublikasikan ke repositori.";
  }
  return out;
}
