// ===== Domain types — NS BlueScope Indonesia Market Intelligence =====

export type RegionId =
  | "jabodetabek"
  | "jabar"
  | "jateng"
  | "jatim"
  | "sumatra"
  | "bali"
  | "kalimantan"
  | "sulawesi"
  | "nasional"
  | "lainnya";

export type EvidenceStatus =
  | "Verified"
  | "Company Claim"
  | "Market Indication"
  | "Historical Benchmark"
  | "Unverified";

export type Confidence = "Tinggi" | "Sedang" | "Rendah";
export type Impact = "High" | "Medium" | "Low";
export type Priority = "P1" | "P2" | "P3";
export type Novelty = "New" | "Existing";

export type IntelCategory =
  | "Product & Innovation"
  | "Pricing"
  | "Channel & Distribution"
  | "Promotion"
  | "Digital & E-Commerce"
  | "Corporate";

export type ProductCategory =
  | "Light Gauge Steel C75 & Reng"
  | "Metal Roofing / Spandek / Trimdek"
  | "Stone-Coated Metal Roofing"
  | "Architectural Roofing"
  | "Structural Systems"
  | "Coated Steel Coil (Substrat)"
  | "Accessories & Insulation"
  | "Multi-kategori";

export type SourceType =
  | "Website Resmi"
  | "Distributor"
  | "Marketplace"
  | "Publikasi Industri"
  | "Pengumuman Publik"
  | "Media Sosial"
  | "Laporan Internal";

/** Fields every intelligence record must carry (Section 5 of the brief). */
export interface EvidenceFields {
  id: string;
  /** Image hotlinked from the source page (og:image); never copied into the repo. */
  imageUrl?: string;
  imageCaption?: string;
  competitorId: string;
  category: IntelCategory;
  regions: RegionId[];
  eventDate: string; // ISO yyyy-mm-dd, or yyyy-mm when only month is known
  publicationDate: string;
  verificationDate: string;
  description: string;
  sourceName: string;
  sourceUrl: string;
  sourceType: SourceType;
  evidenceStatus: EvidenceStatus;
  confidence: Confidence;
  businessImpact: Impact;
  recommendedAction: string;
  reportingWeek: string; // report period id, see WeeklyReport.id
  priority?: Priority;
  novelty?: Novelty;
  productCategory?: ProductCategory;
  notes?: string;
}

export type CompetitorType =
  | "Direct Competitor"
  | "Downstream Manufacturer"
  | "Roll Former"
  | "Distributor"
  | "Potential Partner"
  | "BlueScope";

export interface Competitor {
  id: string;
  name: string;
  brands: string[];
  type: CompetitorType;
  classificationStatus: EvidenceStatus;
  productFocus: ProductCategory[];
  website?: string;
  overview?: string;
  positioning?: string;
  geographicPresence?: string;
  distributionModel?: string;
  pricingPositioning?: string;
  innovationStrategy?: string;
  strengths?: string[];
  weaknesses?: string[];
  threats?: string[];
  isSelf?: boolean;
  /** Profil tetap ditampilkan di tab Profil, tetapi semua record & tampilan kompetitor/digital mengabaikannya. */
  offRadar?: boolean;
}

export interface CompetitorEvent extends EvidenceFields {
  title: string;
  eventType:
    | "Product Launch"
    | "Product Promotion"
    | "Price Change"
    | "Distribution Expansion"
    | "Roll Former Development"
    | "Capacity Expansion"
    | "Promotion Campaign"
    | "Digital Capability"
    | "Content & Community"
    | "Partnership"
    | "Other";
}

export interface Product extends Partial<EvidenceFields> {
  id: string;
  competitorId: string;
  name: string;
  productCategory: ProductCategory;
  status: "Baru Diluncurkan" | "Diumumkan" | "Existing – Dipromosikan" | "Existing";
  launchDate?: string;
  steelGrade?: string; // e.g. G550
  thicknessMm?: number;
  thicknessBasis?: "BMT" | "TCT";
  coatingType?: string; // e.g. Zinc-Aluminium
  coatingMass?: string; // e.g. AZ100
  profile?: string;
  effectiveWidthMm?: number;
  nominalWidthMm?: number;
  warranty?: string;
  certification?: string;
  applications?: string;
  sustainability?: string;
  differentiation?: string;
}

export type PriceBasis = "per batang" | "per meter lari" | "per m² nominal" | "per lembar" | "per unit";
export type PriceChannel = "Retail" | "Wholesale" | "Project";
export type PriceEvidence = "Verified Public Listing" | "Verified Quotation" | "Verified Transaction" | EvidenceStatus;

export interface PriceObservation extends Omit<EvidenceFields, "evidenceStatus"> {
  evidenceStatus: PriceEvidence;
  productName: string;
  productCategory: ProductCategory;
  distributor: string;
  channel: PriceChannel;
  priceIdr: number;
  priceBasis: PriceBasis;
  lengthM?: number; // length per batang/lembar
  thicknessMm?: number;
  thicknessBasis?: "BMT" | "TCT";
  steelGrade?: string;
  coatingMass?: string;
  nominalWidthMm?: number;
  effectiveWidthMm?: number;
  vatIncluded?: boolean;
  shippingIncluded?: boolean;
  moq?: string;
  quotationValidity?: string;
  /** True only when a genuine change was verified against the same SKU + same seller. */
  verifiedChangePct?: number;
}

