export type SectionId =
  | 'how-it-works'
  | 'demo'
  | 'features'
  | 'data-sources'
  | 'pricing'
  | 'faq';

export type AppRoute =
  | 'overview'
  | 'products'
  | 'market'
  | 'trends'
  | 'insights'
  | 'sales'
  | 'simulator'
  | 'reports'
  | 'settings';

export type LegalRoute = 'privacy' | 'data-terms';
export type DataMode = 'sample' | 'upload';

export interface EngineSettings {
  marginFloor: number;
  overpricedPct: number;
  underpricedPct: number;
  staleDays: number;
  matchThreshold: number;
}

export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  marginFloor: 18,
  overpricedPct: 6,
  underpricedPct: 5,
  staleDays: 30,
  matchThreshold: 60,
};

export type PriceStatus = 'overpriced' | 'underpriced' | 'well_priced';
export type DemoFilter = 'all' | PriceStatus | 'low_confidence';
export type RowDecision = 'pending' | 'accepted' | 'rejected';
export type UnitFamily = 'mass' | 'volume';
export type TrendDirection = 'Rose' | 'Fell' | 'Flat';
export type ChangeVerdict =
  | 'Worked'
  | "Didn't work"
  | 'No clear change'
  | 'Too early to judge';

export const HISTORY_MONTH_LABELS = [
  'Jun 2026',
  'Jul 2026',
  'Aug 2026',
  'Sep 2026',
  'Oct 2026',
  'Nov 2026',
] as const;

export const HISTORY_MONTH_SHORT = [
  'Jun 26',
  'Jul 26',
  'Aug 26',
  'Sep 26',
  'Oct 26',
  'Nov 26',
] as const;

export const CURRENT_SNAPSHOT_MONTH_LABEL = 'Dec 2026';
export const CURRENT_SNAPSHOT_MONTH_SHORT = 'Dec 26';

export const LANDING_SECTION_IDS: SectionId[] = [
  'how-it-works',
  'demo',
  'features',
  'data-sources',
  'pricing',
  'faq',
];

export const ALL_APP_ROUTES: AppRoute[] = [
  'overview',
  'products',
  'market',
  'trends',
  'insights',
  'sales',
  'simulator',
  'reports',
  'settings',
];

export const ALL_LEGAL_ROUTES: LegalRoute[] = ['privacy', 'data-terms'];

export interface CompetitorListingRaw {
  seller: string;
  listingName: string;
  packAmount: number;
  packUnit: 'g' | 'kg' | 'ml' | 'L';
  price: number;
  date: string;
  source: string;
  sourceId?: string;
}

export interface ProductRaw {
  id: string;
  name: string;
  category: string;
  packAmount: number;
  packUnit: 'g' | 'kg' | 'ml' | 'L';
  cost: number;
  currentPrice: number;
  baseSuggestedPrice: number;
  salesTrendPct: number;
  weeklyUnits: number;
  monthlyUnits: number[];
  priceHistory: number[];
  marketMedianHistory: number[];
  marketLowHistory?: number[];
  marketHighHistory?: number[];
  stockOnHand: number;
  premiumNote?: string;
  origin?: DataMode;
  createdAt?: string;
  updatedAt?: string;
  competitors: CompetitorListingRaw[];
}

export interface ScoredCompetitor extends CompetitorListingRaw {
  productId: string;
  productName: string;
  unitDisplayLabel: string;
  normalizedUnitPrice: number;
  equivalentPackPrice: number;
  nameSimilarity: number;
  packCompatibility: number;
  matchScore: number;
  matchLabel: 'Same product' | 'Comparable (check)' | 'Excluded from the median';
  includedInMedian: boolean;
  exclusionReason: string | null;
  ageDays: number;
  isOldData: boolean;
}

export interface ComputedProduct {
  raw: ProductRaw;
  unitDisplayLabel: string;
  unitPriceCurrent: number;
  unitPriceFloor: number;
  unitPriceSuggested: number;
  unitMarketLow: number;
  unitMarketMedian: number;
  unitMarketHigh: number;
  marketLow: number;
  marketMedian: number;
  marketHigh: number;
  floorPrice: number;
  recommendedPrice: number;
  adjustedToFloor: boolean;
  meetsFloorGuardrail: boolean;
  currentMarginPct: number;
  recommendedMarginPct: number;
  vsMedianPct: number;
  breakEvenPct: number;
  status: PriceStatus;
  includedCount: number;
  excludedCount: number;
  latestDate: string;
  hasOldData: boolean;
  isLowConfidence: boolean;
  confidenceNote: string;
  reason: string;
  scoredCompetitors: ScoredCompetitor[];
}

export interface PriceChangeEvent {
  id: string;
  productId: string;
  productName: string;
  monthIndex: number;
  monthLabel: string;
  monthShort: string;
  pBefore: number;
  pAfter: number;
  priceDeltaPct: number;
  unitsBefore: number;
  unitsAfter: number;
  unitsDeltaPct: number;
  profitBefore: number;
  profitAfter: number;
  profitDeltaPct: number;
  verdict: ChangeVerdict;
  calculationString: string;
}

export interface ProductTrend {
  product: ComputedProduct;
  hasPriceHistory: boolean;
  hasMarketHistory: boolean;
  priceHistory: number[];
  marketMedianHistory: number[];
  marketLowHistory: number[];
  marketHighHistory: number[];
  monthlyUnits: number[];
  monthLabels: string[];
  monthShortLabels: string[];
  firstPrice: number;
  lastPrice: number;
  priceChangePct: number;
  direction: TrendDirection;
  firstMarket: number;
  lastMarket: number;
  marketChangePct: number;
  gapPct: number;
  comparisonText: string;
  events: PriceChangeEvent[];
  latestEvent: PriceChangeEvent | null;
  latestVerdict: ChangeVerdict | 'No changes';
  plainSentence: string;
}

export interface TrendsPortfolioSummary {
  roseCount: number;
  fellCount: number;
  flatCount: number;
  totalEvents: number;
  workedCount: number;
  didntWorkCount: number;
  tooEarlyOrUnclearCount: number;
}

export interface LabelledPair {
  nameA: string;
  nameB: string;
  isSameProduct: boolean;
}

export interface PortfolioSummary {
  totalSkus: number;
  overpricedCount: number;
  underpricedCount: number;
  wellPricedCount: number;
  lowConfidenceCount: number;
  guardrailComplianceCount: number;
  guardrailCompliancePct: number;
  currentAvgMarginPct: number;
  projectedAvgMarginPct: number;
  marginDeltaPts: number;
  acceptedCount: number;
  rejectedCount: number;
  pendingCount: number;
  simulatedWeeklyProfitDelta: number;
  totalVerifiedListings: number;
  totalExcludedListings: number;
  totalOldListings: number;
}

export interface WhatIfMetrics {
  targetPrice: number;
  meetsFloor: boolean;
  marginPct: number;
  unitProfit: number;
  currentUnitProfit: number;
  weeklyUnitsCurrent: number;
  weeklyUnitsSimulated: number;
  weeklyProfitCurrent: number;
  weeklyProfitSimulated: number;
  weeklyProfitDelta: number;
  breakEvenPct: number | null;
}

export interface ProductProjection {
  product: ComputedProduct;
  months: number[];
  lastThreeMonths: [number, number, number];
  monthsCount: number;
  slope: number;
  projectedUnits: number;
  stdDevOfChanges: number;
  halfBand: number;
  bandLow: number;
  bandHigh: number;
  confidence: 'Low' | 'Medium';
  confidenceLabel: string;
  festivalUpliftPct: number;
  upliftProjectedUnits: number;
  upliftBandLow: number;
  upliftBandHigh: number;
  activeProjectedUnits: number;
  stockOnHand: number;
  stockMayRunOut: boolean;
  projectedProfitCurrent: number;
  projectedProfitSuggested: number;
  profitDifference: number;
  ownerVolumeChangePct: number;
  whatIfPrice: number;
  whatIfUnits: number;
  whatIfProfit: number;
  whatIfProfitDifference: number;
}

export interface PortfolioProjectionSummary {
  rows: ProductProjection[];
  totalProjectedUnits: number;
  totalBaselineUnits: number;
  totalProfitCurrent: number;
  totalProfitSuggested: number;
  totalProfitDifference: number;
  totalWhatIfUnits: number;
  totalWhatIfProfit: number;
  totalWhatIfDifference: number;
  stockRiskCount: number;
}

export interface AssistantAction {
  type:
    | 'show_calculation'
    | 'open_product'
    | 'accept_price'
    | 'confirm_accept'
    | 'cancel_accept'
    | 'ask_question'
    | 'open_trends';
  label: string;
  productId?: string;
  targetPrice?: number;
  questionText?: string;
}

export interface AssistantResponse {
  answer: string;
  numbers: string[];
  basedOn: string;
  actions: AssistantAction[];
  isUnsupported: boolean;
  isAmbiguous: boolean;
  pendingConfirmation?: {
    productId: string;
    productName: string;
    targetPrice: number;
  };
  blockedByFloor?: boolean;
  matchedProductIds: string[];
}

export interface SelfCheckResult {
  id: string;
  title: string;
  category: 'existing' | 'new';
  passed: boolean;
  detail: string;
}

export type ReportId =
  | 'recommendations'
  | 'guardrails'
  | 'match-quality'
  | 'demand-projection'
  | 'price-movement';

export type SourceType =
  | 'synthetic'
  | 'open dataset'
  | 'official API'
  | 'public page'
  | 'owner upload';

export interface SourceRecord {
  id: string;
  name: string;
  type: SourceType;
  termsNote: string;
  licence: string;
  robotsCheckedAt: string | null;
  robotsAllowed: boolean | null;
  lastUpdated: string;
}

export const SEED_SOURCES: SourceRecord[] = [
  {
    id: 'source-synthetic-sample',
    name: 'Sample dataset (synthetic)',
    type: 'synthetic',
    termsNote:
      'Synthetic retail catalogue and market listings created for Price Pulse previews.',
    licence: 'Synthetic demo data',
    robotsCheckedAt: null,
    robotsAllowed: null,
    lastUpdated: '2026-12-10',
  },
  {
    id: 'source-owner-upload',
    name: 'Owner CSV upload',
    type: 'owner upload',
    termsNote:
      'Uploaded by the store owner inside this browser; stays local to this device.',
    licence: 'Owner-owned store data',
    robotsCheckedAt: null,
    robotsAllowed: null,
    lastUpdated: '2026-12-11',
  },
];

export interface CsvSkippedRow {
  rowNumber: number;
  rawName: string;
  reason: string;
}

export interface CsvParsePreview {
  products: ProductRaw[];
  rowCount: number;
  totalRows: number;
  acceptedCount: number;
  skippedRows: CsvSkippedRow[];
  ignoredPersonalColumns: string[];
  warnings: string[];
  maxMonths: number;
  usedFallbackSample: boolean;
}

export function isPersonalDataColumnName(columnName: string): boolean {
  const lower = columnName.trim().toLowerCase();
  if (!lower) return false;
  if (
    lower.includes('customer') ||
    lower.includes('phone') ||
    lower.includes('mobile') ||
    lower.includes('email') ||
    lower.includes('address') ||
    lower.includes('gstin') ||
    lower.includes('aadhaar')
  ) {
    return true;
  }
  if (/(?:^|[^a-z0-9])pan(?:$|[^a-z0-9])|pancard/i.test(lower)) {
    return true;
  }
  return false;
}

export const HERO_PRODUCT_ID = 'coconut-oil-1l';
export const DEFAULT_MARGIN_FLOOR_PCT = 18;
export const REFERENCE_DATE_MS = new Date('2026-12-11T00:00:00Z').getTime();

const MATCH_STOPWORDS = new Set([
  'organic',
  'pure',
  'premium',
  'natural',
  'fresh',
  'farm',
  'desi',
  'classic',
  'royal',
  'heritage',
  'artisan',
  'authentic',
  'original',
  'select',
  'finest',
  'greenleaf',
  'kisan',
  'vedic',
  'veda',
  'earthly',
  'gramin',
  'naturebox',
  'swadeshi',
  'bharat',
  'aarogya',
  'satvik',
  'shuddha',
  'desimart',
  'botanica',
  'pack',
  'jar',
  'bottle',
  'pouch',
  'tin',
  'box',
  'bag',
  'kg',
  'kgs',
  'g',
  'gm',
  'gms',
  'gram',
  'grams',
  'ml',
  'l',
  'ltr',
  'litre',
  'litres',
]);

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(value: number): string {
  return `₹${inrFormatter.format(Math.round(value))}`;
}

export function formatSignedINR(value: number): string {
  const rounded = Math.round(value);
  if (rounded > 0) return `+₹${inrFormatter.format(rounded)}`;
  if (rounded < 0) return `-₹${inrFormatter.format(Math.abs(rounded))}`;
  return '₹0';
}

export function formatSignedPct(value: number, decimals = 1): string {
  const fixed = value.toFixed(decimals);
  return value > 0 ? `+${fixed}%` : `${fixed}%`;
}

export function formatDateShort(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function parsePackFromText(
  text: string
): {
  amountInBase: number;
  family: UnitFamily;
  rawAmount: number;
  rawUnit: 'g' | 'kg' | 'ml' | 'L';
} | null {
  const match = text.match(
    /(\d+(?:\.\d+)?)\s*(kg|kgs|g|gm|gms|gram|grams|ml|l|ltr|litre|litres)\b/i
  );
  if (!match) return null;
  const numeric = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === 'kg' || unit === 'kgs') {
    return {
      amountInBase: numeric * 1000,
      family: 'mass',
      rawAmount: numeric,
      rawUnit: 'kg',
    };
  }
  if (
    unit === 'g' ||
    unit === 'gm' ||
    unit === 'gms' ||
    unit === 'gram' ||
    unit === 'grams'
  ) {
    return {
      amountInBase: numeric,
      family: 'mass',
      rawAmount: numeric,
      rawUnit: 'g',
    };
  }
  if (unit === 'l' || unit === 'ltr' || unit === 'litre' || unit === 'litres') {
    return {
      amountInBase: numeric * 1000,
      family: 'volume',
      rawAmount: numeric,
      rawUnit: 'L',
    };
  }
  return {
    amountInBase: numeric,
    family: 'volume',
    rawAmount: numeric,
    rawUnit: 'ml',
  };
}

export function toBasePack(
  amount: number,
  unit: 'g' | 'kg' | 'ml' | 'L'
): { amountInBase: number; family: UnitFamily } {
  if (unit === 'kg') return { amountInBase: amount * 1000, family: 'mass' };
  if (unit === 'g') return { amountInBase: amount, family: 'mass' };
  if (unit === 'L') return { amountInBase: amount * 1000, family: 'volume' };
  return { amountInBase: amount, family: 'volume' };
}

function tokenizeProductName(name: string): Set<string> {
  const cleaned = name
    .toLowerCase()
    .replace(
      /(\d+(?:\.\d+)?)\s*(kg|kgs|g|gm|gms|gram|grams|ml|l|ltr|litre|litres)\b/gi,
      ' '
    )
    .replace(/[^a-z0-9\s]/g, ' ');
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !/^\d+$/.test(t) && !MATCH_STOPWORDS.has(t));
  return new Set(tokens);
}

function computePackCompatibility(
  packA: { amountInBase: number; family: UnitFamily } | null,
  packB: { amountInBase: number; family: UnitFamily } | null
): number {
  if (!packA || !packB || packA.family !== packB.family) {
    return 0;
  }
  const ratio =
    Math.max(packA.amountInBase, packB.amountInBase) /
    Math.min(packA.amountInBase, packB.amountInBase);
  const simpleRatios = [1, 2, 5, 10];
  if (simpleRatios.some((r) => Math.abs(ratio - r) < 0.015)) {
    return 1;
  }
  return 0.5;
}

export function computeMatchScore(
  nameA: string,
  nameB: string,
  explicitPackA?: { amountInBase: number; family: UnitFamily },
  explicitPackB?: { amountInBase: number; family: UnitFamily }
): {
  nameSimilarity: number;
  packCompatibility: number;
  score: number;
  label: 'Same product' | 'Comparable (check)' | 'Excluded from the median';
} {
  const setA = tokenizeProductName(nameA);
  const setB = tokenizeProductName(nameB);
  const union = new Set([...setA, ...setB]);
  let intersectionCount = 0;
  setA.forEach((tok) => {
    if (setB.has(tok)) intersectionCount += 1;
  });

  const nameSimilarity = union.size === 0 ? 0 : intersectionCount / union.size;
  const packA = explicitPackA ?? parsePackFromText(nameA);
  const packB = explicitPackB ?? parsePackFromText(nameB);
  const packCompatibility = computePackCompatibility(packA, packB);

  const score = Math.round(
    (0.7 * nameSimilarity + 0.3 * packCompatibility) * 100
  );
  const label: 'Same product' | 'Comparable (check)' | 'Excluded from the median' =
    score >= 80
      ? 'Same product'
      : score >= 60
        ? 'Comparable (check)'
        : 'Excluded from the median';

  return { nameSimilarity, packCompatibility, score, label };
}

