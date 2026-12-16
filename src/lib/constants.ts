import type {
  Confidence,
  DigitalFeature,
  EvidenceStatus,
  Impact,
  IntelCategory,
  Priority,
  ProductCategory,
  RegionId,
  SourceType,
} from "./types";

export const TITLE = "NS BlueScope Indonesia Market Intelligence Dashboard";

export const REGIONS: { id: RegionId; label: string }[] = [
  { id: "jabodetabek", label: "Jabodetabek" },
  { id: "jabar", label: "Jawa Barat" },
  { id: "jateng", label: "Jawa Tengah & DIY" },
  { id: "jatim", label: "Jawa Timur" },
  { id: "sumatra", label: "Sumatra" },
  { id: "bali", label: "Bali" },
  { id: "kalimantan", label: "Kalimantan" },
  { id: "sulawesi", label: "Sulawesi" },
  { id: "nasional", label: "Nasional" },
  { id: "lainnya", label: "Lainnya" },
];
export const regionLabel = (r: RegionId) => REGIONS.find((x) => x.id === r)?.label ?? r;

export const INTEL_CATEGORIES: IntelCategory[] = [
  "Product & Innovation",
  "Pricing",
  "Channel & Distribution",
  "Promotion",
  "Digital & E-Commerce",
  "Corporate",
];

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "Light Gauge Steel C75 & Reng",
  "Metal Roofing / Spandek / Trimdek",
  "Stone-Coated Metal Roofing",
  "Architectural Roofing",
  "Structural Systems",
  "Coated Steel Coil (Substrat)",
  "Accessories & Insulation",
  "Multi-kategori",
];

export const SOURCE_TYPES: SourceType[] = [
  "Website Resmi",
  "Distributor",
  "Marketplace",
  "Publikasi Industri",
  "Pengumuman Publik",
  "Media Sosial",
  "Laporan Internal",
];

export const EVIDENCE: EvidenceStatus[] = [
  "Verified",
  "Company Claim",
  "Market Indication",
  "Historical Benchmark",
  "Unverified",
];

export const EVIDENCE_DESC: Record<EvidenceStatus, string> = {
  Verified: "Didukung sumber bertanggal yang dapat diakses.",
  "Company Claim": "Dipublikasikan perusahaan, belum diverifikasi independen.",
  "Market Indication": "Didukung bukti tidak lengkap atau tidak langsung.",
  "Historical Benchmark": "Referensi historis yang valid, belum tentu terkini.",
  Unverified: "Bukti belum cukup.",
};

export const CONFIDENCE: Confidence[] = ["Tinggi", "Sedang", "Rendah"];
export const IMPACTS: Impact[] = ["High", "Medium", "Low"];
export const PRIORITIES: Priority[] = ["P1", "P2", "P3"];

export const DIGITAL_FEATURES: DigitalFeature[] = [
  "Website Resmi",
  "Shopee",
  "Tokopedia",
  "B2B Marketplace / e-Catalog",
  "SEO Content",
  "Google Ads",
  "Meta Ads",
  "TikTok",
  "WhatsApp Commerce",
  "AI Chatbot / Omnichannel",
  "Katalog Produk Online",
  "Kalkulator Material",
  "Digital Quotation",
  "Registrasi Pelanggan",
  "Registrasi Garansi",
];

/** Categorical palette, validated (dataviz validator) on dark surface #0E2347 — adjacent pairs pass. Max 5, then "Lainnya". */
export const SERIES = ["#00A3C4", "#E76624", "#338CED", "#1AA88F", "#C463D6"];

/** Sequential single-hue ramp (cyan), light→dark reversed for dark surface: low = dim, high = bright. */
export const SEQ = ["#123056", "#0D4A72", "#076890", "#0089AE", "#00A9CC", "#4FD3EC"];

// Scoring weights — documented so every score is reproducible.
export const W_IMPACT: Record<Impact, number> = { High: 3, Medium: 2, Low: 1 };
export const W_CONF: Record<Confidence, number> = { Tinggi: 1, Sedang: 0.7, Rendah: 0.4 };
export const W_EVID: Record<string, number> = {
  Verified: 1,
  "Verified Public Listing": 1,
  "Verified Quotation": 1,
  "Verified Transaction": 1,
  "Company Claim": 0.7,
  "Market Indication": 0.5,
  "Historical Benchmark": 0.4,
  Unverified: 0.2,
};