export interface Promotion extends EvidenceFields {
  brand: string;
  distributor: string;
  promoType:
    | "Price Discount"
    | "Volume Discount"
    | "Free Shipping"
    | "Bundling"
    | "Gift with Purchase"
    | "Applicator Incentive"
    | "Contractor Loyalty"
    | "Developer Partnership"
    | "Trade Promotion"
    | "Seasonal Campaign";
  offer: string;
  originalPriceIdr?: number;
  promoPriceIdr?: number;
  discountPct?: number;
  startDate?: string;
  endDate?: string;
  minPurchase?: string;
  geoRestriction?: string;
  launchDateVerified?: boolean;
}

export interface DistributionLocation extends EvidenceFields {
  name: string;
  locationType: "Distributor" | "Dealer" | "Roll Former" | "Cabang" | "Pabrik" | "Gudang" | "Applicator Network";
  address: string;
  city: string;
  lat?: number;
  lng?: number;
  leadTime?: string;
  moq?: string;
  deliveryCost?: string;
  onlineOffline?: "Online" | "Offline" | "Omnichannel";
  partnershipOpportunity?: string;
}

export type DigitalFeature =
  | "Website Resmi"
  | "Shopee"
  | "Tokopedia"
  | "B2B Marketplace / e-Catalog"
  | "SEO Content"
  | "Google Ads"
  | "Meta Ads"
  | "TikTok"
  | "WhatsApp Commerce"
  | "AI Chatbot / Omnichannel"
  | "Katalog Produk Online"
  | "Kalkulator Material"
  | "Digital Quotation"
  | "Registrasi Pelanggan"
  | "Registrasi Garansi";

export type DigitalStatus = "Tested" | "Documented" | "Not Found" | "Not Assessed";

export interface DigitalCapability extends Partial<EvidenceFields> {
  id: string;
  competitorId: string;
  feature: DigitalFeature;
  status: DigitalStatus;
  detail?: string;
}

export type SocialPlatform = "Website" | "Instagram" | "Facebook" | "TikTok" | "YouTube" | "LinkedIn" | "WhatsApp" | "Aplikasi";
export type PresenceStatus = "Ada – resmi" | "Ada – indikasi" | "Tidak ditemukan" | "Belum dicek";
/** One account/channel snapshot. Metrics are only filled when read from a public page or imported from an analytics export. */
export interface SocialSnapshot extends Partial<EvidenceFields> {
  id: string;
  competitorId: string;
  platform: SocialPlatform;
  account?: string;
  url?: string;
  presence: PresenceStatus;
  snapshotDate: string;
  metricsAccess?: "Publik" | "Login wall" | "Manual" | "Tidak dicek";
  followers?: number;
  posts?: number;
  totalViews?: number;
  totalLikes?: number;
  recentMedianViews?: number;
  recentSample?: number;
  lastPostAge?: string;
  engagementRatePct?: number;
  downloads?: string;
  rating?: number;
  reviews?: number;
}

export interface Recommendation {
  id: string;
  title: string;
  trigger: string;
  triggerEventIds: string[];
  implication: string;
  action: string;
  rationale: string;
  priority: Priority;
  owner: string;
  targetDate: string;
  status: "Usulan" | "Disetujui" | "Berjalan" | "Selesai" | "Ditunda";
  expectedOutcome: string;
  opportunityArea:
    | "Product Differentiation"
    | "Channel Expansion"
    | "Pricing Optimization"
    | "Digital Commerce"
    | "Applicator Engagement"
    | "Developer Partnerships"
    | "Customer Experience";
  impact: Impact;
  probability: Impact;
  urgency: "Segera" | "Kuartal Ini" | "Semester Ini";
  confidence: Confidence;
}

export interface WeeklyReport {
  id: string;
  label: string;
  periodStart: string;
  periodEnd: string;
  type: "Baseline" | "Bulanan Historis" | "Mingguan";
  status: "Menunggu Upload" | "Diimpor – Perlu Revalidasi" | "Tervalidasi";
  summary?: string;
  themes?: string[];
}

export interface Source {
  id: string;
  name: string;
  url: string;
  sourceType: SourceType;
  publicationDate?: string;
  accessedDate?: string;
  note?: string;
}

export interface DatasetMeta {
  lastSuccessfulUpdate: string;
  updateNote: string;
  nextScheduledUpdate: string;
  currentReportingWeek: string;
}

export interface Dataset {
  meta: DatasetMeta;
  competitors: Competitor[];
  events: CompetitorEvent[];
  products: Product[];
  prices: PriceObservation[];
  promotions: Promotion[];
  locations: DistributionLocation[];
  digital: DigitalCapability[];
  social: SocialSnapshot[];
  recommendations: Recommendation[];
  reports: WeeklyReport[];
  sources: Source[];
}

export type DatasetKey = Exclude<keyof Dataset, "meta">;

/** Any record that can be shown in the evidence drawer. */
export type AnyRecord = Partial<EvidenceFields> & { id: string; [k: string]: unknown };