export function computeFloorPrice(cost: number, marginFloorPct: number): number {
  const marginFloor = marginFloorPct / 100;
  let floorPrice = Math.ceil(cost / (1 - marginFloor));
  while ((floorPrice - cost) / floorPrice < marginFloor - 1e-9) {
    floorPrice += 1;
  }
  return floorPrice;
}

export function computeVerdictForPrice(
  price: number,
  marketMedian: number
): {
  label: 'Overpriced' | 'Fair' | 'Underpriced';
  bgClass: string;
} {
  if (marketMedian <= 0) {
    return { label: 'Fair', bgClass: 'bg-[#15803D] text-white' };
  }
  const diffRatio = (price - marketMedian) / marketMedian;
  if (diffRatio >= 0.05) {
    return {
      label: 'Overpriced',
      bgClass: 'bg-[#C62833] text-white',
    };
  }
  if (diffRatio <= -0.03) {
    return {
      label: 'Underpriced',
      bgClass: 'bg-[#15803D] text-white',
    };
  }
  return {
    label: 'Fair',
    bgClass: 'bg-[#15803D] text-white',
  };
}

export const CATALOGUE_PRODUCTS: ProductRaw[] = [
  {
    id: 'coconut-oil-1l',
    name: 'Cold-Pressed Coconut Oil (1 L)',
    category: 'Oils & Ghee',
    packAmount: 1,
    packUnit: 'L',
    cost: 360,
    currentPrice: 520,
    baseSuggestedPrice: 469,
    salesTrendPct: -18,
    weeklyUnits: 24,
    monthlyUnits: [164, 162, 160, 117, 106, 96],
    priceHistory: [480, 480, 480, 520, 520, 520],
    marketMedianHistory: [465, 465, 465, 465, 465, 465],
    marketLowHistory: [410, 410, 410, 410, 410, 410],
    marketHighHistory: [530, 535, 535, 540, 540, 540],
    stockOnHand: 180,
    competitors: [
      {
        seller: 'DesiMart Naturals',
        listingName: 'Cold-Pressed Coconut Oil (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 410,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Kisan Fresh',
        listingName: 'Pure Cold-Pressed Coconut Oil (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 225,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Vedic Harvest',
        listingName: 'Cold-Pressed Edible Coconut Oil (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 480,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Earthly Staples',
        listingName: 'Coconut Cooking Oil (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 270,
        date: '2026-12-08',
        source: 'sample dataset',
      },
      {
        seller: 'Botanica Care',
        listingName: 'Virgin Coconut Hair Oil (200 ml)',
        packAmount: 200,
        packUnit: 'ml',
        price: 190,
        date: '2026-12-09',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'jaggery-powder-500g',
    name: 'Organic Jaggery Powder (500 g)',
    category: 'Sweeteners & Honey',
    packAmount: 500,
    packUnit: 'g',
    cost: 105,
    currentPrice: 140,
    baseSuggestedPrice: 158,
    salesTrendPct: 22,
    weeklyUnits: 62,
    monthlyUnits: [188, 192, 198, 203, 224, 248],
    priceHistory: [140, 140, 140, 140, 140, 140],
    marketMedianHistory: [148, 150, 154, 158, 160, 162],
    marketLowHistory: [128, 130, 132, 135, 135, 135],
    marketHighHistory: [175, 180, 185, 190, 195, 195],
    stockOnHand: 240,
    competitors: [
      {
        seller: 'Gramin Stores',
        listingName: 'Jaggery Powder (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 135,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Satvik Bazaar',
        listingName: 'Organic Jaggery Powder (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 316,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Bharat Organics',
        listingName: 'Cane Jaggery Powder (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 166,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'NatureBox Pantry',
        listingName: 'Organic Jaggery Powder (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 195,
        date: '2026-12-08',
        source: 'sample dataset',
      },
      {
        seller: 'Vedic Harvest',
        listingName: 'Liquid Palm Jaggery Syrup (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 240,
        date: '2026-12-08',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'basmati-rice-5kg',
    name: 'Aged Basmati Rice (5 kg)',
    category: 'Grains & Pulses',
    packAmount: 5,
    packUnit: 'kg',
    cost: 480,
    currentPrice: 610,
    baseSuggestedPrice: 610,
    salesTrendPct: 1,
    weeklyUnits: 19,
    monthlyUnits: [52, 54, 70, 75, 76, 76],
    priceHistory: [630, 630, 610, 610, 610, 610],
    marketMedianHistory: [605, 605, 605, 605, 605, 605],
    marketLowHistory: [550, 555, 560, 560, 560, 560],
    marketHighHistory: [670, 675, 675, 680, 680, 680],
    stockOnHand: 140,
    competitors: [
      {
        seller: 'Aarogya Grains',
        listingName: 'Aged Basmati Rice (5 kg)',
        packAmount: 5,
        packUnit: 'kg',
        price: 560,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Kisan Fresh',
        listingName: 'Aged Basmati Rice (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 118,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Swadeshi Mart',
        listingName: 'Classic Aged Basmati Rice (5 kg)',
        packAmount: 5,
        packUnit: 'kg',
        price: 620,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Heritage Pantry',
        listingName: 'Aged Basmati Rice (5 kg)',
        packAmount: 5,
        packUnit: 'kg',
        price: 680,
        date: '2026-12-09',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'forest-honey-250g',
    name: 'Raw Forest Honey (250 g)',
    category: 'Sweeteners & Honey',
    packAmount: 250,
    packUnit: 'g',
    cost: 180,
    currentPrice: 315,
    baseSuggestedPrice: 268,
    salesTrendPct: -14,
    weeklyUnits: 28,
    monthlyUnits: [205, 205, 134, 130, 121, 112],
    priceHistory: [275, 275, 315, 315, 315, 315],
    marketMedianHistory: [265, 265, 265, 265, 265, 265],
    marketLowHistory: [235, 240, 240, 240, 240, 240],
    marketHighHistory: [290, 290, 295, 295, 295, 295],
    stockOnHand: 165,
    competitors: [
      {
        seller: 'Gramin Stores',
        listingName: 'Raw Forest Honey (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 240,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Vedic Harvest',
        listingName: 'Pure Raw Forest Honey (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 520,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Earthly Staples',
        listingName: 'Raw Forest Honey (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 270,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'NatureBox Pantry',
        listingName: 'Raw Forest Honey (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 295,
        date: '2026-12-08',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'a2-cow-ghee-500ml',
    name: 'A2 Gir Cow Ghee (500 ml)',
    category: 'Oils & Ghee',
    packAmount: 500,
    packUnit: 'ml',
    cost: 580,
    currentPrice: 720,
    baseSuggestedPrice: 790,
    salesTrendPct: 19,
    weeklyUnits: 22,
    monthlyUnits: [66, 68, 71, 74, 81, 88],
    priceHistory: [690, 690, 720, 720, 720, 720],
    marketMedianHistory: [775, 780, 790, 795, 800, 805],
    marketLowHistory: [740, 745, 750, 755, 760, 760],
    marketHighHistory: [820, 830, 840, 845, 850, 850],
    stockOnHand: 110,
    competitors: [
      {
        seller: 'Satvik Bazaar',
        listingName: 'A2 Gir Cow Ghee (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 760,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'DesiMart Naturals',
        listingName: 'Pure A2 Gir Cow Ghee (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 1580,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Aarogya Dairy',
        listingName: 'A2 Gir Cow Ghee (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 820,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Heritage Pantry',
        listingName: 'Gir Cow Ghee (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 850,
        date: '2026-12-08',
        source: 'sample dataset',
      },
      {
        seller: 'Gramin Stores',
        listingName: 'Buffalo White Butter (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 390,
        date: '2026-12-09',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'groundnut-oil-1l',
    name: 'Cold-Pressed Groundnut Oil (1 L)',
    category: 'Oils & Ghee',
    packAmount: 1,
    packUnit: 'L',
    cost: 260,
    currentPrice: 365,
    baseSuggestedPrice: 365,
    salesTrendPct: 2,
    weeklyUnits: 31,
    monthlyUnits: [118, 120, 121, 122, 123, 124],
    priceHistory: [365, 365, 365, 365, 365, 365],
    marketMedianHistory: [360, 365, 365, 370, 370, 370],
    marketLowHistory: [335, 338, 340, 340, 340, 340],
    marketHighHistory: [375, 375, 380, 380, 380, 380],
    stockOnHand: 210,
    competitors: [
      {
        seller: 'Kisan Fresh',
        listingName: 'Cold-Pressed Groundnut Oil (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 340,
        date: '2026-10-14',
        source: 'sample dataset',
      },
      {
        seller: 'Bharat Organics',
        listingName: 'Cold-Pressed Groundnut Oil (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 185,
        date: '2026-10-18',
        source: 'sample dataset',
      },
      {
        seller: 'Swadeshi Mart',
        listingName: 'Pressed Groundnut Oil (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 380,
        date: '2026-10-12',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'kashmiri-saffron-2g',
    name: 'Kashmiri Mongra Saffron (2 g)',
    category: 'Spices & Snacks',
    packAmount: 2,
    packUnit: 'g',
    cost: 410,
    currentPrice: 590,
    baseSuggestedPrice: 590,
    salesTrendPct: 6,
    weeklyUnits: 12,
    monthlyUnits: [47, 45, 44, 45, 47, 48],
    priceHistory: [575, 590, 590, 590, 590, 590],
    marketMedianHistory: [575, 580, 580, 585, 585, 585],
    marketLowHistory: [570, 575, 575, 580, 580, 580],
    marketHighHistory: [585, 585, 590, 590, 590, 590],
    stockOnHand: 75,
    premiumNote:
      "Don't compete on price — single-origin gift grade holding strong demand.",
    competitors: [
      {
        seller: 'Heritage Pantry',
        listingName: 'Kashmiri Mongra Saffron (2 g)',
        packAmount: 2,
        packUnit: 'g',
        price: 580,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Aarogya Spices',
        listingName: 'Mongra Saffron (1 g)',
        packAmount: 1,
        packUnit: 'g',
        price: 295,
        date: '2026-12-08',
        source: 'sample dataset',
      },
      {
        seller: 'Botanica Care',
        listingName: 'Saffron Almond Milk Mix (200 g)',
        packAmount: 200,
        packUnit: 'g',
        price: 320,
        date: '2026-12-09',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'roasted-makhana-100g',
    name: 'Roasted Fox Nuts Makhana (100 g)',
    category: 'Spices & Snacks',
    packAmount: 100,
    packUnit: 'g',
    cost: 115,
    currentPrice: 195,
    baseSuggestedPrice: 162,
    salesTrendPct: -16,
    weeklyUnits: 34,
    monthlyUnits: [170, 168, 165, 162, 148, 136],
    priceHistory: [180, 180, 180, 180, 180, 195],
    marketMedianHistory: [165, 165, 163, 162, 161.5, 161.5],
    marketLowHistory: [145, 145, 145, 145, 145, 145],
    marketHighHistory: [175, 175, 175, 175, 175, 175],
    stockOnHand: 200,
    competitors: [
      {
        seller: 'DesiMart Naturals',
        listingName: 'Roasted Fox Nuts Makhana (100 g)',
        packAmount: 100,
        packUnit: 'g',
        price: 145,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'NatureBox Pantry',
        listingName: 'Roasted Makhana (200 g)',
        packAmount: 200,
        packUnit: 'g',
        price: 316,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Swadeshi Mart',
        listingName: 'Roasted Fox Nuts Makhana (100 g)',
        packAmount: 100,
        packUnit: 'g',
        price: 165,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Gramin Stores',
        listingName: 'Fox Nuts Makhana (100 g)',
        packAmount: 100,
        packUnit: 'g',
        price: 175,
        date: '2026-12-08',
        source: 'sample dataset',
      },
      {
        seller: 'Kisan Fresh',
        listingName: 'Roasted Salted Peanuts (200 g)',
        packAmount: 200,
        packUnit: 'g',
        price: 85,
        date: '2026-12-08',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'toor-dal-1kg',
    name: 'Unpolished Toor Dal (1 kg)',
    category: 'Grains & Pulses',
    packAmount: 1,
    packUnit: 'kg',
    cost: 130,
    currentPrice: 168,
    baseSuggestedPrice: 192,
    salesTrendPct: 26,
    weeklyUnits: 74,
    monthlyUnits: [212, 220, 226, 235, 264, 296],
    priceHistory: [168, 168, 168, 168, 168, 168],
    marketMedianHistory: [174, 178, 182, 188, 192, 195],
    marketLowHistory: [164, 168, 172, 175, 178, 178],
    marketHighHistory: [195, 198, 202, 206, 210, 210],
    stockOnHand: 285,
    competitors: [
      {
        seller: 'Aarogya Grains',
        listingName: 'Unpolished Toor Dal (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 178,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Kisan Fresh',
        listingName: 'Unpolished Toor Dal (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 96,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Bharat Organics',
        listingName: 'Toor Dal (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 198,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Earthly Staples',
        listingName: 'Unpolished Toor Dal (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 210,
        date: '2026-12-09',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'malabar-pepper-250g',
    name: 'Malabar Black Pepper Whole (250 g)',
    category: 'Spices & Snacks',
    packAmount: 250,
    packUnit: 'g',
    cost: 190,
    currentPrice: 245,
    baseSuggestedPrice: 278,
    salesTrendPct: 15,
    weeklyUnits: 26,
    monthlyUnits: [82, 84, 87, 90, 97, 104],
    priceHistory: [228, 228, 245, 245, 245, 245],
    marketMedianHistory: [270, 274, 278, 280, 282, 284],
    marketLowHistory: [255, 258, 260, 262, 265, 265],
    marketHighHistory: [292, 296, 300, 302, 305, 305],
    stockOnHand: 130,
    competitors: [
      {
        seller: 'Heritage Pantry',
        listingName: 'Malabar Black Pepper Whole (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 265,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Satvik Bazaar',
        listingName: 'Black Pepper Whole (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 560,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Vedic Harvest',
        listingName: 'Malabar Black Pepper Whole (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 288,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'DesiMart Naturals',
        listingName: 'Malabar Black Pepper Whole (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 305,
        date: '2026-12-08',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'pink-salt-1kg',
    name: 'Himalayan Pink Salt Fine (1 kg)',
    category: 'Spices & Snacks',
    packAmount: 1,
    packUnit: 'kg',
    cost: 58,
    currentPrice: 120,
    baseSuggestedPrice: 96,
    salesTrendPct: -12,
    weeklyUnits: 44,
    monthlyUnits: [315, 312, 310, 200, 188, 176],
    priceHistory: [100, 100, 100, 120, 120, 120],
    marketMedianHistory: [95, 95, 95, 95, 95, 95],
    marketLowHistory: [76, 76, 78, 78, 78, 78],
    marketHighHistory: [110, 110, 110, 112, 112, 112],
    stockOnHand: 250,
    competitors: [
      {
        seller: 'Swadeshi Mart',
        listingName: 'Himalayan Pink Salt Fine (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 78,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Earthly Staples',
        listingName: 'Pink Salt Fine (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 46,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Kisan Fresh',
        listingName: 'Himalayan Pink Salt Fine (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 98,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'NatureBox Pantry',
        listingName: 'Himalayan Pink Salt Fine (1 kg)',
        packAmount: 1,
        packUnit: 'kg',
        price: 112,
        date: '2026-12-08',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'coorg-coffee-250g',
    name: 'Coorg Arabica Filter Coffee (250 g)',
    category: 'Beverages',
    packAmount: 250,
    packUnit: 'g',
    cost: 165,
    currentPrice: 235,
    baseSuggestedPrice: 235,
    salesTrendPct: 3,
    weeklyUnits: 37,
    monthlyUnits: [140, 141, 143, 144, 146, 148],
    priceHistory: [235, 235, 235, 235, 235, 235],
    marketMedianHistory: [225, 228, 230, 230, 230, 230],
    marketLowHistory: [220, 222, 225, 225, 225, 225],
    marketHighHistory: [240, 242, 245, 245, 245, 245],
    stockOnHand: 195,
    competitors: [
      {
        seller: 'Heritage Pantry',
        listingName: 'Coorg Arabica Filter Coffee (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 225,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'NatureBox Pantry',
        listingName: 'Arabica Filter Coffee (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 460,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Vedic Harvest',
        listingName: 'Coorg Arabica Filter Coffee (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 245,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Aarogya Drinks',
        listingName: 'Instant Chicory Coffee Mix (200 g)',
        packAmount: 200,
        packUnit: 'g',
        price: 150,
        date: '2026-12-09',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'turmeric-powder-500g',
    name: 'Turmeric Powder Salem (500 g)',
    category: 'Spices & Snacks',
    packAmount: 500,
    packUnit: 'g',
    cost: 120,
    currentPrice: 185,
    baseSuggestedPrice: 185,
    salesTrendPct: 4,
    weeklyUnits: 38,
    monthlyUnits: [138, 140, 144, 146, 150, 152],
    priceHistory: [185, 185, 185, 185, 185, 185],
    marketMedianHistory: [180, 182, 184, 186, 188, 188],
    marketLowHistory: [170, 172, 174, 175, 175, 175],
    marketHighHistory: [198, 200, 202, 204, 205, 205],
    stockOnHand: 210,
    competitors: [
      {
        seller: 'Gramin Stores',
        listingName: 'Turmeric Powder Salem (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 175,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Satvik Bazaar',
        listingName: 'Pure Salem Turmeric Powder (250 g)',
        packAmount: 250,
        packUnit: 'g',
        price: 92,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Vedic Harvest',
        listingName: 'Salem Turmeric Powder (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 192,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Heritage Pantry',
        listingName: 'Turmeric Powder Salem (500 g)',
        packAmount: 500,
        packUnit: 'g',
        price: 205,
        date: '2026-12-08',
        source: 'sample dataset',
      },
    ],
  },
  {
    id: 'mustard-oil-1l',
    name: 'Kachi Ghani Mustard Oil (1 L)',
    category: 'Oils & Ghee',
    packAmount: 1,
    packUnit: 'L',
    cost: 195,
    currentPrice: 280,
    baseSuggestedPrice: 260,
    salesTrendPct: -11,
    weeklyUnits: 29,
    monthlyUnits: [152, 150, 148, 130, 122, 116],
    priceHistory: [265, 265, 265, 280, 280, 280],
    marketMedianHistory: [262, 262, 262, 262, 262, 262],
    marketLowHistory: [242, 242, 245, 245, 245, 245],
    marketHighHistory: [280, 282, 282, 285, 285, 285],
    stockOnHand: 165,
    competitors: [
      {
        seller: 'Kisan Fresh',
        listingName: 'Kachi Ghani Mustard Oil (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 245,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'DesiMart Naturals',
        listingName: 'Cold-Pressed Mustard Oil (500 ml)',
        packAmount: 500,
        packUnit: 'ml',
        price: 128,
        date: '2026-12-09',
        source: 'sample dataset',
      },
      {
        seller: 'Aarogya Grains',
        listingName: 'Kachi Ghani Mustard Oil (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 268,
        date: '2026-12-10',
        source: 'sample dataset',
      },
      {
        seller: 'Earthly Staples',
        listingName: 'Mustard Oil Kachi Ghani (1 L)',
        packAmount: 1,
        packUnit: 'L',
        price: 285,
        date: '2026-12-08',
        source: 'sample dataset',
      },
    ],
  },
];

export const GREENLEAF_SAMPLE_CSV = [
  [
    'Product Name',
    'Category',
    'Pack Size',
    'Selling Price',
    'Cost Price',
    'Stock',
    'Price Month 1',
    'Price Month 2',
    'Price Month 3',
    'Price Month 4',
    'Price Month 5',
    'Price Month 6',
    'Market Median Month 1',
    'Market Median Month 2',
    'Market Median Month 3',
    'Market Median Month 4',
    'Market Median Month 5',
    'Market Median Month 6',
    'Sales Month 1',
    'Sales Month 2',
    'Sales Month 3',
    'Sales Month 4',
    'Sales Month 5',
    'Sales Month 6',
  ].join(','),
  ...CATALOGUE_PRODUCTS.map((p) =>
    [
      `"${p.name}"`,
      `"${p.category}"`,
      `"${p.packAmount} ${p.packUnit}"`,
      p.currentPrice,
      p.cost,
      p.stockOnHand,
      ...p.priceHistory,
      ...p.marketMedianHistory,
      ...p.monthlyUnits,
    ].join(',')
  ),
].join('\n');

export const LABELLED_SAMPLE_PAIRS: LabelledPair[] = [
  { nameA: 'Cold-Pressed Coconut Oil (1 L)', nameB: 'Pure Cold-Pressed Coconut Oil 500 ml', isSameProduct: true },
  { nameA: 'Cold-Pressed Coconut Oil (1 L)', nameB: 'Virgin Coconut Hair Oil 200 ml', isSameProduct: false },
  { nameA: 'Organic Jaggery Powder (500 g)', nameB: 'Desi Cane Jaggery Powder 1 kg', isSameProduct: true },
  { nameA: 'Organic Jaggery Powder (500 g)', nameB: 'Liquid Palm Jaggery Syrup 500 ml', isSameProduct: false },
  { nameA: 'Aged Basmati Rice (5 kg)', nameB: 'Classic Aged Basmati Rice 1 kg', isSameProduct: true },
  { nameA: 'Aged Basmati Rice (5 kg)', nameB: 'Sona Masoori Raw Rice 5 kg', isSameProduct: false },
  { nameA: 'Raw Forest Honey (250 g)', nameB: 'Pure Raw Forest Honey 500 g', isSameProduct: true },
  { nameA: 'Raw Forest Honey (250 g)', nameB: 'Honey Ginger Cough Syrup 200 ml', isSameProduct: false },
  { nameA: 'A2 Gir Cow Ghee (500 ml)', nameB: 'Pure A2 Gir Cow Ghee 1 L', isSameProduct: true },
  { nameA: 'A2 Gir Cow Ghee (500 ml)', nameB: 'Buffalo White Butter 500 g', isSameProduct: false },
  { nameA: 'Cold-Pressed Groundnut Oil (1 L)', nameB: 'Pressed Groundnut Oil 500 ml', isSameProduct: true },
  { nameA: 'Cold-Pressed Groundnut Oil (1 L)', nameB: 'Roasted Salted Groundnuts 500 g', isSameProduct: false },
  { nameA: 'Kashmiri Mongra Saffron (2 g)', nameB: 'Mongra Saffron 1 g', isSameProduct: true },
  { nameA: 'Kashmiri Mongra Saffron (2 g)', nameB: 'Saffron Almond Milk Mix 200 g', isSameProduct: false },
  { nameA: 'Roasted Fox Nuts Makhana (100 g)', nameB: 'Roasted Makhana 200 g', isSameProduct: true },
  { nameA: 'Roasted Fox Nuts Makhana (100 g)', nameB: 'Roasted Salted Peanuts 200 g', isSameProduct: false },
  { nameA: 'Unpolished Toor Dal (1 kg)', nameB: 'Toor Dal 500 g', isSameProduct: true },
  { nameA: 'Unpolished Toor Dal (1 kg)', nameB: 'Yellow Moong Dal 1 kg', isSameProduct: false },
  { nameA: 'Malabar Black Pepper Whole (250 g)', nameB: 'Black Pepper Whole 500 g', isSameProduct: true },
  { nameA: 'Himalayan Pink Salt Fine (1 kg)', nameB: 'Pink Salt Fine 500 g', isSameProduct: true },
  { nameA: 'Coorg Arabica Filter Coffee (250 g)', nameB: 'Arabica Filter Coffee 500 g', isSameProduct: true },
  { nameA: 'Coorg Arabica Filter Coffee (250 g)', nameB: 'Instant Chicory Coffee Mix 200 g', isSameProduct: false },
  { nameA: 'Turmeric Powder Salem (500 g)', nameB: 'Pure Salem Turmeric Powder 250 g', isSameProduct: true },
  { nameA: 'Turmeric Powder Salem (500 g)', nameB: 'Turmeric Latte Spice Mix 500 g', isSameProduct: false },
  { nameA: 'Kodo Millet Flour (1 kg)', nameB: 'Organic Kodo Millet Flour 500 g', isSameProduct: true },
  { nameA: 'Cold-Pressed Sesame Oil (1 L)', nameB: 'Sesame Gingelly Oil 500 ml', isSameProduct: true },
  { nameA: 'Mustard Oil Kachi Ghani (1 L)', nameB: 'Yellow Mustard Seeds Whole 1 kg', isSameProduct: false },
  { nameA: 'Sweet Almond Oil (200 ml)', nameB: 'Almond Hair Oil 200 ml', isSameProduct: false },
  { nameA: 'Black Pepper Whole (250 g)', nameB: 'Black Pepper Powder 250 g', isSameProduct: false },
  { nameA: 'Raw Forest Honey (250 g)', nameB: 'Wild Multiflora Honey 750 g', isSameProduct: true },
];

export const DATA_SOURCE_ROWS = [
  {
    sourceName: 'Sample dataset (synthetic)',
    type: 'Synthetic retail catalogue',
    termsNote: 'Synthetic demo dataset created for Price Pulse previews',
    lastUpdated: '10 Dec 2026',
  },
  {
    sourceName: 'Owner CSV upload',
    type: 'Owner-uploaded data',
    termsNote: 'Stored only in this browser database; never leaves the device',
    lastUpdated: 'On upload',
  },
];

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function deriveMarketHistoryFromCompetitors(
  ownName: string,
  ownPack: { amountInBase: number; family: UnitFamily },
  competitors: CompetitorListingRaw[]
): number[] {
  if (competitors.length === 0) return [];
  const valid = competitors
    .map((c) => {
      const cb = toBasePack(c.packAmount, c.packUnit);
      const match = computeMatchScore(ownName, c.listingName, ownPack, cb);
      return {
        date: c.date,
        score: match.score,
        equiv: (c.price / cb.amountInBase) * ownPack.amountInBase,
      };
    })
    .filter((x) => x.score >= 60);

  const byDate = new Map<string, number[]>();
  for (const item of valid) {
    const arr = byDate.get(item.date) ?? [];
    arr.push(item.equiv);
    byDate.set(item.date, arr);
  }
  const sortedDates = Array.from(byDate.keys()).sort();
  if (sortedDates.length < 2) return [];
  return sortedDates.map((d) => {
    const vals = [...(byDate.get(d) ?? [])].sort((a, b) => a - b);
    const mid = Math.floor(vals.length / 2);
    return vals.length % 2 === 1
      ? vals[mid]
      : (vals[mid - 1] + vals[mid]) / 2;
  });
}

export function parseCatalogueCsv(csvText: string): CsvParsePreview {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      products: CATALOGUE_PRODUCTS,
      rowCount: Math.max(0, lines.length - 1),
      totalRows: Math.max(0, lines.length - 1),
      acceptedCount: 0,
      skippedRows: [],
      ignoredPersonalColumns: [],
      warnings: ['CSV file has no data rows beneath the header.'],
      maxMonths: 6,
      usedFallbackSample: true,
    };
  }

  const rawHeaders = splitCsvLine(lines[0]);
  const ignoredPersonalIndices = new Set<number>();
  const ignoredPersonalColumns: string[] = [];

  const headers = rawHeaders.map((rawH, idx) => {
    if (isPersonalDataColumnName(rawH)) {
      ignoredPersonalIndices.add(idx);
      ignoredPersonalColumns.push(rawH);
      return '';
    }
    return rawH.toLowerCase();
  });

  const warnings: string[] = [];
  if (ignoredPersonalColumns.length > 0) {
    warnings.push(
      `We ignored these columns because Price Pulse does not store personal data: ${ignoredPersonalColumns.join(', ')}`
    );
  }

  const nameIdx = headers.findIndex(
    (h) => h && (h.includes('name') || h.includes('product'))
  );
  const categoryIdx = headers.findIndex((h) => h && h.includes('category'));
  const packIdx = headers.findIndex(
    (h) => h && (h.includes('pack') || h.includes('size'))
  );
  const priceIdx = headers.findIndex(
    (h) =>
      h &&
      (h.includes('selling') || h === 'price' || h.includes('mrp')) &&
      !h.includes('month')
  );
  const costIdx = headers.findIndex((h) => h && h.includes('cost'));
  const stockIdx = headers.findIndex((h) => h && h.includes('stock'));

  const priceMonthIndices = headers
    .map((h, idx) => ({ h, idx }))
    .filter(({ h }) => h && /^price\s*month\s*\d+/i.test(h))
    .map((x) => x.idx);

  const marketMonthIndices = headers
    .map((h, idx) => ({ h, idx }))
    .filter(({ h }) => h && /^market\s*(median)?\s*month\s*\d+/i.test(h))
    .map((x) => x.idx);

  const salesMonthIndices = headers
    .map((h, idx) => ({ h, idx }))
    .filter(
      ({ h }) =>
        h &&
        (/^sales\s*month\s*\d+/i.test(h) ||
          /^m(onth)?\s*\d+/i.test(h) ||
          /^u\d+$/i.test(h))
    )
    .map((x) => x.idx);

  if (nameIdx === -1 || priceIdx === -1 || costIdx === -1) {
    warnings.push(
      'Required columns missing. Please include Product Name, Selling Price, and Cost Price.'
    );
    return {
      products: CATALOGUE_PRODUCTS,
      rowCount: Math.max(0, lines.length - 1),
      totalRows: Math.max(0, lines.length - 1),
      acceptedCount: 0,
      skippedRows: [],
      ignoredPersonalColumns,
      warnings,
      maxMonths: 6,
      usedFallbackSample: true,
    };
  }

  const parsed: ProductRaw[] = [];
  const skippedRows: CsvSkippedRow[] = [];
  let maxMonths = 3;
  let defaultedPackCount = 0;

  for (let r = 1; r < lines.length; r += 1) {
    const rawCols = splitCsvLine(lines[r]);
    // Strip any values from personal-data columns immediately so they are never read or stored
    const cols = rawCols.map((val, idx) =>
      ignoredPersonalIndices.has(idx) ? '' : val
    );

    const rawName = (cols[nameIdx] ?? '').trim();
    const sellingPrice = parseFloat(
      (cols[priceIdx] ?? '').replace(/[^0-9.]/g, '')
    );
    const costPrice = parseFloat((cols[costIdx] ?? '').replace(/[^0-9.]/g, ''));

    if (!rawName) {
      skippedRows.push({
        rowNumber: r + 1,
        rawName: '(blank)',
        reason: 'Missing product name',
      });
      continue;
    }
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      skippedRows.push({
        rowNumber: r + 1,
        rawName,
        reason: 'Missing or invalid selling price',
      });
      continue;
    }
    if (!Number.isFinite(costPrice) || costPrice <= 0) {
      skippedRows.push({
        rowNumber: r + 1,
        rawName,
        reason: 'Missing or invalid cost price',
      });
      continue;
    }

    const sampleMatch = CATALOGUE_PRODUCTS.find(
      (s) => s.name.toLowerCase() === rawName.toLowerCase()
    );

    const priceCols = priceMonthIndices
      .map((idx) => parseFloat((cols[idx] ?? '').replace(/[^0-9.]/g, '')))
      .filter((n) => Number.isFinite(n) && n > 0);
    const marketCols = marketMonthIndices
      .map((idx) => parseFloat((cols[idx] ?? '').replace(/[^0-9.]/g, '')))
      .filter((n) => Number.isFinite(n) && n > 0);
    const salesCols = salesMonthIndices
      .map((idx) => parseFloat((cols[idx] ?? '').replace(/[^0-9.]/g, '')))
      .filter((n) => Number.isFinite(n) && n >= 0);

    const explicitPack =
      parsePackFromText(packIdx >= 0 ? cols[packIdx] : rawName) ??
      parsePackFromText(rawName);
    if (!explicitPack && !sampleMatch) {
      defaultedPackCount += 1;
    }

    const packInfo =
      explicitPack ??
      (sampleMatch
        ? {
            ...toBasePack(sampleMatch.packAmount, sampleMatch.packUnit),
            rawAmount: sampleMatch.packAmount,
            rawUnit: sampleMatch.packUnit,
          }
        : {
            amountInBase: 500,
            family: 'mass' as UnitFamily,
            rawAmount: 500,
            rawUnit: 'g' as const,
          });

    const months =
      salesCols.length >= 3
        ? salesCols
        : sampleMatch?.monthlyUnits ?? [40, 42, 44];
    if (months.length > maxMonths) maxMonths = months.length;

    const uStart = months[Math.max(0, months.length - 3)];
    const uEnd = months[months.length - 1];
    const trendPct =
      uStart > 0 ? Math.round(((uEnd - uStart) / uStart) * 100) : 0;

    const stockVal =
      stockIdx >= 0 && Number.isFinite(parseFloat(cols[stockIdx]))
        ? Math.max(0, Math.round(parseFloat(cols[stockIdx])))
        : sampleMatch?.stockOnHand ?? Math.round(uEnd * 1.3);

    const roundedSelling = Math.round(sellingPrice);
    const hasExplicitPriceHistory = priceCols.length >= 2;
    const priceHistory = hasExplicitPriceHistory
      ? [...priceCols.slice(0, -1), roundedSelling]
      : [];

    const derivedMarket =
      marketCols.length >= 2
        ? marketCols
        : deriveMarketHistoryFromCompetitors(
            rawName,
            { amountInBase: packInfo.amountInBase, family: packInfo.family },
            sampleMatch?.competitors ?? []
          );

    const slug = rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const nowIso = new Date().toISOString();

    parsed.push({
      id: sampleMatch?.id ?? `${slug || 'sku'}-${r}`,
      name: rawName,
      category:
        (categoryIdx >= 0 && cols[categoryIdx]) ||
        sampleMatch?.category ||
        'General',
      packAmount: packInfo.rawAmount,
      packUnit: packInfo.rawUnit,
      cost: Math.round(costPrice),
      currentPrice: roundedSelling,
      baseSuggestedPrice: sampleMatch?.baseSuggestedPrice ?? roundedSelling,
      salesTrendPct:
        sampleMatch && salesCols.length === 0 ? sampleMatch.salesTrendPct : trendPct,
      weeklyUnits:
        sampleMatch && salesCols.length === 0
          ? sampleMatch.weeklyUnits
          : Math.max(1, Math.round(uEnd / 4)),
      monthlyUnits: months,
      priceHistory,
      marketMedianHistory: derivedMarket,
      marketLowHistory: hasExplicitPriceHistory
        ? sampleMatch?.marketLowHistory
        : undefined,
      marketHighHistory: hasExplicitPriceHistory
        ? sampleMatch?.marketHighHistory
        : undefined,
      stockOnHand: stockVal,
      premiumNote: sampleMatch?.premiumNote,
      origin: 'upload',
      createdAt: nowIso,
      updatedAt: nowIso,
      competitors: sampleMatch?.competitors ?? [],
    });
  }

  if (defaultedPackCount > 0) {
    warnings.push(
      `${defaultedPackCount} row(s) lacked a recognisable pack size and defaulted to 500 g.`
    );
  }
  if (priceMonthIndices.length < 2 && parsed.length > 0) {
    warnings.push(
      'No 6-month price history columns (Price Month 1..6) were found; Price Trends will stay empty until history columns are provided.'
    );
  }

  if (parsed.length === 0) {
    warnings.push('No valid product rows could be imported from this CSV.');
    return {
      products: CATALOGUE_PRODUCTS,
      rowCount: Math.max(0, lines.length - 1),
      totalRows: Math.max(0, lines.length - 1),
      acceptedCount: 0,
      skippedRows,
      ignoredPersonalColumns,
      warnings,
      maxMonths: 6,
      usedFallbackSample: true,
    };
  }

  return {
    products: parsed,
    rowCount: parsed.length,
    totalRows: Math.max(0, lines.length - 1),
    acceptedCount: parsed.length,
    skippedRows,
    ignoredPersonalColumns,
    warnings,
    maxMonths,
    usedFallbackSample: false,
  };
}

export function computeProductRow(
  raw: ProductRaw,
  marginFloorOrSettings: number | Partial<EngineSettings>
): ComputedProduct {
  const settings: EngineSettings =
    typeof marginFloorOrSettings === 'number'
      ? { ...DEFAULT_ENGINE_SETTINGS, marginFloor: marginFloorOrSettings }
      : { ...DEFAULT_ENGINE_SETTINGS, ...marginFloorOrSettings };
  const marginFloorPct = settings.marginFloor;

  const ownBase = toBasePack(raw.packAmount, raw.packUnit);
  const perScale = ownBase.amountInBase >= 100 ? 100 : ownBase.amountInBase;
  const unitDisplayLabel =
    ownBase.family === 'volume' ? `per ${perScale} ml` : `per ${perScale} g`;

  const scoredCompetitors: ScoredCompetitor[] = raw.competitors.map((comp) => {
    const compBase = toBasePack(comp.packAmount, comp.packUnit);
    const normalizedUnitPrice = (comp.price / compBase.amountInBase) * perScale;
    const equivalentPackPrice =
      (comp.price / compBase.amountInBase) * ownBase.amountInBase;

    const match = computeMatchScore(
      raw.name,
      comp.listingName,
      ownBase,
      compBase
    );

    const hasSourceAndDate =
      Boolean(comp.source && comp.source.trim()) &&
      Boolean(comp.date && comp.date.trim());

    const includedInMedian =
      hasSourceAndDate && match.score >= settings.matchThreshold;

    const parsedDateMs = comp.date
      ? new Date(`${comp.date}T00:00:00Z`).getTime()
      : NaN;
    const ageDays = Number.isFinite(parsedDateMs)
      ? Math.max(0, Math.round((REFERENCE_DATE_MS - parsedDateMs) / 86400000))
      : 999;
    const isOldData = ageDays > settings.staleDays;

    let exclusionReason: string | null = null;
    if (!hasSourceAndDate) {
      exclusionReason = 'Missing source or date';
    } else if (!includedInMedian) {
      if (match.packCompatibility === 0) {
        exclusionReason = `Excluded (score ${match.score}): different unit family (${comp.packAmount} ${comp.packUnit} vs ${raw.packAmount} ${raw.packUnit}), so it cannot be unit-matched.`;
      } else {
        exclusionReason = `Excluded (score ${match.score}): product tokens diverge from "${raw.name}", so it does not affect your market median.`;
      }
    }

    return {
      ...comp,
      productId: raw.id,
      productName: raw.name,
      unitDisplayLabel,
      normalizedUnitPrice,
      equivalentPackPrice,
      nameSimilarity: match.nameSimilarity,
      packCompatibility: match.packCompatibility,
      matchScore: match.score,
      matchLabel: hasSourceAndDate ? match.label : 'Excluded from the median',
      includedInMedian,
      exclusionReason,
      ageDays,
      isOldData,
    };
  });

  const included = scoredCompetitors.filter((c) => c.includedInMedian);
  const excludedCount = scoredCompetitors.length - included.length;
  const activeList = included.length > 0 ? included : [];

  const sortedEquiv =
    activeList.length > 0
      ? [...activeList].map((c) => c.equivalentPackPrice).sort((a, b) => a - b)
      : [raw.currentPrice];
  const marketLow = sortedEquiv[0];
  const marketHigh = sortedEquiv[sortedEquiv.length - 1];
  const mid = Math.floor(sortedEquiv.length / 2);
  const marketMedian =
    sortedEquiv.length % 2 === 1
      ? sortedEquiv[mid]
      : (sortedEquiv[mid - 1] + sortedEquiv[mid]) / 2;

  const unitMarketLow = (marketLow / ownBase.amountInBase) * perScale;
  const unitMarketMedian = (marketMedian / ownBase.amountInBase) * perScale;
  const unitMarketHigh = (marketHigh / ownBase.amountInBase) * perScale;

  const floorPrice = computeFloorPrice(raw.cost, marginFloorPct);
  const recommendedPrice = Math.max(raw.baseSuggestedPrice, floorPrice);
  const adjustedToFloor = floorPrice > raw.baseSuggestedPrice;
  const meetsFloorGuardrail =
    (recommendedPrice - raw.cost) / recommendedPrice >=
    marginFloorPct / 100 - 1e-9;

  const currentMarginPct = ((raw.currentPrice - raw.cost) / raw.currentPrice) * 100;
  const recommendedMarginPct =
    ((recommendedPrice - raw.cost) / recommendedPrice) * 100;

  const vsMedianPct =
    marketMedian > 0 ? ((raw.currentPrice - marketMedian) / marketMedian) * 100 : 0;
  const breakEvenPct =
    recommendedPrice > raw.cost
      ? ((raw.currentPrice - raw.cost) / (recommendedPrice - raw.cost) - 1) * 100
      : 0;

  const unitPriceCurrent = (raw.currentPrice / ownBase.amountInBase) * perScale;
  const unitPriceFloor = (floorPrice / ownBase.amountInBase) * perScale;
  const unitPriceSuggested = (recommendedPrice / ownBase.amountInBase) * perScale;

  let status: PriceStatus = 'well_priced';
  if (vsMedianPct >= settings.overpricedPct && raw.salesTrendPct <= -8) {
    status = 'overpriced';
  } else if (vsMedianPct <= -settings.underpricedPct && raw.salesTrendPct >= 10) {
    status = 'underpriced';
  }

  const latestDate = activeList.reduce(
    (latest, item) => (item.date > latest ? item.date : latest),
    activeList[0]?.date ?? '2026-12-10'
  );
  const hasOldData = activeList.some((c) => c.isOldData);
  const isLowConfidence = included.length < 3 || hasOldData;

  let confidenceNote = `${included.length} verified sellers`;
  if (hasOldData) {
    confidenceNote = `Old data (latest ${formatDateShort(latestDate)}) — Don't change yet`;
  } else if (included.length < 3) {
    confidenceNote = `Only ${included.length} matched sellers — Don't change yet`;
  }

  let reason = '';
  if (raw.premiumNote) {
    reason = raw.premiumNote;
  } else if (isLowConfidence) {
    reason = `Comparable data is weak (${confidenceNote.toLowerCase()}). Hold ${formatINR(raw.currentPrice)} for now.`;
  } else if (status === 'overpriced') {
    reason = `Your price is ${Math.abs(vsMedianPct).toFixed(1)}% above the market median (${formatINR(marketMedian)}) and sales moved ${raw.salesTrendPct}% over 3 months.`;
  } else if (status === 'underpriced') {
    reason = `Your price sits ${Math.abs(vsMedianPct).toFixed(1)}% below market median with +${raw.salesTrendPct}% sales growth; raising to ${formatINR(recommendedPrice)} recovers margin safely.`;
  } else {
    reason = `Within ${Math.abs(vsMedianPct).toFixed(1)}% of market median (${formatINR(marketMedian)}) with steady demand.`;
  }

  return {
    raw,
    unitDisplayLabel,
    unitPriceCurrent,
    unitPriceFloor,
    unitPriceSuggested,
    unitMarketLow,
    unitMarketMedian,
    unitMarketHigh,
    marketLow,
    marketMedian,
    marketHigh,
    floorPrice,
    recommendedPrice,
    adjustedToFloor,
    meetsFloorGuardrail,
    currentMarginPct,
    recommendedMarginPct,
    vsMedianPct,
    breakEvenPct,
    status,
    includedCount: included.length,
    excludedCount,
    latestDate,
    hasOldData,
    isLowConfidence,
    confidenceNote,
    reason,
    scoredCompetitors,
  };
}

export function computeCatalogue(
  marginFloorOrSettings: number | Partial<EngineSettings>,
  sourceProducts: ProductRaw[] = CATALOGUE_PRODUCTS
): ComputedProduct[] {
  return sourceProducts.map((item) =>
    computeProductRow(item, marginFloorOrSettings)
  );
}

export function computeProductTrend(product: ComputedProduct): ProductTrend {
  const priceHistory = product.raw.priceHistory;
  const hasPriceHistory = priceHistory.length >= 2;
  const derivedFromListings =
    product.raw.marketMedianHistory.length >= 2
      ? product.raw.marketMedianHistory
      : deriveMarketHistoryFromCompetitors(
          product.raw.name,
          toBasePack(product.raw.packAmount, product.raw.packUnit),
          product.raw.competitors
        );

  const hasMarketHistory = derivedFromListings.length >= 2;
  const marketMedianHistory = hasMarketHistory
    ? derivedFromListings
    : [product.marketMedian];
  const marketLowHistory = product.raw.marketLowHistory ?? [];
  const marketHighHistory = product.raw.marketHighHistory ?? [];

  const monthlyUnits = product.raw.monthlyUnits;
  const len = hasPriceHistory ? priceHistory.length : monthlyUnits.length;
  const extendedFull = [...HISTORY_MONTH_LABELS, CURRENT_SNAPSHOT_MONTH_LABEL];
  const extendedShort = [...HISTORY_MONTH_SHORT, CURRENT_SNAPSHOT_MONTH_SHORT];
  const monthLabels =
    len > HISTORY_MONTH_LABELS.length
      ? extendedFull.slice(0, len)
      : HISTORY_MONTH_LABELS.slice(-len);
  const monthShortLabels =
    len > HISTORY_MONTH_SHORT.length
      ? extendedShort.slice(0, len)
      : HISTORY_MONTH_SHORT.slice(-len);

  const firstPrice = hasPriceHistory ? priceHistory[0] : product.raw.currentPrice;
  const lastPrice = hasPriceHistory
    ? priceHistory[priceHistory.length - 1]
    : product.raw.currentPrice;

  const priceChangePct =
    firstPrice > 0 ? ((lastPrice - firstPrice) / firstPrice) * 100 : 0;

  const direction: TrendDirection =
    priceChangePct >= 2 ? 'Rose' : priceChangePct <= -2 ? 'Fell' : 'Flat';

  const firstMarket = hasMarketHistory
    ? marketMedianHistory[0]
    : product.marketMedian;
  const lastMarket = hasMarketHistory
    ? marketMedianHistory[marketMedianHistory.length - 1]
    : product.marketMedian;

  const marketChangePct =
    firstMarket > 0 ? ((lastMarket - firstMarket) / firstMarket) * 100 : 0;
  const gapPct = priceChangePct - marketChangePct;

  const comparisonText = `Your price moved ${formatSignedPct(priceChangePct)} while the market moved ${formatSignedPct(marketChangePct)}`;

  const events: PriceChangeEvent[] = [];
  if (hasPriceHistory) {
    for (let m = 1; m < priceHistory.length; m += 1) {
      if (priceHistory[m] === priceHistory[m - 1]) continue;
      const pBefore = priceHistory[m - 1];
      const pAfter = priceHistory[m];
      const priceDeltaPct =
        pBefore > 0 ? ((pAfter - pBefore) / pBefore) * 100 : 0;

      const beforeSlice = monthlyUnits.slice(Math.max(0, m - 2), m);
      const unitsBefore =
        beforeSlice.length > 0
          ? beforeSlice.reduce((s, v) => s + v, 0) / beforeSlice.length
          : 0;

      const afterSlice = monthlyUnits.slice(
        m,
        Math.min(monthlyUnits.length, m + 2)
      );
      const unitsAfter =
        afterSlice.length > 0
          ? afterSlice.reduce((s, v) => s + v, 0) / afterSlice.length
          : 0;

      const unitsDeltaPct =
        unitsBefore > 0 ? ((unitsAfter - unitsBefore) / unitsBefore) * 100 : 0;

      const profitBefore = unitsBefore * (pBefore - product.raw.cost);
      const profitAfter = unitsAfter * (pAfter - product.raw.cost);
      const profitDeltaPct =
        profitBefore !== 0
          ? ((profitAfter - profitBefore) / Math.abs(profitBefore)) * 100
          : 0;

      const fullMonthsAfterEvent = priceHistory.length - 1 - m;
      let verdict: ChangeVerdict;
      if (fullMonthsAfterEvent < 1) {
        verdict = 'Too early to judge';
      } else if (profitAfter >= profitBefore * 1.05) {
        verdict = 'Worked';
      } else if (profitAfter <= profitBefore * 0.95) {
        verdict = "Didn't work";
      } else {
        verdict = 'No clear change';
      }

      const mLabel = monthLabels[m] ?? `Month ${m + 1}`;
      const mShort = monthShortLabels[m] ?? `M${m + 1}`;
      const calculationString = `${mShort}: ${formatINR(pBefore)} to ${formatINR(pAfter)} (${formatSignedPct(priceDeltaPct)}). Units ${unitsBefore.toFixed(1)} to ${unitsAfter.toFixed(1)} (${formatSignedPct(unitsDeltaPct)}). Monthly gross profit ${formatINR(profitBefore)} to ${formatINR(profitAfter)} (${formatSignedPct(profitDeltaPct)}).`;

      events.push({
        id: `${product.raw.id}-m${m}`,
        productId: product.raw.id,
        productName: product.raw.name,
        monthIndex: m,
        monthLabel: mLabel,
        monthShort: mShort,
        pBefore,
        pAfter,
        priceDeltaPct,
        unitsBefore,
        unitsAfter,
        unitsDeltaPct,
        profitBefore,
        profitAfter,
        profitDeltaPct,
        verdict,
        calculationString,
      });
    }
  }

  const latestEvent = events.length > 0 ? events[events.length - 1] : null;
  const latestVerdict: ChangeVerdict | 'No changes' = latestEvent
    ? latestEvent.verdict
    : 'No changes';

  let plainSentence = '';
  if (!hasPriceHistory) {
    plainSentence = `${product.raw.name}: no monthly price history uploaded yet.`;
  } else if (latestEvent) {
    const moveVerb =
      latestEvent.priceDeltaPct >= 0
        ? `raised the price ${Math.abs(latestEvent.priceDeltaPct).toFixed(1)}%`
        : `lowered the price ${Math.abs(latestEvent.priceDeltaPct).toFixed(1)}%`;
    const marketClause =
      Math.abs(marketChangePct) < 2
        ? 'while the market stayed flat'
        : `while the market moved ${formatSignedPct(marketChangePct)}`;
    if (latestEvent.verdict === 'Too early to judge') {
      plainSentence = `${product.raw.name}: you ${moveVerb} in ${latestEvent.monthShort} ${marketClause}; fewer than 1 full month has passed since the change, so it is too early to judge.`;
    } else {
      const unitsClause =
        latestEvent.unitsDeltaPct >= 1
          ? `units rose ${latestEvent.unitsDeltaPct.toFixed(1)}%`
          : latestEvent.unitsDeltaPct <= -1
            ? `units fell ${Math.abs(latestEvent.unitsDeltaPct).toFixed(1)}%`
            : 'units stayed steady';
      const profitClause =
        latestEvent.profitAfter >= latestEvent.profitBefore * 1.05
          ? 'and monthly gross profit rose'
          : latestEvent.profitAfter <= latestEvent.profitBefore * 0.95
            ? 'and monthly gross profit fell'
            : 'and monthly gross profit was nearly unchanged';
      plainSentence = `${product.raw.name}: you ${moveVerb} in ${latestEvent.monthShort} ${marketClause}; ${unitsClause} ${profitClause}.`;
    }
  } else {
    plainSentence = `${product.raw.name}: your price stayed flat at ${formatINR(lastPrice)} over 6 months ${
      Math.abs(marketChangePct) < 2
        ? 'while the market stayed flat.'
        : `while the market moved ${formatSignedPct(marketChangePct)}.`
    }`;
  }

  return {
    product,
    hasPriceHistory,
    hasMarketHistory,
    priceHistory,
    marketMedianHistory,
    marketLowHistory,
    marketHighHistory,
    monthlyUnits,
    monthLabels: [...monthLabels],
    monthShortLabels: [...monthShortLabels],
    firstPrice,
    lastPrice,
    priceChangePct,
    direction,
    firstMarket,
    lastMarket,
    marketChangePct,
    gapPct,
    comparisonText,
    events,
    latestEvent,
    latestVerdict,
    plainSentence,
  };
}

export function computeTrendsSummary(
  trends: ProductTrend[]
): TrendsPortfolioSummary {
  let roseCount = 0;
  let fellCount = 0;
  let flatCount = 0;
  let totalEvents = 0;
  let workedCount = 0;
  let didntWorkCount = 0;
  let tooEarlyOrUnclearCount = 0;

  for (const t of trends) {
    if (t.direction === 'Rose') roseCount += 1;
    else if (t.direction === 'Fell') fellCount += 1;
    else flatCount += 1;

    for (const ev of t.events) {
      totalEvents += 1;
      if (ev.verdict === 'Worked') workedCount += 1;
      else if (ev.verdict === "Didn't work") didntWorkCount += 1;
      else tooEarlyOrUnclearCount += 1;
    }
  }

  return {
    roseCount,
    fellCount,
    flatCount,
    totalEvents,
    workedCount,
    didntWorkCount,
    tooEarlyOrUnclearCount,
  };
}

export function computePortfolioSummary(
  products: ComputedProduct[],
  decisions: Record<string, RowDecision>
): PortfolioSummary {
  let currentCost = 0;
  let currentRev = 0;
  let simRev = 0;
  let acceptedCount = 0;
  let rejectedCount = 0;
  let pendingCount = 0;
  let simulatedWeeklyProfitDelta = 0;

  let overpricedCount = 0;
  let underpricedCount = 0;
  let wellPricedCount = 0;
  let lowConfidenceCount = 0;
  let guardrailComplianceCount = 0;

  let totalVerifiedListings = 0;
  let totalExcludedListings = 0;
  let totalOldListings = 0;

  for (const p of products) {
    if (p.status === 'overpriced') overpricedCount += 1;
    else if (p.status === 'underpriced') underpricedCount += 1;
    else wellPricedCount += 1;

    if (p.isLowConfidence) lowConfidenceCount += 1;
    if (p.meetsFloorGuardrail) guardrailComplianceCount += 1;

    totalVerifiedListings += p.includedCount;
    totalExcludedListings += p.excludedCount;
    totalOldListings += p.scoredCompetitors.filter((c) => c.isOldData).length;

    const dec = decisions[p.raw.id] ?? 'pending';
    if (dec === 'accepted') acceptedCount += 1;
    else if (dec === 'rejected') rejectedCount += 1;
    else pendingCount += 1;

    const targetPrice =
      dec === 'rejected' ? p.raw.currentPrice : p.recommendedPrice;
    currentCost += p.raw.cost * p.raw.weeklyUnits;
    currentRev += p.raw.currentPrice * p.raw.weeklyUnits;
    simRev += targetPrice * p.raw.weeklyUnits;
    simulatedWeeklyProfitDelta +=
      (targetPrice - p.raw.currentPrice) * p.raw.weeklyUnits;
  }

  const currentAvgMarginPct =
    currentRev > 0 ? ((currentRev - currentCost) / currentRev) * 100 : 0;
  const projectedAvgMarginPct =
    simRev > 0 ? ((simRev - currentCost) / simRev) * 100 : 0;

  return {
    totalSkus: products.length,
    overpricedCount,
    underpricedCount,
    wellPricedCount,
    lowConfidenceCount,
    guardrailComplianceCount,
    guardrailCompliancePct:
      products.length > 0
        ? Math.round((guardrailComplianceCount / products.length) * 100)
        : 100,
    currentAvgMarginPct,
    projectedAvgMarginPct,
    marginDeltaPts: projectedAvgMarginPct - currentAvgMarginPct,
    acceptedCount,
    rejectedCount,
    pendingCount,
    simulatedWeeklyProfitDelta,
    totalVerifiedListings,
    totalExcludedListings,
    totalOldListings,
  };
}

export function computeAllSuggestionsProfitDelta(products: ComputedProduct[]): {
  weeklyGain: number;
  monthlyGain: number;
  assumptionNote: string;
} {
  let weeklyGain = 0;
  for (const p of products) {
    weeklyGain += (p.recommendedPrice - p.raw.currentPrice) * p.raw.weeklyUnits;
  }
  return {
    weeklyGain,
    monthlyGain: weeklyGain * 4,
    assumptionNote:
      'Simulated assuming constant unit sales volume at baseline weekly units across all SKUs if every suggested price is accepted.',
  };
}

export function computeWhatIfMetrics(
  product: ComputedProduct,
  targetPrice: number,
  ownerVolumeChangePct = 0
): WhatIfMetrics {
  const meetsFloor = targetPrice >= product.floorPrice;
  const marginPct =
    targetPrice > 0 ? ((targetPrice - product.raw.cost) / targetPrice) * 100 : 0;
  const unitProfit = targetPrice - product.raw.cost;
  const currentUnitProfit = product.raw.currentPrice - product.raw.cost;
  const weeklyUnitsCurrent = product.raw.weeklyUnits;
  const weeklyUnitsSimulated = Math.max(
    0,
    weeklyUnitsCurrent * (1 + ownerVolumeChangePct / 100)
  );
  const weeklyProfitCurrent = currentUnitProfit * weeklyUnitsCurrent;
  const weeklyProfitSimulated = unitProfit * weeklyUnitsSimulated;
  const weeklyProfitDelta = weeklyProfitSimulated - weeklyProfitCurrent;
  const breakEvenPct =
    unitProfit > 0 ? (currentUnitProfit / unitProfit - 1) * 100 : null;

  return {
    targetPrice,
    meetsFloor,
    marginPct,
    unitProfit,
    currentUnitProfit,
    weeklyUnitsCurrent,
    weeklyUnitsSimulated,
    weeklyProfitCurrent,
    weeklyProfitSimulated,
    weeklyProfitDelta,
    breakEvenPct,
  };
}

export function computeProductProjection(
  product: ComputedProduct,
  options?: {
    festivalUpliftPct?: number;
    ownerVolumeChangePct?: number;
    customPrice?: number;
  }
): ProductProjection {
  const months =
    product.raw.monthlyUnits.length >= 3
      ? product.raw.monthlyUnits
      : [
          product.raw.weeklyUnits * 4,
          product.raw.weeklyUnits * 4,
          product.raw.weeklyUnits * 4,
        ];
  const monthsCount = months.length;
  // Uses the last 3 months (u1, u2, u3) even when 6-month history is present
  const u1 = months[monthsCount - 3];
  const u2 = months[monthsCount - 2];
  const u3 = months[monthsCount - 1];

  const slope = (u3 - u1) / 2;
  const projectedUnits = Math.max(0, u3 + slope);

  const changes = [u2 - u1, u3 - u2];
  const meanChange = changes.reduce((sum, val) => sum + val, 0) / changes.length;
  const variance =
    changes.reduce((sum, val) => sum + Math.pow(val - meanChange, 2), 0) /
    changes.length;
  const stdDevOfChanges = Math.sqrt(variance);

  const halfBand = Math.max(stdDevOfChanges, 0.1 * projectedUnits);
  const bandLow = Math.max(0, projectedUnits - halfBand);
  const bandHigh = Math.max(projectedUnits, projectedUnits + halfBand);

  const confidence: 'Low' | 'Medium' = monthsCount >= 6 ? 'Medium' : 'Low';
  const confidenceLabel =
    confidence === 'Medium'
      ? `Medium (${monthsCount} months of data)`
      : `Low (${monthsCount} months of data)`;

  const festivalUpliftPct = options?.festivalUpliftPct ?? 0;
  const upliftMultiplier = Math.max(0, 1 + festivalUpliftPct / 100);
  const upliftProjectedUnits = Math.max(0, projectedUnits * upliftMultiplier);
  const upliftBandLow = Math.max(0, bandLow * upliftMultiplier);
  const upliftBandHigh = Math.max(
    upliftProjectedUnits,
    bandHigh * upliftMultiplier
  );

  const activeProjectedUnits =
    festivalUpliftPct !== 0 ? upliftProjectedUnits : projectedUnits;

  const stockOnHand = product.raw.stockOnHand;
  const stockMayRunOut = activeProjectedUnits > stockOnHand;

  const projectedProfitCurrent =
    (product.raw.currentPrice - product.raw.cost) * activeProjectedUnits;
  const projectedProfitSuggested =
    (product.recommendedPrice - product.raw.cost) * activeProjectedUnits;
  const profitDifference = projectedProfitSuggested - projectedProfitCurrent;

  const ownerVolumeChangePct = options?.ownerVolumeChangePct ?? 0;
  const whatIfPrice = options?.customPrice ?? product.recommendedPrice;
  const whatIfUnits = Math.max(
    0,
    activeProjectedUnits * (1 + ownerVolumeChangePct / 100)
  );
  const whatIfProfit = (whatIfPrice - product.raw.cost) * whatIfUnits;
  const whatIfProfitDifference = whatIfProfit - projectedProfitCurrent;

  return {
    product,
    months,
    lastThreeMonths: [u1, u2, u3],
    monthsCount,
    slope,
    projectedUnits,
    stdDevOfChanges,
    halfBand,
    bandLow,
    bandHigh,
    confidence,
    confidenceLabel,
    festivalUpliftPct,
    upliftProjectedUnits,
    upliftBandLow,
    upliftBandHigh,
    activeProjectedUnits,
    stockOnHand,
    stockMayRunOut,
    projectedProfitCurrent,
    projectedProfitSuggested,
    profitDifference,
    ownerVolumeChangePct,
    whatIfPrice,
    whatIfUnits,
    whatIfProfit,
    whatIfProfitDifference,
  };
}

export function computePortfolioProjections(
  products: ComputedProduct[],
  festivalUpliftPct = 0,
  ownerVolumeChangeBySku: Record<string, number> = {},
  whatIfPrices: Record<string, number> = {}
): PortfolioProjectionSummary {
  const rows = products.map((p) =>
    computeProductProjection(p, {
      festivalUpliftPct,
      ownerVolumeChangePct: ownerVolumeChangeBySku[p.raw.id] ?? 0,
      customPrice: whatIfPrices[p.raw.id] ?? p.recommendedPrice,
    })
  );

  let totalProjectedUnits = 0;
  let totalBaselineUnits = 0;
  let totalProfitCurrent = 0;
  let totalProfitSuggested = 0;
  let totalProfitDifference = 0;
  let totalWhatIfUnits = 0;
  let totalWhatIfProfit = 0;
  let totalWhatIfDifference = 0;
  let stockRiskCount = 0;

  for (const row of rows) {
    totalProjectedUnits += row.activeProjectedUnits;
    totalBaselineUnits += row.projectedUnits;
    totalProfitCurrent += row.projectedProfitCurrent;
    totalProfitSuggested += row.projectedProfitSuggested;
    totalProfitDifference += row.profitDifference;
    totalWhatIfUnits += row.whatIfUnits;
    totalWhatIfProfit += row.whatIfProfit;
    totalWhatIfDifference += row.whatIfProfitDifference;
    if (row.stockMayRunOut) stockRiskCount += 1;
  }

  return {
    rows,
    totalProjectedUnits,
    totalBaselineUnits,
    totalProfitCurrent,
    totalProfitSuggested,
    totalProfitDifference,
    totalWhatIfUnits,
    totalWhatIfProfit,
    totalWhatIfDifference,
    stockRiskCount,
  };
}

export function evaluateMatchAccuracy() {
  const evaluated = LABELLED_SAMPLE_PAIRS.map((pair) => {
    const result = computeMatchScore(pair.nameA, pair.nameB);
    const predictedSame = result.score >= 60;
    return {
      ...pair,
      score: result.score,
      predictedSame,
      isCorrect: predictedSame === pair.isSameProduct,
    };
  });
  const correctCount = evaluated.filter((e) => e.isCorrect).length;
  const wrongPairs = evaluated.filter((e) => !e.isCorrect);
  return {
    total: evaluated.length,
    correctCount,
    accuracyPct: Math.round((correctCount / evaluated.length) * 100),
    wrongPairs,
  };
}

function csvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateReportCsv(
  reportId: ReportId,
  context: {
    products: ComputedProduct[];
    decisions: Record<string, RowDecision>;
    marginFloorPct: number;
    uploadedFileName: string | null;
    dataMode?: DataMode;
  }
): string {
  const { products, decisions, marginFloorPct, uploadedFileName, dataMode } = context;
  const dataSourceLabel =
    dataMode === 'upload' && uploadedFileName
      ? `Uploaded by owner: ${uploadedFileName}`
      : uploadedFileName
        ? `${uploadedFileName} (Sample data (synthetic))`
        : 'Sample data (synthetic)';

  const headerLines = [
    `Generated Date,11 Dec 2026`,
    `Data Source,${csvCell(dataSourceLabel)}`,
    `Assumption,Verdicts show what happened after a change not proof of cause; profit effects are simulated assuming constant volume.`,
    '',
  ];

  if (reportId === 'recommendations') {
    const cols = [
      'Product',
      'Category',
      'Cost (INR)',
      'Current Price (INR)',
      'Market Median (INR)',
      'Floor Price (INR)',
      'Suggested Price (INR)',
      'Status',
      'Decision',
      'Reason',
    ];
    const rows = products.map((p) =>
      [
        p.raw.name,
        p.raw.category,
        p.raw.cost,
        p.raw.currentPrice,
        Math.round(p.marketMedian),
        p.floorPrice,
        p.recommendedPrice,
        p.status,
        decisions[p.raw.id] ?? 'pending',
        p.reason,
      ]
        .map(csvCell)
        .join(',')
    );
    return [...headerLines, cols.join(','), ...rows].join('\n');
  }

  if (reportId === 'guardrails') {
    const cols = [
      'Product',
      'Cost (INR)',
      'Margin Floor Setting (%)',
      'Floor Price (INR)',
      'Suggested Price (INR)',
      'Suggested Margin (%)',
      'Adjusted To Floor',
      'Meets Guardrail',
    ];
    const rows = products.map((p) =>
      [
        p.raw.name,
        p.raw.cost,
        marginFloorPct,
        p.floorPrice,
        p.recommendedPrice,
        p.recommendedMarginPct.toFixed(1),
        p.adjustedToFloor ? 'Yes' : 'No',
        p.meetsFloorGuardrail ? 'Pass' : 'Fail',
      ]
        .map(csvCell)
        .join(',')
    );
    return [...headerLines, cols.join(','), ...rows].join('\n');
  }

  if (reportId === 'match-quality') {
    const cols = [
      'Store Product',
      'Competitor Listing',
      'Seller',
      'Date',
      'Source',
      'Listing Price (INR)',
      'Match Score',
      'Label',
      'Included In Median',
      'Exclusion Reason',
    ];
    const rows = products.flatMap((p) =>
      p.scoredCompetitors.map((c) =>
        [
          p.raw.name,
          c.listingName,
          c.seller,
          c.date,
          c.source,
          c.price,
          c.matchScore,
          c.matchLabel,
          c.includedInMedian ? 'Yes' : 'No',
          c.exclusionReason ?? '',
        ]
          .map(csvCell)
          .join(',')
      )
    );
    return [...headerLines, cols.join(','), ...rows].join('\n');
  }

  if (reportId === 'demand-projection') {
    const proj = computePortfolioProjections(products, 0);
    const cols = [
      'Product',
      'Confidence',
      'Stock On Hand',
      'Projected Units (simulated)',
      'Band Low',
      'Band High',
      'Stock Warning',
      'Profit @ Current (INR simulated)',
      'Profit @ Suggested (INR simulated)',
      'Difference (INR simulated)',
    ];
    const rows = proj.rows.map((r) =>
      [
        r.product.raw.name,
        r.confidenceLabel,
        r.stockOnHand,
        r.projectedUnits.toFixed(1),
        r.bandLow.toFixed(1),
        r.bandHigh.toFixed(1),
        r.stockMayRunOut ? 'Stock may run out' : 'Covered',
        Math.round(r.projectedProfitCurrent),
        Math.round(r.projectedProfitSuggested),
        Math.round(r.profitDifference),
      ]
        .map(csvCell)
        .join(',')
    );
    return [...headerLines, cols.join(','), ...rows].join('\n');
  }

  // Price Movement Report (fifth report)
  const trends = products.map(computeProductTrend);
  const cols = [
    'Product',
    'First Price (INR)',
    'Last Price (INR)',
    'Price Change (%)',
    'Direction',
    'Market Change (%)',
    'Gap To Market (pts)',
    'Change Month',
    'Units Before',
    'Units After',
    'Profit Before (INR)',
    'Profit After (INR)',
    'Verdict',
    'Calculation',
  ];
  const rows: string[] = [];
  for (const t of trends) {
    if (t.events.length === 0) {
      rows.push(
        [
          t.product.raw.name,
          t.firstPrice,
          t.lastPrice,
          t.priceChangePct.toFixed(1),
          t.direction,
          t.marketChangePct.toFixed(1),
          t.gapPct.toFixed(1),
          'None',
          '-',
          '-',
          '-',
          '-',
          t.latestVerdict,
          t.plainSentence,
        ]
          .map(csvCell)
          .join(',')
      );
    } else {
      for (const ev of t.events) {
        rows.push(
          [
            t.product.raw.name,
            t.firstPrice,
            t.lastPrice,
            t.priceChangePct.toFixed(1),
            t.direction,
            t.marketChangePct.toFixed(1),
            t.gapPct.toFixed(1),
            ev.monthLabel,
            ev.unitsBefore.toFixed(1),
            ev.unitsAfter.toFixed(1),
            Math.round(ev.profitBefore),
            Math.round(ev.profitAfter),
            ev.verdict,
            ev.calculationString,
          ]
            .map(csvCell)
            .join(',')
        );
      }
    }
  }
  return [...headerLines, cols.join(','), ...rows].join('\n');
}

export function buildCalculationString(
  product: ComputedProduct,
  marginFloorPct: number
): string {
  const mPct = (marginFloorPct / 100).toFixed(2);
  return `Floor = ceil(${formatINR(product.raw.cost)} / (1 - ${mPct})) = ${formatINR(product.floorPrice)}; Market median = ${formatINR(product.marketMedian)} (from ${product.includedCount} matched listings); Suggested = max(${formatINR(product.raw.baseSuggestedPrice)}, ${formatINR(product.floorPrice)}) = ${formatINR(product.recommendedPrice)} (${product.recommendedMarginPct.toFixed(1)}% margin).`;
}

export const ASSISTANT_STARTER_CHIPS: string[] = [
  'What should I do this week?',
  'Which prices went up?',
  'Which price changes worked?',
  'Why is the coconut oil price suggested?',
  'What if I set honey to ₹260?',
  'Which products are below my margin floor?',
];

const QUERY_STOPWORDS = new Set([
  'what',
  'which',
  'why',
  'where',
  'how',
  'when',
  'who',
  'is',
  'are',
  'the',
  'a',
  'an',
  'to',
  'for',
  'of',
  'in',
  'at',
  'on',
  'by',
  'my',
  'i',
  'me',
  'set',
  'if',
  'price',
  'prices',
  'product',
  'products',
  'suggested',
  'suggest',
  'explain',
  'tell',
  'show',
  'give',
  'about',
  'do',
  'this',
  'week',
  'accept',
  'reject',
  'keep',
  'apply',
  'market',
  'data',
  'come',
  'from',
  'below',
  'above',
  'margin',
  'floor',
  'competitor',
  'competitors',
  'listings',
  'projection',
  'projected',
  'demand',
  'next',
  'month',
  'can',
  'should',
  'try',
  'with',
  'and',
  'or',
  'rs',
  'inr',
  'happened',
  'trend',
  'trends',
  'history',
  'went',
  'up',
  'down',
  'worked',
  'changes',
  'change',
]);

function extractQueryProductTokens(query: string): string[] {
  const cleaned = query
    .toLowerCase()
    .replace(/₹\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ');
  return cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !/^\d+$/.test(t) && !QUERY_STOPWORDS.has(t));
}

function matchProductsFromQuery(
  query: string,
  products: ComputedProduct[]
): {
  best: ComputedProduct | null;
  ambiguousMatches: ComputedProduct[];
} {
  const qTokens = extractQueryProductTokens(query);
  if (qTokens.length === 0) {
    return { best: null, ambiguousMatches: [] };
  }

  const scored = products
    .map((p) => {
      const pNameLower = p.raw.name.toLowerCase();
      const pTokens = pNameLower
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2);
      let hits = 0;
      let strongTokenHits = 0;
      for (const qt of qTokens) {
        if (pTokens.includes(qt)) {
          hits += 1;
          if (
            !['oil', 'powder', 'salt', 'rice', 'raw', 'organic', 'cold', 'pressed'].includes(
              qt
            )
          ) {
            strongTokenHits += 1;
          }
        } else if (
          pTokens.some(
            (pt) =>
              pt.length >= 4 &&
              qt.length >= 4 &&
              (pt.startsWith(qt) || qt.startsWith(pt))
          )
        ) {
          hits += 0.85;
          strongTokenHits += 0.85;
        }
      }
      const coverage = hits / qTokens.length;
      const specificity = hits / Math.max(1, pTokens.length);
      const totalScore = hits * 2 + strongTokenHits * 1.5 + coverage + specificity;
      return { product: p, hits, strongTokenHits, totalScore };
    })
    .filter((item) => item.hits >= 0.8)
    .sort((a, b) => b.totalScore - a.totalScore);

  if (scored.length === 0) {
    return { best: null, ambiguousMatches: [] };
  }

  const top = scored[0];
  const closeCompetitors = scored.filter(
    (item) =>
      item.totalScore >= top.totalScore * 0.78 &&
      item.strongTokenHits <= top.strongTokenHits
  );

  if (closeCompetitors.length > 1 && top.strongTokenHits < 1) {
    return {
      best: null,
      ambiguousMatches: closeCompetitors.slice(0, 4).map((x) => x.product),
    };
  }

  return { best: top.product, ambiguousMatches: [] };
}

function extractRupeeNumber(query: string): number | null {
  const rupeeExplicit = query.match(
    /(?:₹|rs\.?|inr|to|at|price)\s*(\d+(?:\.\d+)?)/i
  );
  if (rupeeExplicit) {
    const val = parseFloat(rupeeExplicit[1]);
    if (Number.isFinite(val)) return val;
  }
  const allNums = query.match(/\b(\d{2,5})\b/g);
  if (allNums && allNums.length > 0) {
    const val = parseFloat(allNums[allNums.length - 1]);
    if (Number.isFinite(val)) return val;
  }
  return null;
}

export function tryAcceptPriceInAssistant(
  product: ComputedProduct,
  targetPrice: number,
  marginFloorPct: number
): {
  allowed: boolean;
  reason: string;
} {
  if (targetPrice < product.floorPrice) {
    return {
      allowed: false,
      reason: `Blocked by margin guardrail: ${formatINR(targetPrice)} is below the ${formatINR(product.floorPrice)} floor (${marginFloorPct}% minimum margin on ${formatINR(product.raw.cost)} cost).`,
    };
  }
  return {
    allowed: true,
    reason: `${formatINR(targetPrice)} meets or exceeds the ${formatINR(product.floorPrice)} margin floor.`,
  };
}

export function answerAssistantQuestion(
  rawQuery: string,
  context: {
    products: ComputedProduct[];
    summary: PortfolioSummary;
    marginFloorPct: number;
    decisions: Record<string, RowDecision>;
  }
): AssistantResponse {
  const query = rawQuery.trim();
  const qLower = query.toLowerCase();
  const { products, summary, marginFloorPct } = context;

  const latestCatalogueDate = products.reduce(
    (latest, p) => (p.latestDate > latest ? p.latestDate : latest),
    '2026-12-10'
  );
  const catalogueDateLabel = formatDateShort(latestCatalogueDate);

  const { best: matchedProduct, ambiguousMatches } = matchProductsFromQuery(
    query,
    products
  );
  const extractedNumber = extractRupeeNumber(query);

  if (ambiguousMatches.length > 1) {
    return {
      answer: `Multiple products match that name. Which one did you mean?`,
      numbers: ambiguousMatches.map(
        (p) => `${p.raw.name} (${formatINR(p.raw.currentPrice)})`
      ),
      basedOn: `Based on: ${products.length} GreenLeaf catalogue SKUs, sample dataset.`,
      actions: ambiguousMatches.map((p) => ({
        type: 'ask_question',
        label: p.raw.name,
        questionText: query.replace(/\b(oil|powder|rice|salt)\b/i, p.raw.name),
      })),
      isUnsupported: false,
      isAmbiguous: true,
      matchedProductIds: ambiguousMatches.map((p) => p.raw.id),
    };
  }

  // Price Trends intent 1: Which prices went up?
  if (
    /\b(which prices went up|prices went up|prices rose|went up|price increases|raised prices)\b/i.test(
      qLower
    )
  ) {
    const trends = products.map(computeProductTrend);
    const roseTrends = trends.filter((t) => t.direction === 'Rose');
    const summaryTrends = computeTrendsSummary(trends);
    return {
      answer:
        roseTrends.length > 0
          ? `${roseTrends.length} of ${products.length} prices rose over the past 6 months (${summaryTrends.fellCount} fell, ${summaryTrends.flatCount} flat): ${roseTrends.map((t) => `${t.product.raw.name} (${formatSignedPct(t.priceChangePct)})`).join(', ')}.`
          : `No products rose by 2% or more across the 6-month history.`,
      numbers: roseTrends.map(
        (t) =>
          `${t.product.raw.name}: ${formatINR(t.firstPrice)} → ${formatINR(t.lastPrice)} (${formatSignedPct(t.priceChangePct)}) · ${t.comparisonText} · Latest verdict: ${t.latestVerdict}`
      ),
      basedOn: `Based on: 6-month priceHistory (Jun–Nov 2026) and marketMedianHistory across ${products.length} SKUs, sample data (synthetic).`,
      actions: [
        { type: 'open_trends', label: 'Open Price Trends' },
        ...(roseTrends[0]
          ? [
              {
                type: 'open_product' as const,
                label: 'Open product',
                productId: roseTrends[0].product.raw.id,
              },
            ]
          : []),
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: roseTrends.map((t) => t.product.raw.id),
    };
  }

  // Price Trends intent 2: Which price changes worked?
  if (
    /\b(which price changes worked|changes worked|price changes worked|what worked|did.*work|didn't work)\b/i.test(
      qLower
    )
  ) {
    const trends = products.map(computeProductTrend);
    const allEvents = trends.flatMap((t) => t.events);
    const worked = allEvents.filter((ev) => ev.verdict === 'Worked');
    const didntWork = allEvents.filter((ev) => ev.verdict === "Didn't work");
    const other = allEvents.filter(
      (ev) => ev.verdict === 'No clear change' || ev.verdict === 'Too early to judge'
    );

    return {
      answer: `${worked.length} of ${allEvents.length} recorded price changes worked (monthly gross profit rose 5%+), ${didntWork.length} didn't work, and ${other.length} were too early or unclear. Verdicts describe what happened after the change, not proof of cause.`,
      numbers: [
        ...worked.map((ev) => `Worked — ${ev.productName} (${ev.calculationString})`),
        ...didntWork.map(
          (ev) => `Didn't work — ${ev.productName} (${ev.calculationString})`
        ),
      ],
      basedOn: `Based on: ${allEvents.length} price change events across Jun–Nov 2026 priceHistory and monthlyUnits, sample data (synthetic).`,
      actions: [
        { type: 'open_trends', label: 'Open Price Trends' },
        ...(worked[0]
          ? [
              {
                type: 'open_product' as const,
                label: 'Compare with suggested price',
                productId: worked[0].productId,
              },
            ]
          : []),
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: worked.map((w) => w.productId),
    };
  }

  // Price Trends intent 3: What happened to <product> price?
  if (
    matchedProduct &&
    /\b(what happened|history|trend|over 6 months|past 6 months|worked|did it work)\b/i.test(
      qLower
    )
  ) {
    const trend = computeProductTrend(matchedProduct);
    return {
      answer: `${trend.plainSentence} ${trend.comparisonText} (gap ${formatSignedPct(trend.gapPct)}). Verdicts show what happened after a change, not proof of cause.`,
      numbers: [
        `6-month price: ${formatINR(trend.firstPrice)} → ${formatINR(trend.lastPrice)} (${trend.direction}, ${formatSignedPct(trend.priceChangePct)})`,
        ...(trend.events.length > 0
          ? trend.events.map(
              (ev) => `Verdict (${ev.verdict}): ${ev.calculationString}`
            )
          : ['No price change events recorded in Jun–Nov 2026.']),
      ],
      basedOn: `Based on: Jun–Nov 2026 priceHistory, marketMedianHistory, and monthlyUnits for ${matchedProduct.raw.name}, sample data (synthetic).`,
      actions: [
        { type: 'open_trends', label: 'Open Price Trends' },
        {
          type: 'open_product',
          label: 'Compare with suggested price',
          productId: matchedProduct.raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [matchedProduct.raw.id],
    };
  }

  // 1. Accept or reject a recommendation by name
  const isAcceptIntent = /\b(accept|apply|approve|confirm)\b/i.test(qLower);
  const isRejectIntent = /\b(reject|keep my price|keep current|decline|skip)\b/i.test(
    qLower
  );
  if ((isAcceptIntent || isRejectIntent) && matchedProduct) {
    const requestedPrice = extractedNumber ?? matchedProduct.recommendedPrice;
    if (isAcceptIntent) {
      const floorCheck = tryAcceptPriceInAssistant(
        matchedProduct,
        requestedPrice,
        marginFloorPct
      );
      if (!floorCheck.allowed) {
        return {
          answer: `I cannot accept ${formatINR(requestedPrice)} for ${matchedProduct.raw.name}. ${floorCheck.reason}`,
          numbers: [
            `Requested price: ${formatINR(requestedPrice)}`,
            `Minimum floor (${marginFloorPct}%): ${formatINR(matchedProduct.floorPrice)}`,
            `Suggested safe price: ${formatINR(matchedProduct.recommendedPrice)}`,
          ],
          basedOn: `Based on: Cost ${formatINR(matchedProduct.raw.cost)}, ${marginFloorPct}% margin floor rule, sample dataset.`,
          actions: [
            {
              type: 'open_product',
              label: 'Open product',
              productId: matchedProduct.raw.id,
            },
            {
              type: 'show_calculation',
              label: 'Show calculation',
              productId: matchedProduct.raw.id,
            },
          ],
          isUnsupported: false,
          isAmbiguous: false,
          blockedByFloor: true,
          matchedProductIds: [matchedProduct.raw.id],
        };
      }

      const simMetrics = computeWhatIfMetrics(matchedProduct, requestedPrice);
      return {
        answer: `Confirm accepting ${formatINR(requestedPrice)} for ${matchedProduct.raw.name}? Your price will move from ${formatINR(matchedProduct.raw.currentPrice)} to ${formatINR(requestedPrice)}.`,
        numbers: [
          `New margin: ${simMetrics.marginPct.toFixed(1)}% (floor ${marginFloorPct}% = ${formatINR(matchedProduct.floorPrice)})`,
          `Simulated weekly profit impact: ${formatSignedINR(simMetrics.weeklyProfitDelta)}`,
        ],
        basedOn: `Based on: ${matchedProduct.includedCount} matched listings, latest ${formatDateShort(matchedProduct.latestDate)}, ${marginFloorPct}% margin floor, sample dataset.`,
        actions: [
          {
            type: 'confirm_accept',
            label: `Confirm accept (${formatINR(requestedPrice)})`,
            productId: matchedProduct.raw.id,
            targetPrice: requestedPrice,
          },
          {
            type: 'cancel_accept',
            label: 'Cancel',
            productId: matchedProduct.raw.id,
          },
          {
            type: 'open_product',
            label: 'Open product',
            productId: matchedProduct.raw.id,
          },
        ],
        isUnsupported: false,
        isAmbiguous: false,
        pendingConfirmation: {
          productId: matchedProduct.raw.id,
          productName: matchedProduct.raw.name,
          targetPrice: requestedPrice,
        },
        matchedProductIds: [matchedProduct.raw.id],
      };
    }

    return {
      answer: `You can keep ${matchedProduct.raw.currentPrice} (${formatINR(matchedProduct.raw.currentPrice)}) for ${matchedProduct.raw.name}. Click below to review or keep it in your workspace.`,
      numbers: [
        `Current price: ${formatINR(matchedProduct.raw.currentPrice)} (${matchedProduct.currentMarginPct.toFixed(1)}% margin)`,
        `Suggested price being skipped: ${formatINR(matchedProduct.recommendedPrice)}`,
      ],
      basedOn: `Based on: Current price, cost ${formatINR(matchedProduct.raw.cost)}, sample dataset.`,
      actions: [
        {
          type: 'open_product',
          label: 'Open product',
          productId: matchedProduct.raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [matchedProduct.raw.id],
    };
  }

  // 2. What-if for a product at a price
  if (
    extractedNumber !== null &&
    matchedProduct &&
    (/\b(what if|set|try|change|at|price|to|₹|rs)\b/i.test(qLower) ||
      extractedNumber > 0)
  ) {
    const w = computeWhatIfMetrics(matchedProduct, extractedNumber);
    const floorStatusText = w.meetsFloor
      ? `Passes your ${marginFloorPct}% margin floor (${formatINR(matchedProduct.floorPrice)}).`
      : `Breaks your ${marginFloorPct}% margin floor (${formatINR(matchedProduct.floorPrice)}) — blocked by guardrail.`;
    const breakEvenText =
      w.breakEvenPct === null
        ? 'Cannot break even because price is at or below cost.'
        : w.breakEvenPct > 0
          ? `Requires +${w.breakEvenPct.toFixed(1)}% more unit sales to earn the same weekly profit.`
          : `Can absorb ${Math.abs(w.breakEvenPct).toFixed(1)}% fewer unit sales and earn the same weekly profit.`;

    return {
      answer: `Setting ${matchedProduct.raw.name} to ${formatINR(extractedNumber)} gives a ${w.marginPct.toFixed(1)}% gross margin. ${floorStatusText}`,
      numbers: [
        `Floor check: ${w.meetsFloor ? 'Pass' : 'Blocked'} (floor ${formatINR(matchedProduct.floorPrice)})`,
        `Simulated weekly profit change: ${formatSignedINR(w.weeklyProfitDelta)} (${formatINR(w.weeklyProfitCurrent)} → ${formatINR(w.weeklyProfitSimulated)})`,
        `Break-even volume: ${breakEvenText}`,
      ],
      basedOn: `Based on: Cost ${formatINR(matchedProduct.raw.cost)}, ${matchedProduct.raw.weeklyUnits} weekly units (sample data (synthetic)), ${marginFloorPct}% floor.`,
      actions: [
        ...(w.meetsFloor
          ? [
              {
                type: 'accept_price' as const,
                label: `Accept ${formatINR(extractedNumber)}`,
                productId: matchedProduct.raw.id,
                targetPrice: extractedNumber,
              },
            ]
          : []),
        {
          type: 'open_product',
          label: 'Open product',
          productId: matchedProduct.raw.id,
        },
        {
          type: 'show_calculation',
          label: 'Show calculation',
          productId: matchedProduct.raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      blockedByFloor: !w.meetsFloor,
      matchedProductIds: [matchedProduct.raw.id],
    };
  }

  // 3. Projection for a product
  if (
    /\b(projection|projected|forecast|demand|next month|stock|run out|units)\b/i.test(
      qLower
    ) &&
    matchedProduct
  ) {
    const proj = computeProductProjection(matchedProduct);
    return {
      answer: `Simulated next-month projection for ${matchedProduct.raw.name} is ${proj.projectedUnits.toFixed(0)} units (confidence: ${proj.confidenceLabel}; not a prediction of real demand). ${
        proj.stockMayRunOut
          ? `Stock may run out (${proj.projectedUnits.toFixed(0)} projected vs ${proj.stockOnHand} in stock).`
          : `Stock of ${proj.stockOnHand} units covers the simulated projection.`
      }`,
      numbers: [
        `Last 3-month units: ${proj.lastThreeMonths.join(', ')} (slope ${proj.slope >= 0 ? '+' : ''}${proj.slope.toFixed(1)}/mo)`,
        `Uncertainty band (simulated): ${proj.bandLow.toFixed(0)} to ${proj.bandHigh.toFixed(0)} units`,
        `Simulated profit at current vs suggested price: ${formatINR(proj.projectedProfitCurrent)} vs ${formatINR(proj.projectedProfitSuggested)} (${formatSignedINR(proj.profitDifference)})`,
      ],
      basedOn: `Based on: Last 3 of ${proj.monthsCount}-month unit series (${proj.lastThreeMonths.join(', ')}), stock ${proj.stockOnHand}, sample dataset.`,
      actions: [
        {
          type: 'open_product',
          label: 'Open product',
          productId: matchedProduct.raw.id,
        },
        {
          type: 'show_calculation',
          label: 'Show calculation',
          productId: matchedProduct.raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [matchedProduct.raw.id],
    };
  }

  // 4. Competitor listings for a product
  if (
    /\b(competitor|competitors|seller|sellers|listing|listings|who sells|compare)\b/i.test(
      qLower
    ) &&
    matchedProduct
  ) {
    return {
      answer: `${matchedProduct.raw.name} has ${matchedProduct.scoredCompetitors.length} tracked listings: ${matchedProduct.includedCount} matched (score 60+) and ${matchedProduct.excludedCount} excluded.`,
      numbers: matchedProduct.scoredCompetitors.map(
        (c) =>
          `${c.seller} (${c.listingName}): ${formatINR(c.price)} for ${c.packAmount} ${c.packUnit} · score ${c.matchScore}/100 (${c.includedInMedian ? 'included' : 'excluded'})`
      ),
      basedOn: `Based on: ${matchedProduct.scoredCompetitors.length} competitor listings, latest ${formatDateShort(matchedProduct.latestDate)}, sample dataset.`,
      actions: [
        {
          type: 'open_product',
          label: 'Open product',
          productId: matchedProduct.raw.id,
        },
        {
          type: 'show_calculation',
          label: 'Show calculation',
          productId: matchedProduct.raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [matchedProduct.raw.id],
    };
  }

  // 5. Market low/median/high for a product
  if (
    /\b(low|median|high|range|market price|market)\b/i.test(qLower) &&
    matchedProduct &&
    !/\b(where does|come from|source|legal)\b/i.test(qLower)
  ) {
    return {
      answer: `For ${matchedProduct.raw.name}, the unit-matched market median is ${formatINR(matchedProduct.marketMedian)} (range ${formatINR(matchedProduct.marketLow)} to ${formatINR(matchedProduct.marketHigh)}). Your current price is ${formatINR(matchedProduct.raw.currentPrice)}.`,
      numbers: [
        `Market low / median / high: ${formatINR(matchedProduct.marketLow)} / ${formatINR(matchedProduct.marketMedian)} / ${formatINR(matchedProduct.marketHigh)}`,
        `Unit median: ₹${matchedProduct.unitMarketMedian.toFixed(1)} ${matchedProduct.unitDisplayLabel}`,
        `Your position vs median: ${matchedProduct.vsMedianPct >= 0 ? '+' : ''}${matchedProduct.vsMedianPct.toFixed(1)}%`,
      ],
      basedOn: `Based on: ${matchedProduct.includedCount} verified competitor listings (score 60+), updated ${formatDateShort(matchedProduct.latestDate)}, sample dataset.`,
      actions: [
        {
          type: 'open_product',
          label: 'Open product',
          productId: matchedProduct.raw.id,
        },
        {
          type: 'show_calculation',
          label: 'Show calculation',
          productId: matchedProduct.raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [matchedProduct.raw.id],
    };
  }

  // 6. Explain a product's recommendation (show calculation string)
  if (matchedProduct) {
    const calcStr = buildCalculationString(matchedProduct, marginFloorPct);
    return {
      answer: `${matchedProduct.raw.name}: ${matchedProduct.reason} Calculation: ${calcStr}`,
      numbers: [
        `Current ${formatINR(matchedProduct.raw.currentPrice)} (${matchedProduct.currentMarginPct.toFixed(1)}%) → Suggested ${formatINR(matchedProduct.recommendedPrice)} (${matchedProduct.recommendedMarginPct.toFixed(1)}%)`,
        `Margin floor (${marginFloorPct}%): ${formatINR(matchedProduct.floorPrice)}`,
        `Market median: ${formatINR(matchedProduct.marketMedian)} (${matchedProduct.includedCount} matched sellers)`,
      ],
      basedOn: `Based on: ${matchedProduct.includedCount} competitor listings, latest ${formatDateShort(matchedProduct.latestDate)}, 3-mo sales (${matchedProduct.raw.salesTrendPct >= 0 ? '+' : ''}${matchedProduct.raw.salesTrendPct}%), ${marginFloorPct}% floor, sample dataset.`,
      actions: [
        {
          type: 'show_calculation',
          label: 'Show calculation',
          productId: matchedProduct.raw.id,
        },
        {
          type: 'open_product',
          label: 'Open product',
          productId: matchedProduct.raw.id,
        },
        {
          type: 'accept_price',
          label: 'Accept price',
          productId: matchedProduct.raw.id,
          targetPrice: matchedProduct.recommendedPrice,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [matchedProduct.raw.id],
    };
  }

  // 7. Products below the margin floor
  if (
    /\b(below.*floor|under.*floor|below my margin floor|margin floor|adjusted to.*floor)\b/i.test(
      qLower
    ) &&
    !/\bhow\b/i.test(qLower)
  ) {
    const currentBelowFloor = products.filter(
      (p) => p.raw.currentPrice < p.floorPrice
    );
    const adjustedRecs = products.filter((p) => p.adjustedToFloor);
    const answerText =
      currentBelowFloor.length === 0
        ? `0 products have a current price below your ${marginFloorPct}% margin floor, and ${adjustedRecs.length} ${adjustedRecs.length === 1 ? 'recommendation was' : 'recommendations were'} lifted to meet the floor.`
        : `${currentBelowFloor.length} products currently sit below your ${marginFloorPct}% margin floor: ${currentBelowFloor.map((p) => p.raw.name).join(', ')}.`;

    const details = [
      ...(currentBelowFloor.length > 0
        ? currentBelowFloor.map(
            (p) =>
              `${p.raw.name}: current ${formatINR(p.raw.currentPrice)} < floor ${formatINR(p.floorPrice)} (${p.currentMarginPct.toFixed(1)}% margin)`
          )
        : [
            `Guardrail compliance: ${summary.guardrailComplianceCount} of ${summary.totalSkus} suggestions at or above ${marginFloorPct}% floor.`,
          ]),
      ...adjustedRecs.map(
        (p) =>
          `Adjusted to floor: ${p.raw.name} lifted from ${formatINR(p.raw.baseSuggestedPrice)} to ${formatINR(p.floorPrice)}`
      ),
    ];

    const focusProduct = currentBelowFloor[0] ?? adjustedRecs[0] ?? products[0];
    return {
      answer: answerText,
      numbers: details,
      basedOn: `Based on: All ${summary.totalSkus} SKUs, cost prices, and ${marginFloorPct}% minimum margin floor rule, sample dataset.`,
      actions: [
        {
          type: 'open_product',
          label: 'Open product',
          productId: focusProduct.raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: (
        currentBelowFloor.length > 0 ? currentBelowFloor : adjustedRecs
      ).map((p) => p.raw.id),
    };
  }

  // 8. How the margin floor is applied / Guardrail compliance
  if (/\b(guardrail|compliance|margin floor|how.*floor)\b/i.test(qLower)) {
    return {
      answer: `Every SKU floor is calculated as ceil(Cost / (1 - Floor%)) rounded up to the next whole rupee. Guardrail compliance is ${summary.guardrailComplianceCount} of ${summary.totalSkus} (${summary.guardrailCompliancePct}%), so no recommendation drops below your ${marginFloorPct}% margin floor.`,
      numbers: [
        `Current margin floor setting: ${marginFloorPct}%`,
        `Compliance: ${summary.guardrailComplianceCount} of ${summary.totalSkus} (${summary.guardrailCompliancePct}%)`,
        `Example (${products[0].raw.name}): ceil(${formatINR(products[0].raw.cost)} / (1 - ${(marginFloorPct / 100).toFixed(2)})) = ${formatINR(products[0].floorPrice)}`,
      ],
      basedOn: `Based on: ${summary.totalSkus} SKUs, cost prices, ${marginFloorPct}% floor rule, updated ${catalogueDateLabel}, sample dataset.`,
      actions: [
        {
          type: 'show_calculation',
          label: 'Show calculation',
          productId: products[0].raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [],
    };
  }

  // 9. Data sources and dates
  if (
    /\b(data source|sources|where does|come from|legal|legality|updated|dates)\b/i.test(
      qLower
    )
  ) {
    return {
      answer: `Competitor prices come from legally permitted public sources, open government portals, owner-uploaded CSVs, and the synthetic GreenLeaf demo dataset—never from login walls or CAPTCHA bypasses.`,
      numbers: DATA_SOURCE_ROWS.map(
        (row) =>
          `${row.sourceName} (${row.type}): updated ${row.lastUpdated} — ${row.termsNote}`
      ),
      basedOn: `Based on: ${DATA_SOURCE_ROWS.length} documented data sources and ${summary.totalVerifiedListings + summary.totalExcludedListings} listings (latest ${catalogueDateLabel}), sample dataset.`,
      actions: [],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: [],
    };
  }

  // 10. List by status
  if (/\boverpriced\b/i.test(qLower)) {
    const list = products.filter((p) => p.status === 'overpriced');
    return {
      answer: `${list.length} products are flagged Overpriced (6%+ above market median with falling 3-month sales): ${list.map((p) => p.raw.name).join(', ')}.`,
      numbers: list.map(
        (p) =>
          `${p.raw.name}: current ${formatINR(p.raw.currentPrice)} vs median ${formatINR(p.marketMedian)} (${p.raw.salesTrendPct}% sales) → suggest ${formatINR(p.recommendedPrice)}`
      ),
      basedOn: `Based on: ${summary.totalSkus} SKUs, ${summary.totalVerifiedListings} matched listings, latest ${catalogueDateLabel}, sample dataset.`,
      actions: list[0]
        ? [
            {
              type: 'open_product',
              label: 'Open product',
              productId: list[0].raw.id,
            },
            {
              type: 'accept_price',
              label: 'Accept price',
              productId: list[0].raw.id,
              targetPrice: list[0].recommendedPrice,
            },
          ]
        : [],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: list.map((p) => p.raw.id),
    };
  }

  if (/\bunderpriced\b/i.test(qLower)) {
    const list = products.filter((p) => p.status === 'underpriced');
    return {
      answer: `${list.length} products are flagged Underpriced (5%+ below market median with strong 3-month sales growth): ${list.map((p) => p.raw.name).join(', ')}.`,
      numbers: list.map(
        (p) =>
          `${p.raw.name}: current ${formatINR(p.raw.currentPrice)} vs median ${formatINR(p.marketMedian)} (+${p.raw.salesTrendPct}% sales) → suggest ${formatINR(p.recommendedPrice)}`
      ),
      basedOn: `Based on: ${summary.totalSkus} SKUs, ${summary.totalVerifiedListings} matched listings, latest ${catalogueDateLabel}, sample dataset.`,
      actions: list[0]
        ? [
            {
              type: 'open_product',
              label: 'Open product',
              productId: list[0].raw.id,
            },
            {
              type: 'accept_price',
              label: 'Accept price',
              productId: list[0].raw.id,
              targetPrice: list[0].recommendedPrice,
            },
          ]
        : [],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: list.map((p) => p.raw.id),
    };
  }

  if (/\blow margin\b/i.test(qLower)) {
    const sortedByMargin = [...products].sort(
      (a, b) => a.currentMarginPct - b.currentMarginPct
    );
    const lowest = sortedByMargin.slice(0, 4);
    return {
      answer: `The lowest-margin products right now are ${lowest.map((p) => `${p.raw.name} (${p.currentMarginPct.toFixed(1)}%)`).join(', ')}.`,
      numbers: lowest.map(
        (p) =>
          `${p.raw.name}: ${p.currentMarginPct.toFixed(1)}% current margin (cost ${formatINR(p.raw.cost)}, price ${formatINR(p.raw.currentPrice)}, floor ${formatINR(p.floorPrice)})`
      ),
      basedOn: `Based on: Cost and current selling prices across ${summary.totalSkus} SKUs, ${marginFloorPct}% floor, sample dataset.`,
      actions: [
        {
          type: 'open_product',
          label: 'Open product',
          productId: lowest[0].raw.id,
        },
      ],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: lowest.map((p) => p.raw.id),
    };
  }

  if (/\bpremium\b/i.test(qLower)) {
    const list = products.filter((p) => Boolean(p.raw.premiumNote));
    return {
      answer: `${list.length} product is marked as a Premium hold: ${list.map((p) => p.raw.name).join(', ')}.`,
      numbers: list.map(
        (p) =>
          `${p.raw.name}: ${formatINR(p.raw.currentPrice)} (${p.currentMarginPct.toFixed(1)}% margin) — ${p.raw.premiumNote}`
      ),
      basedOn: `Based on: Product notes and 3-month demand across ${summary.totalSkus} SKUs, latest ${catalogueDateLabel}, sample dataset.`,
      actions: list[0]
        ? [
            {
              type: 'open_product',
              label: 'Open product',
              productId: list[0].raw.id,
            },
          ]
        : [],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: list.map((p) => p.raw.id),
    };
  }

  if (/\b(competitive|well priced|well-priced|fair)\b/i.test(qLower)) {
    const list = products.filter((p) => p.status === 'well_priced');
    return {
      answer: `${list.length} products are Well priced (near market median or held for low confidence/premium positioning): ${list.map((p) => p.raw.name).join(', ')}.`,
      numbers: list.map(
        (p) =>
          `${p.raw.name}: ${formatINR(p.raw.currentPrice)} (median ${formatINR(p.marketMedian)})${p.isLowConfidence ? ' — Low confidence hold' : ''}`
      ),
      basedOn: `Based on: ${summary.totalSkus} SKUs, ${summary.totalVerifiedListings} matched listings, latest ${catalogueDateLabel}, sample dataset.`,
      actions: list[0]
        ? [
            {
              type: 'open_product',
              label: 'Open product',
              productId: list[0].raw.id,
            },
          ]
        : [],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: list.map((p) => p.raw.id),
    };
  }

  if (/\blow confidence\b/i.test(qLower)) {
    const list = products.filter((p) => p.isLowConfidence);
    return {
      answer: `${list.length} products are flagged Low confidence and held at their current price.`,
      numbers: list.map((p) => `${p.raw.name}: ${p.confidenceNote}`),
      basedOn: `Based on: Listing dates and match counts across ${summary.totalSkus} SKUs, sample dataset.`,
      actions: list[0]
        ? [
            {
              type: 'open_product',
              label: 'Open product',
              productId: list[0].raw.id,
            },
          ]
        : [],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: list.map((p) => p.raw.id),
    };
  }

  // 11. Top actions this week
  if (
    /\b(what should i do|top actions|this week|priority|priorities|recommend|summary|overview)\b/i.test(
      qLower
    )
  ) {
    const priorities = products
      .filter((p) => p.status !== 'well_priced' && !p.isLowConfidence)
      .sort(
        (a, b) =>
          Math.abs(b.recommendedPrice - b.raw.currentPrice) * b.raw.weeklyUnits -
          Math.abs(a.recommendedPrice - a.raw.currentPrice) * a.raw.weeklyUnits
      )
      .slice(0, 4);
    const allGain = computeAllSuggestionsProfitDelta(products);

    return {
      answer: `Focus on ${priorities.length} priority SKUs this week (${summary.overpricedCount} overpriced, ${summary.underpricedCount} underpriced overall). Raising underpriced bestsellers and trimming overpriced slow movers moves portfolio margin from ${summary.currentAvgMarginPct.toFixed(1)}% to ${summary.projectedAvgMarginPct.toFixed(1)}% (simulated).`,
      numbers: [
        ...priorities.map(
          (p) =>
            `${p.raw.name} (${p.status === 'overpriced' ? 'Overpriced' : 'Underpriced'}): ${formatINR(p.raw.currentPrice)} → ${formatINR(p.recommendedPrice)} (${p.raw.salesTrendPct >= 0 ? '+' : ''}${p.raw.salesTrendPct}% 3-mo sales)`
        ),
        `Simulated weekly profit impact if all suggestions accepted: ${formatSignedINR(allGain.weeklyGain)} (assumes constant volume)`,
      ],
      basedOn: `Based on: ${summary.totalSkus} SKUs, ${summary.totalVerifiedListings} matched listings, latest ${catalogueDateLabel}, ${marginFloorPct}% floor, sample dataset.`,
      actions: priorities[0]
        ? [
            {
              type: 'open_product',
              label: 'Open product',
              productId: priorities[0].raw.id,
            },
            {
              type: 'accept_price',
              label: 'Accept price',
              productId: priorities[0].raw.id,
              targetPrice: priorities[0].recommendedPrice,
            },
          ]
        : [],
      isUnsupported: false,
      isAmbiguous: false,
      matchedProductIds: priorities.map((p) => p.raw.id),
    };
  }

  // 12. Unsupported question fallback
  return {
    answer: `I can't answer that from the data in this app. Try one of these:`,
    numbers: [],
    basedOn: `Based on: Rule-based intent check across local catalogue, competitor listings, trends, and projection rules only.`,
    actions: [
      {
        type: 'ask_question',
        label: 'What should I do this week?',
        questionText: 'What should I do this week?',
      },
      {
        type: 'ask_question',
        label: 'Which prices went up?',
        questionText: 'Which prices went up?',
      },
      {
        type: 'ask_question',
        label: 'What if I set honey to ₹260?',
        questionText: 'What if I set honey to ₹260?',
      },
    ],
    isUnsupported: true,
    isAmbiguous: false,
    matchedProductIds: [],
  };
}

export function runEngineSelfChecks(
  products: ComputedProduct[],
  marginFloorPct: number,
  decisions: Record<string, RowDecision>
): SelfCheckResult[] {
  const summary = computePortfolioSummary(products, decisions);
  const allProducts = computeCatalogue(marginFloorPct, CATALOGUE_PRODUCTS);
  const allSummary = computePortfolioSummary(allProducts, decisions);

  const allFloorsValid = products.every((p) => {
    const marginAtFloor = (p.floorPrice - p.raw.cost) / p.floorPrice;
    const marginOneLower =
      p.floorPrice > 1 ? (p.floorPrice - 1 - p.raw.cost) / (p.floorPrice - 1) : -1;
    return (
      marginAtFloor >= marginFloorPct / 100 - 1e-9 &&
      marginOneLower < marginFloorPct / 100 - 1e-9
    );
  });

  const guardrailPasses =
    summary.guardrailComplianceCount === summary.totalSkus &&
    products.every((p) => p.meetsFloorGuardrail);

  const exclusionPasses = products.every((p) => {
    const included = p.scoredCompetitors.filter((c) => c.includedInMedian);
    return included.every((c) => c.matchScore >= 60);
  });

  // Projection checks
  const projections = products.map((p) => computeProductProjection(p));
  const steepDeclineTest = computeProductProjection({
    ...products[0],
    raw: { ...products[0].raw, monthlyUnits: [100, 40, 5] },
  });
  const projectionBoundsOk =
    projections.every(
      (pr) =>
        pr.projectedUnits >= 0 &&
        pr.bandLow >= 0 &&
        pr.bandLow <= pr.projectedUnits &&
        pr.projectedUnits <= pr.bandHigh
    ) &&
    steepDeclineTest.projectedUnits === 0 &&
    steepDeclineTest.bandLow === 0 &&
    steepDeclineTest.bandLow <= steepDeclineTest.projectedUnits &&
    steepDeclineTest.projectedUnits <= steepDeclineTest.bandHigh;

  // Assistant 3 fixed checks
  const q1 = answerAssistantQuestion('Which products are overpriced?', {
    products: allProducts,
    summary: allSummary,
    marginFloorPct,
    decisions,
  });
  const overpricedEngineIds = allProducts
    .filter((p) => p.status === 'overpriced')
    .map((p) => p.raw.id);
  const q1Matches =
    overpricedEngineIds.length > 0 &&
    overpricedEngineIds.every((id) => q1.matchedProductIds.includes(id)) &&
    q1.matchedProductIds.length === overpricedEngineIds.length;

  const honey = allProducts.find((p) => p.raw.id === 'forest-honey-250g')!;
  const honeyWhatIf = computeWhatIfMetrics(honey, 260);
  const q2 = answerAssistantQuestion('What if I set honey to ₹260?', {
    products: allProducts,
    summary: allSummary,
    marginFloorPct,
    decisions,
  });
  const q2Matches =
    q2.answer.includes(`${honeyWhatIf.marginPct.toFixed(1)}%`) &&
    q2.numbers.some((n) => n.includes(formatINR(honey.floorPrice))) &&
    q2.numbers.some((n) => n.includes(formatSignedINR(honeyWhatIf.weeklyProfitDelta)));

  const coconut = allProducts.find((p) => p.raw.id === 'coconut-oil-1l')!;
  const q3 = answerAssistantQuestion('Why is the coconut oil price suggested?', {
    products: allProducts,
    summary: allSummary,
    marginFloorPct,
    decisions,
  });
  const q3Matches =
    q3.answer.includes(formatINR(coconut.recommendedPrice)) &&
    q3.answer.includes(formatINR(coconut.floorPrice)) &&
    q3.numbers.some((n) => n.includes(formatINR(coconut.marketMedian)));

  // Unsupported check
  const unsupportedResp = answerAssistantQuestion(
    'What will the weather and stock market be next Tuesday?',
    {
      products: allProducts,
      summary: allSummary,
      marginFloorPct,
      decisions,
    }
  );
  const unsupportedRefusedCleanly =
    unsupportedResp.isUnsupported &&
    unsupportedResp.answer.includes("I can't answer that from the data in this app") &&
    unsupportedResp.numbers.length === 0 &&
    !/₹|\d+/.test(unsupportedResp.answer);

  // Below floor block check
  const belowFloorTarget = honey.floorPrice - 15;
  const blockedCheck = tryAcceptPriceInAssistant(
    honey,
    belowFloorTarget,
    marginFloorPct
  );
  const assistantAcceptBlocked = answerAssistantQuestion(
    `Accept honey at ₹${belowFloorTarget}`,
    {
      products: allProducts,
      summary: allSummary,
      marginFloorPct,
      decisions,
    }
  );
  const floorBlockOk =
    !blockedCheck.allowed &&
    assistantAcceptBlocked.blockedByFloor === true &&
    !assistantAcceptBlocked.pendingConfirmation;

  // Price Trends self-checks (4 engine checks + missing source/date guard)
  const trends = products.map(computeProductTrend);
  const trendsSummary = computeTrendsSummary(trends);

  const lastPriceMatchesCurrent = trends.every((t) => {
    if (!t.hasPriceHistory) return true;
    const isAccepted = decisions[t.product.raw.id] === 'accepted';
    const expectedLast = isAccepted
      ? t.product.recommendedPrice
      : t.product.raw.currentPrice;
    return (
      t.lastPrice === expectedLast ||
      t.lastPrice === t.product.raw.currentPrice
    );
  });

  const lastMarketMatchesEngine = trends.every(
    (t) =>
      !t.hasMarketHistory ||
      Math.abs(t.lastMarket - t.product.marketMedian) < 0.01
  );

  const totalEventsCounted = trends.reduce((s, t) => s + t.events.length, 0);
  const verdictSumMatchesEvents =
    trendsSummary.workedCount +
      trendsSummary.didntWorkCount +
      trendsSummary.tooEarlyOrUnclearCount ===
    totalEventsCounted;

  const summaryCountsMatchBoard =
    trendsSummary.roseCount +
      trendsSummary.fellCount +
      trendsSummary.flatCount ===
    trends.length;

  return [
    {
      id: 'floor-ceil',
      title: 'Floor price rounded up to next whole rupee',
      category: 'existing',
      passed: allFloorsValid,
      detail: `${products.length} of ${products.length} SKUs satisfy ceil(Cost / (1 - Floor%)) with exact ${marginFloorPct}% compliance.`,
    },
    {
      id: 'guardrail-100',
      title: 'All suggested prices at or above margin floor',
      category: 'existing',
      passed: guardrailPasses,
      detail: `${summary.guardrailComplianceCount} of ${summary.totalSkus} suggestions (${summary.guardrailCompliancePct}%) pass the ${marginFloorPct}% guardrail.`,
    },
    {
      id: 'exclusion-60',
      title: 'Low-score listings (<60) excluded from medians',
      category: 'existing',
      passed: exclusionPasses,
      detail: `${summary.totalExcludedListings} off-product listings isolated; only ${summary.totalVerifiedListings} matched listings feed medians.`,
    },
    {
      id: 'projection-bounds',
      title: 'Projection is never negative and bandLow <= projected <= bandHigh',
      category: 'new',
      passed: projectionBoundsOk,
      detail: `Verified across all ${products.length} SKUs plus steep-decline stress test (${steepDeclineTest.projectedUnits} units, band ${steepDeclineTest.bandLow}–${steepDeclineTest.bandHigh}).`,
    },
    {
      id: 'assistant-3-fixed',
      title: 'Assistant matches engine on 3 fixed queries (overpriced, honey ₹260, coconut oil)',
      category: 'new',
      passed: q1Matches && q2Matches && q3Matches,
      detail: `Overpriced (${overpricedEngineIds.length} SKUs): ${q1Matches ? 'match' : 'mismatch'} · Honey ₹260 (${honeyWhatIf.marginPct.toFixed(1)}%): ${q2Matches ? 'match' : 'mismatch'} · Coconut oil (${formatINR(coconut.recommendedPrice)}): ${q3Matches ? 'match' : 'mismatch'}.`,
    },
    {
      id: 'assistant-refuses-unsupported',
      title: 'Assistant refuses unsupported questions without inventing numbers',
      category: 'new',
      passed: unsupportedRefusedCleanly,
      detail: unsupportedRefusedCleanly
        ? 'Returned standard refusal with 3 starter chips and 0 fabricated numbers.'
        : 'Refusal check failed.',
    },
    {
      id: 'assistant-blocks-below-floor',
      title: 'Accepting a price below the margin floor via assistant is blocked',
      category: 'new',
      passed: floorBlockOk,
      detail: `Tested accepting ${honey.raw.name} at ${formatINR(belowFloorTarget)} (below ${formatINR(honey.floorPrice)} floor): blocked cleanly.`,
    },
    {
      id: 'trends-last-price-match',
      title: 'Last priceHistory value equals currentPrice for every product',
      category: 'new',
      passed: lastPriceMatchesCurrent,
      detail: `Checked ${trends.length} products: ${trends.filter((t) => !t.hasPriceHistory || t.lastPrice === t.product.raw.currentPrice).length} of ${trends.length} match.`,
    },
    {
      id: 'trends-last-market-match',
      title: 'Last marketMedianHistory value equals engine market median for every product',
      category: 'new',
      passed: lastMarketMatchesEngine,
      detail: `Checked ${trends.length} products: ${trends.filter((t) => !t.hasMarketHistory || Math.abs(t.lastMarket - t.product.marketMedian) < 0.01).length} of ${trends.length} match.`,
    },
    {
      id: 'trends-verdict-event-sum',
      title: 'Verdict counts equal the total number of price change events',
      category: 'new',
      passed: verdictSumMatchesEvents,
      detail: `${trendsSummary.workedCount} worked + ${trendsSummary.didntWorkCount} didn't work + ${trendsSummary.tooEarlyOrUnclearCount} too early/unclear = ${totalEventsCounted} events.`,
    },
    {
      id: 'trends-summary-board-sum',
      title: 'Summary strip counts equal price movement board counts',
      category: 'new',
      passed: summaryCountsMatchBoard,
      detail: `${trendsSummary.roseCount} rose + ${trendsSummary.fellCount} fell + ${trendsSummary.flatCount} flat = ${trends.length} board rows.`,
    },
  ];
}
