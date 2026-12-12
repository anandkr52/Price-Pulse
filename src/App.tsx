import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Lightbulb,
  Lock,
  Menu,
  Package,
  Play,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Table as TableIcon,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_APP_ROUTES,
  ALL_LEGAL_ROUTES,
  AppRoute,
  CATALOGUE_PRODUCTS,
  ComputedProduct,
  CsvParsePreview,
  DEFAULT_ENGINE_SETTINGS,
  DEFAULT_MARGIN_FLOOR_PCT,
  DataMode,
  DemoFilter,
  EngineSettings,
  GREENLEAF_SAMPLE_CSV,
  HERO_PRODUCT_ID,
  LANDING_SECTION_IDS,
  LegalRoute,
  PortfolioSummary,
  ProductRaw,
  RowDecision,
  SEED_SOURCES,
  ScoredCompetitor,
  SectionId,
  SelfCheckResult,
  SourceRecord,
  buildCalculationString,
  computeCatalogue,
  computePortfolioSummary,
  computeVerdictForPrice,
  evaluateMatchAccuracy,
  formatDateShort,
  formatINR,
  generateReportCsv,
  parseCatalogueCsv,
  toBasePack,
} from './engine';
import {
  ALL_STORE_NAMES,
  AuditLogRecord,
  PreviousDatasetSnapshot,
  PricePulseBackup,
  StorageStatus,
  StoreName,
  WorkspaceSnapshot,
  pricePulseRepo,
} from './db';
import { CsvUploadPreviewModal } from './components/CsvUploadPreviewModal';
import { LegalPageView } from './components/LegalPages';
import { AppFooter, LandingFooter } from './components/SiteFooter';
import { SalesAnalyticsView } from './components/SalesAnalyticsView';
import { BusinessAssistant } from './components/BusinessAssistant';
import { GuidedDemoTour } from './components/GuidedDemoTour';
import { JudgeViewPanel } from './components/JudgeViewPanel';
import { PriceTrendsView } from './components/PriceTrendsView';
import { REPORT_DEFINITIONS, ReportsView } from './components/ReportsView';
import {
  AuditCheckItem,
  LinkButtonAuditState,
  SettingsView,
} from './components/SettingsView';

const NAV_LINKS: { id: SectionId; label: string }[] = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'demo', label: 'Demo' },
  { id: 'features', label: 'Features' },
  { id: 'data-sources', label: 'Data and legality' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' },
];

interface SidebarItem {
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{
    className?: string;
    'aria-hidden'?: React.AriaAttributes['aria-hidden'];
  }>;
  implementedInPartA: boolean;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { route: 'overview', label: 'Overview', icon: LayoutDashboard, implementedInPartA: true },
  { route: 'products', label: 'Products', icon: Package, implementedInPartA: true },
  { route: 'market', label: 'Market Intelligence', icon: Scale, implementedInPartA: true },
  { route: 'trends', label: 'Price Trends', icon: TrendingUp, implementedInPartA: true },
  { route: 'insights', label: 'AI Insights', icon: Lightbulb, implementedInPartA: false },
  { route: 'sales', label: 'Sales Analytics', icon: BarChart3, implementedInPartA: true },
  { route: 'simulator', label: 'What-if Simulator', icon: SlidersHorizontal, implementedInPartA: false },
  { route: 'reports', label: 'Reports', icon: FileText, implementedInPartA: true },
  { route: 'settings', label: 'Settings', icon: Settings, implementedInPartA: true },
];

const FAQ_ITEMS = [
  {
    id: 'csv-columns',
    question: 'What does my CSV need?',
    answer:
      'Four columns are required: Product Name, Pack Size, Selling Price, and Cost Price. Stock on hand and three months of sales are optional, and are needed to flag overpriced slow movers or underpriced bestsellers.',
  },
  {
    id: 'sell-at-loss',
    question: 'Can Price Pulse tell me to sell at a loss?',
    answer:
      'No. You set a minimum margin percentage, and Price Pulse computes a hard rupee floor for every item using cost divided by one minus your minimum margin, rounded up to the next rupee. No recommendation ever goes below that floor.',
  },
  {
    id: 'raise-price',
    question: 'Why does it sometimes say raise my price?',
    answer:
      'Store owners often keep old prices on fast-selling items while input costs rise. When your item sells steadily and sits well below the market median for the same pack weight, raising the price slightly protects your margin without losing position.',
  },
  {
    id: 'legal-collection',
    question: 'How do you collect competitor prices legally?',
    answer:
      'We rely on owner-uploaded sheets, open datasets with explicit licences, official merchant APIs within their terms, and public storefronts that permit automated reads in robots.txt at a polite weekly rate. We never log in, bypass paywalls, or break CAPTCHAs.',
  },
  {
    id: 'old-or-weak-data',
    question: 'What if the data is old or weak?',
    answer:
      'Every price shows its source and date. If fewer than three comparable sellers are found or the latest match is older than 30 days, Price Pulse marks confidence as low and recommends "Don\'t change yet" instead of guessing.',
  },
];

type RouteArea = 'landing' | 'app' | 'legal';

interface ParsedRouteState {
  area: RouteArea;
  isApp: boolean;
  appRoute: AppRoute;
  legalRoute: LegalRoute;
}

function parseHashRoute(hash: string): ParsedRouteState {
  if (hash.startsWith('#/app/')) {
    const slug = hash.replace('#/app/', '').split('?')[0] as AppRoute;
    const valid = SIDEBAR_ITEMS.some((item) => item.route === slug);
    return {
      area: 'app',
      isApp: true,
      appRoute: valid ? slug : 'overview',
      legalRoute: 'privacy',
    };
  }
  if (hash === '#/app' || hash === '#/app/') {
    return {
      area: 'app',
      isApp: true,
      appRoute: 'overview',
      legalRoute: 'privacy',
    };
  }
  if (hash.startsWith('#/legal/')) {
    const slug = hash.replace('#/legal/', '').split('?')[0] as LegalRoute;
    const valid = ALL_LEGAL_ROUTES.includes(slug);
    return {
      area: 'legal',
      isApp: false,
      appRoute: 'overview',
      legalRoute: valid ? slug : 'privacy',
    };
  }
  return {
    area: 'landing',
    isApp: false,
    appRoute: 'overview',
    legalRoute: 'privacy',
  };
}

function BrandLogo({
  size = 32,
  darkSurface = false,
}: {
  size?: number;
  darkSurface?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        role="img"
        aria-label="Price Pulse logo"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="pp-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2B4FD8" />
            <stop offset="1" stopColor="#101B3F" />
          </linearGradient>
        </defs>
        <rect
          x="12"
          y="12"
          width="40"
          height="40"
          rx="9"
          transform="rotate(45 32 32)"
          fill="url(#pp-g)"
        />
        <path
          d="M13 37H22L32 18L38 47L41 37H51"
          fill="none"
          stroke="#fff"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="32"
          cy="18"
          r="4"
          fill="#FFC93C"
          stroke="#101B3F"
          strokeWidth="1.6"
        />
      </svg>
      <span className="font-display text-[22px] font-extrabold tracking-[-0.02em] leading-none">
        <span className={darkSurface ? 'text-[#FFFFFF]' : 'text-[#101B3F]'}>
          Price
        </span>{' '}
        <span className={darkSurface ? 'text-[#FFC93C]' : 'text-[#2B4FD8]'}>
          Pulse
        </span>
      </span>
    </span>
  );
}

function RuleBasedRecommendationHeader({
  onOpenFormula,
}: {
  onOpenFormula: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
      <span className="inline-flex items-center rounded-[6px] bg-[#6D4AFF] px-2.5 py-0.5 text-[12px] font-bold text-white">
        Rule-based
      </span>
      <span className="font-semibold text-[#101B3F]">
        Rule-based recommendations
      </span>
      <button
        type="button"
        data-action="open-formula-modal"
        onClick={onOpenFormula}
        className="font-semibold text-[#2B4FD8] hover:underline"
      >
        How this is calculated
      </button>
    </div>
  );
}

function ChartEncodingLegend({ showExcluded = false }: { showExcluded?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#2D3A5F]">
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block h-3 w-3 rounded-full bg-[#2B4FD8]"
          aria-hidden="true"
        />
        <span>Your price</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block h-3.5 w-0.5 bg-[#101B3F]"
          aria-hidden="true"
        />
        <span>Market median</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <polygon
            points="6,1 11,6 6,11 1,6"
            fill="#FFC93C"
            stroke="#101B3F"
            strokeWidth="1.5"
          />
        </svg>
        <span>Suggested price</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#C62833]"
          aria-hidden="true"
        />
        <span>Margin floor</span>
      </span>
      {showExcluded && (
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-full border-2 border-dashed border-[#C62833] bg-[#FFFFFF]"
            aria-hidden="true"
          />
          <span>Excluded (&lt;60 match)</span>
        </span>
      )}
    </div>
  );
}

function CompetitorPriceDotsChart({
  product,
  activePrice,
  floorPrice,
}: {
  product: ComputedProduct;
  activePrice: number;
  floorPrice: number;
}) {
  const [viewAsTable, setViewAsTable] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const ownBase = toBasePack(product.raw.packAmount, product.raw.packUnit);
  const perScale = ownBase.amountInBase >= 100 ? 100 : ownBase.amountInBase;
  const activeUnitPrice = (activePrice / ownBase.amountInBase) * perScale;
  const activeUnitFloor = (floorPrice / ownBase.amountInBase) * perScale;

  const allValues = [
    ...product.scoredCompetitors.map((c) => c.normalizedUnitPrice),
    product.unitPriceCurrent,
    activeUnitPrice,
    activeUnitFloor,
    product.unitMarketMedian,
  ];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const pad = Math.max((rawMax - rawMin) * 0.14, 2);
  const domainMin = Math.max(0, Math.floor(rawMin - pad));
  const domainMax = Math.ceil(rawMax + pad);
  const span = Math.max(1, domainMax - domainMin);

  const svgWidth = 600;
  const svgHeight = 156;
  const padLeft = 36;
  const padRight = 28;
  const plotWidth = svgWidth - padLeft - padRight;
  const toX = (val: number) => padLeft + ((val - domainMin) / span) * plotWidth;

  const activeCompetitor =
    hoveredIdx !== null ? product.scoredCompetitors[hoveredIdx] : null;

  return (
    <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-display text-[16px] font-bold text-[#101B3F]">
            Competitor price dots ({product.unitDisplayLabel})
          </h4>
          <p className="text-[13px] text-[#3D4A6B]">
            Hover or focus any seller dot to inspect unit rate, pack size, date, and match score.
          </p>
        </div>
        <button
          type="button"
          data-action="toggle-competitor-dots-table"
          onClick={() => setViewAsTable((prev) => !prev)}
          aria-pressed={viewAsTable}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
        >
          <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{viewAsTable ? 'View as chart' : 'View as table'}</span>
        </button>
      </div>

      <div className="mt-3">
        <ChartEncodingLegend showExcluded />
      </div>

      {viewAsTable ? (
        <div className="mt-3 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F4F7FC] text-[#101B3F] border-b border-[#D5DEF0]">
              <tr>
                <th className="px-3 py-2 font-semibold">Seller</th>
                <th className="px-3 py-2 font-semibold">Pack</th>
                <th className="px-3 py-2 font-semibold">Listing price</th>
                <th className="px-3 py-2 font-semibold">
                  Unit ({product.unitDisplayLabel})
                </th>
                <th className="px-3 py-2 font-semibold">Match</th>
                <th className="px-3 py-2 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              {product.scoredCompetitors.map((comp) => (
                <tr key={`${comp.seller}-${comp.listingName}`}>
                  <td className="px-3 py-2 font-semibold text-[#101B3F]">
                    {comp.seller}
                  </td>
                  <td className="px-3 py-2 text-[#2D3A5F] tabular-price">
                    {comp.packAmount} {comp.packUnit}
                  </td>
                  <td className="px-3 py-2 text-[#101B3F] tabular-price">
                    {formatINR(comp.price)}
                  </td>
                  <td className="px-3 py-2 text-[#101B3F] tabular-price">
                    ₹{comp.normalizedUnitPrice.toFixed(1)}
                  </td>
                  <td className="px-3 py-2 text-[#2D3A5F] tabular-price">
                    {comp.matchScore} — {comp.matchLabel}
                  </td>
                  <td className="px-3 py-2 text-[#2D3A5F] tabular-price">
                    {formatDateShort(comp.date)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-3">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            data-chart="competitor-dots"
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label={`Competitor unit price dots for ${product.raw.name}. Margin floor at ₹${activeUnitFloor.toFixed(1)}, market median at ₹${product.unitMarketMedian.toFixed(1)}, your price at ₹${product.unitPriceCurrent.toFixed(1)}, and target price at ₹${activeUnitPrice.toFixed(1)} ${product.unitDisplayLabel}.`}
          >
            <line
              x1={padLeft}
              y1={108}
              x2={svgWidth - padRight}
              y2={108}
              stroke="#D5DEF0"
              strokeWidth="2"
            />
            <text
              x={padLeft}
              y={132}
              fontSize="11"
              fill="#3D4A6B"
              className="tabular-price"
            >
              ₹{domainMin}
            </text>
            <text
              x={svgWidth - padRight}
              y={132}
              textAnchor="end"
              fontSize="11"
              fill="#3D4A6B"
              className="tabular-price"
            >
              ₹{domainMax} {product.unitDisplayLabel}
            </text>

            <line
              x1={toX(activeUnitFloor)}
              y1={24}
              x2={toX(activeUnitFloor)}
              y2={114}
              stroke="#C62833"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text
              x={toX(activeUnitFloor)}
              y={16}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#C62833"
              className="tabular-price"
            >
              Floor ₹{activeUnitFloor.toFixed(0)}
            </text>

            <line
              x1={toX(product.unitMarketMedian)}
              y1={38}
              x2={toX(product.unitMarketMedian)}
              y2={114}
              stroke="#101B3F"
              strokeWidth="2.5"
            />
            <text
              x={toX(product.unitMarketMedian)}
              y={32}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#101B3F"
              className="tabular-price"
            >
              Median ₹{product.unitMarketMedian.toFixed(0)}
            </text>

            {product.scoredCompetitors.map((comp, idx) => {
              const cx = toX(comp.normalizedUnitPrice);
              const cy = comp.includedInMedian ? 72 : 90;
              const isActive = hoveredIdx === idx;
              return (
                <g
                  key={`${comp.seller}-${comp.listingName}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${comp.seller}, ${comp.packAmount} ${comp.packUnit} at ${formatINR(comp.price)}, unit rate ₹${comp.normalizedUnitPrice.toFixed(1)}, match score ${comp.matchScore} (${comp.matchLabel}), updated ${formatDateShort(comp.date)}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  className="cursor-pointer focus:outline-none"
                >
                  <circle cx={cx} cy={cy} r={14} fill="transparent" />
                  {comp.includedInMedian ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isActive ? 7.5 : 5.5}
                      fill={comp.isOldData ? '#FFC93C' : '#15803D'}
                      stroke="#101B3F"
                      strokeWidth={isActive ? 2 : 1.2}
                    />
                  ) : (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isActive ? 7 : 5.5}
                      fill="#FFFFFF"
                      stroke="#C62833"
                      strokeWidth="2"
                      strokeDasharray="2.5 2"
                    />
                  )}
                </g>
              );
            })}

            <circle
              cx={toX(product.unitPriceCurrent)}
              cy={108}
              r={7}
              fill="#2B4FD8"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <text
              x={toX(product.unitPriceCurrent)}
              y={146}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#2B4FD8"
              className="tabular-price"
            >
              You ₹{product.unitPriceCurrent.toFixed(0)}
            </text>

            <polygon
              points={`${toX(activeUnitPrice)},99 ${toX(activeUnitPrice) + 8},108 ${toX(activeUnitPrice)},117 ${toX(activeUnitPrice) - 8},108`}
              fill="#FFC93C"
              stroke="#101B3F"
              strokeWidth="1.8"
            />
            <text
              x={toX(activeUnitPrice)}
              y={54}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#101B3F"
              className="tabular-price"
            >
              Target ₹{activeUnitPrice.toFixed(0)}
            </text>
          </svg>

          <div
            role="status"
            className="mt-2 min-h-[42px] rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-2 text-[13px] text-[#101B3F]"
          >
            {activeCompetitor ? (
              <div className="flex flex-wrap items-center justify-between gap-2 tabular-price">
                <span>
                  <strong>{activeCompetitor.seller}</strong> —{' '}
                  {formatINR(activeCompetitor.price)} for{' '}
                  {activeCompetitor.packAmount} {activeCompetitor.packUnit} (₹
                  {activeCompetitor.normalizedUnitPrice.toFixed(1)}{' '}
                  {product.unitDisplayLabel})
                </span>
                <span>
                  Updated {formatDateShort(activeCompetitor.date)} | Match{' '}
                  <strong>{activeCompetitor.matchScore}/100</strong> (
                  {activeCompetitor.matchLabel})
                </span>
              </div>
            ) : (
              <span className="text-[#3D4A6B]">
                Select or focus any dot above to inspect seller details and match score.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function WhereProductsSitScatter({
  products,
  selectedId,
  onSelectProduct,
}: {
  products: ComputedProduct[];
  selectedId: string | null;
  onSelectProduct: (id: string) => void;
}) {
  const [viewAsTable, setViewAsTable] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const svgWidth = 640;
  const svgHeight = 320;
  const padL = 54;
  const padR = 24;
  const padT = 26;
  const padB = 46;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;

  const minX = -25;
  const maxX = 35;
  const minY = -25;
  const maxY = 35;

  const toX = (val: number) =>
    padL +
    ((Math.max(minX, Math.min(maxX, val)) - minX) / (maxX - minX)) * plotW;
  const toY = (val: number) =>
    padT +
    ((maxY - Math.max(minY, Math.min(maxY, val))) / (maxY - minY)) * plotH;

  const activeItem = products.find(
    (p) => p.raw.id === (focusedId ?? selectedId)
  );

  return (
    <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[20px] font-bold text-[#101B3F]">
            Where your products sit
          </h3>
          <p className="mt-1 text-[14px] text-[#3D4A6B]">
            Your price vs market median (%) against 3-month sales change (%). Click any point to inspect that product.
          </p>
        </div>
        <button
          type="button"
          data-action="toggle-scatter-table"
          onClick={() => setViewAsTable((prev) => !prev)}
          aria-pressed={viewAsTable}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
        >
          <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{viewAsTable ? 'View as chart' : 'View as table'}</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#2D3A5F]">
        <span className="inline-flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <polygon
              points="6,11 1,2 11,2"
              fill="#C62833"
              stroke="#101B3F"
              strokeWidth="1"
            />
          </svg>
          <span>Overpriced</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <polygon
              points="6,1 11,10 1,10"
              fill="#15803D"
              stroke="#101B3F"
              strokeWidth="1"
            />
          </svg>
          <span>Underpriced</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <rect x="2" y="2" width="8" height="8" fill="#101B3F" />
          </svg>
          <span>Well priced</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3.5 w-0.5 bg-[#101B3F]"
            aria-hidden="true"
          />
          <span>Market median (0%)</span>
        </span>
      </div>

      {viewAsTable ? (
        <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F4F7FC] text-[#101B3F] border-b border-[#D5DEF0]">
              <tr>
                <th className="px-3 py-2 font-semibold">Product</th>
                <th className="px-3 py-2 font-semibold">Vs median</th>
                <th className="px-3 py-2 font-semibold">3-mo sales</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              {products.map((p) => (
                <tr key={p.raw.id}>
                  <td className="px-3 py-2 font-semibold text-[#101B3F]">
                    {p.raw.name}
                  </td>
                  <td className="px-3 py-2 tabular-price text-[#101B3F]">
                    {p.vsMedianPct > 0 ? '+' : ''}
                    {p.vsMedianPct.toFixed(1)}%
                  </td>
                  <td className="px-3 py-2 tabular-price text-[#101B3F]">
                    {p.raw.salesTrendPct > 0 ? '+' : ''}
                    {p.raw.salesTrendPct}%
                  </td>
                  <td className="px-3 py-2">
                    {p.status === 'overpriced'
                      ? 'Overpriced'
                      : p.status === 'underpriced'
                        ? 'Underpriced'
                        : 'Well priced'}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      data-action="scatter-table-inspect"
                      onClick={() => onSelectProduct(p.raw.id)}
                      className="font-semibold text-[#2B4FD8] hover:underline"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            data-chart="where-products-sit"
            className="w-full h-auto"
            role="img"
            aria-label={`Scatter plot of ${products.length} products comparing price difference from market median on the horizontal axis against 3-month sales trend on the vertical axis. ${products.filter((p) => p.status === 'overpriced').length} products sit in overpriced and falling territory, ${products.filter((p) => p.status === 'underpriced').length} sit in underpriced and selling territory, and ${products.filter((p) => p.status === 'well_priced').length} are well priced.`}
          >
            <rect
              x={padL}
              y={padT}
              width={plotW}
              height={plotH}
              fill="#F4F7FC"
              stroke="#D5DEF0"
            />
            <rect
              x={padL}
              y={padT}
              width={toX(0) - padL}
              height={toY(0) - padT}
              fill="#15803D"
              fillOpacity="0.06"
            />
            <rect
              x={toX(0)}
              y={toY(0)}
              width={padL + plotW - toX(0)}
              height={padT + plotH - toY(0)}
              fill="#C62833"
              fillOpacity="0.06"
            />
            <line
              x1={padL}
              y1={toY(0)}
              x2={padL + plotW}
              y2={toY(0)}
              stroke="#101B3F"
              strokeOpacity="0.35"
              strokeDasharray="4 4"
            />
            <line
              x1={toX(0)}
              y1={padT}
              x2={toX(0)}
              y2={padT + plotH}
              stroke="#101B3F"
              strokeWidth="2"
            />
            <text
              x={padL + 10}
              y={padT + 18}
              fontSize="12"
              fontWeight="700"
              fill="#15803D"
            >
              Underpriced and selling
            </text>
            <text
              x={padL + plotW - 10}
              y={padT + plotH - 12}
              textAnchor="end"
              fontSize="12"
              fontWeight="700"
              fill="#C62833"
            >
              Overpriced and falling
            </text>

            {[-20, -10, 0, 10, 20, 30].map((tick) => (
              <text
                key={`x-${tick}`}
                x={toX(tick)}
                y={padT + plotH + 18}
                textAnchor="middle"
                fontSize="11"
                fill="#3D4A6B"
                className="tabular-price"
              >
                {tick > 0 ? `+${tick}%` : `${tick}%`}
              </text>
            ))}
            <text
              x={padL + plotW / 2}
              y={svgHeight - 6}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#101B3F"
            >
              Your price vs market median (%)
            </text>

            {[-20, -10, 0, 10, 20, 30].map((tick) => (
              <text
                key={`y-${tick}`}
                x={padL - 8}
                y={toY(tick) + 4}
                textAnchor="end"
                fontSize="11"
                fill="#3D4A6B"
                className="tabular-price"
              >
                {tick > 0 ? `+${tick}%` : `${tick}%`}
              </text>
            ))}

            {products.map((p) => {
              const cx = toX(p.vsMedianPct);
              const cy = toY(p.raw.salesTrendPct);
              const isSelected =
                selectedId === p.raw.id || focusedId === p.raw.id;

              return (
                <g
                  key={p.raw.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${p.raw.name}: ${p.vsMedianPct > 0 ? '+' : ''}${p.vsMedianPct.toFixed(1)}% vs market median, ${p.raw.salesTrendPct > 0 ? '+' : ''}${p.raw.salesTrendPct}% sales change. Press Enter to inspect.`}
                  onClick={() => onSelectProduct(p.raw.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProduct(p.raw.id);
                    }
                  }}
                  onMouseEnter={() => setFocusedId(p.raw.id)}
                  onMouseLeave={() => setFocusedId(null)}
                  onFocus={() => setFocusedId(p.raw.id)}
                  onBlur={() => setFocusedId(null)}
                  className="cursor-pointer focus:outline-none"
                >
                  <circle cx={cx} cy={cy} r={16} fill="transparent" />
                  {isSelected && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={12}
                      fill="none"
                      stroke="#2B4FD8"
                      strokeWidth="2.2"
                    />
                  )}
                  {p.status === 'overpriced' ? (
                    <polygon
                      points={`${cx},${cy + 8} ${cx - 7.5},${cy - 6} ${cx + 7.5},${cy - 6}`}
                      fill="#C62833"
                      stroke="#101B3F"
                      strokeWidth="1.3"
                    />
                  ) : p.status === 'underpriced' ? (
                    <polygon
                      points={`${cx},${cy - 8} ${cx + 7.5},${cy + 6} ${cx - 7.5},${cy + 6}`}
                      fill="#15803D"
                      stroke="#101B3F"
                      strokeWidth="1.3"
                    />
                  ) : (
                    <rect
                      x={cx - 6}
                      y={cy - 6}
                      width={12}
                      height={12}
                      fill="#101B3F"
                      stroke="#FFFFFF"
                      strokeWidth="1.4"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          <div className="mt-2 min-h-[38px] rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-2 text-[13px] text-[#101B3F]">
            {activeItem ? (
              <div className="flex flex-wrap items-center justify-between gap-2 tabular-price">
                <span>
                  <strong>{activeItem.raw.name}</strong> (
                  {formatINR(activeItem.raw.currentPrice)})
                </span>
                <span>
                  {activeItem.vsMedianPct > 0 ? '+' : ''}
                  {activeItem.vsMedianPct.toFixed(1)}% vs median |{' '}
                  {activeItem.raw.salesTrendPct > 0 ? '+' : ''}
                  {activeItem.raw.salesTrendPct}% sales in 3 months
                </span>
              </div>
            ) : (
              <span className="text-[#3D4A6B]">
                Select any triangle or square to inspect that product.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MarginBeforeAfterChart({
  products,
  decisions,
  marginFloorPct,
}: {
  products: ComputedProduct[];
  decisions: Record<string, RowDecision>;
  marginFloorPct: number;
}) {
  const [viewAsTable, setViewAsTable] = useState(false);

  const svgWidth = 640;
  const rowH = 38;
  const padL = 185;
  const padR = 46;
  const padT = 26;
  const padB = 34;
  const svgHeight = padT + products.length * rowH + padB;
  const plotW = svgWidth - padL - padR;

  const maxMargin = 55;
  const toX = (m: number) =>
    padL + (Math.max(0, Math.min(maxMargin, m)) / maxMargin) * plotW;

  const rows = products.map((p) => {
    const decision = decisions[p.raw.id] ?? 'pending';
    const afterPrice =
      decision === 'rejected' ? p.raw.currentPrice : p.recommendedPrice;
    const afterMarginPct = ((afterPrice - p.raw.cost) / afterPrice) * 100;
    return {
      product: p,
      decision,
      beforeMargin: p.currentMarginPct,
      afterMargin: afterMarginPct,
      afterPrice,
    };
  });

  return (
    <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[20px] font-bold text-[#101B3F]">
            Margin before and after (simulated)
          </h3>
          <p className="mt-1 text-[14px] text-[#3D4A6B]">
            Current gross margin vs post-recommendation margin. Updates live with the margin floor and Accept/Keep decisions.
          </p>
        </div>
        <button
          type="button"
          data-action="toggle-margin-chart-table"
          onClick={() => setViewAsTable((prev) => !prev)}
          aria-pressed={viewAsTable}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
        >
          <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{viewAsTable ? 'View as chart' : 'View as table'}</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#2D3A5F]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-5 rounded-[2px] bg-[#2B4FD8]"
            aria-hidden="true"
          />
          <span>Current margin (Cobalt)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <polygon
              points="6,1 11,6 6,11 1,6"
              fill="#FFC93C"
              stroke="#101B3F"
              strokeWidth="1.4"
            />
          </svg>
          <span>After price (Suggested / Accepted)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#C62833]"
            aria-hidden="true"
          />
          <span>Margin floor ({marginFloorPct}%)</span>
        </span>
      </div>

      {viewAsTable ? (
        <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F4F7FC] text-[#101B3F] border-b border-[#D5DEF0]">
              <tr>
                <th className="px-3 py-2 font-semibold">Product</th>
                <th className="px-3 py-2 font-semibold">Current margin</th>
                <th className="px-3 py-2 font-semibold">After margin</th>
                <th className="px-3 py-2 font-semibold">Floor</th>
                <th className="px-3 py-2 font-semibold">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              {rows.map((r) => (
                <tr key={r.product.raw.id}>
                  <td className="px-3 py-2 font-semibold text-[#101B3F]">
                    {r.product.raw.name}
                  </td>
                  <td className="px-3 py-2 tabular-price text-[#2B4FD8] font-semibold">
                    {r.beforeMargin.toFixed(1)}%
                  </td>
                  <td className="px-3 py-2 tabular-price text-[#101B3F] font-semibold">
                    {r.afterMargin.toFixed(1)}%
                  </td>
                  <td className="px-3 py-2 tabular-price text-[#C62833]">
                    {marginFloorPct}%
                  </td>
                  <td className="px-3 py-2 text-[#2D3A5F]">
                    {r.decision === 'rejected'
                      ? 'Kept mine'
                      : r.decision === 'accepted'
                        ? 'Accepted'
                        : 'Pending'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            data-chart="margin-before-after"
            className="w-full min-w-[330px] h-auto"
            role="img"
            aria-label={`Paired horizontal bar chart comparing current gross margin and suggested gross margin across all ${products.length} products against the ${marginFloorPct}% margin floor line.`}
          >
            {[0, 10, 20, 30, 40, 50].map((tick) => (
              <g key={`mg-${tick}`}>
                <line
                  x1={toX(tick)}
                  y1={padT}
                  x2={toX(tick)}
                  y2={svgHeight - padB}
                  stroke="#E6EDFA"
                  strokeWidth="1"
                />
                <text
                  x={toX(tick)}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#3D4A6B"
                  className="tabular-price"
                >
                  {tick}%
                </text>
              </g>
            ))}

            {rows.map((r, idx) => {
              const yTop = padT + idx * rowH;
              const shortName =
                r.product.raw.name.length > 26
                  ? `${r.product.raw.name.slice(0, 24)}...`
                  : r.product.raw.name;
              const afterColor =
                r.decision === 'rejected'
                  ? '#8A96B2'
                  : r.afterMargin >= r.beforeMargin
                    ? '#15803D'
                    : '#C62833';

              return (
                <g key={r.product.raw.id}>
                  <text
                    x={padL - 10}
                    y={yTop + 21}
                    textAnchor="end"
                    fontSize="11.5"
                    fontWeight="600"
                    fill="#101B3F"
                  >
                    {shortName}
                  </text>
                  <rect
                    x={padL}
                    y={yTop + 6}
                    width={Math.max(2, toX(r.beforeMargin) - padL)}
                    height={8}
                    rx={2}
                    fill="#2B4FD8"
                  />
                  <circle
                    cx={toX(r.beforeMargin)}
                    cy={yTop + 10}
                    r={4}
                    fill="#2B4FD8"
                  />
                  <rect
                    x={padL}
                    y={yTop + 18}
                    width={Math.max(2, toX(r.afterMargin) - padL)}
                    height={8}
                    rx={2}
                    fill={afterColor}
                  />
                  <polygon
                    points={`${toX(r.afterMargin)},16 ${toX(r.afterMargin) + 5},22 ${toX(r.afterMargin)},28 ${toX(r.afterMargin) - 5},22`}
                    transform={`translate(0, ${yTop})`}
                    fill="#FFC93C"
                    stroke="#101B3F"
                    strokeWidth="1.2"
                  />
                  <text
                    x={Math.max(toX(r.beforeMargin), toX(r.afterMargin)) + 10}
                    y={yTop + 23}
                    fontSize="11"
                    fontWeight="600"
                    fill="#101B3F"
                    className="tabular-price"
                  >
                    {r.beforeMargin.toFixed(0)}% to {r.afterMargin.toFixed(0)}%
                  </text>
                </g>
              );
            })}

            <line
              x1={toX(marginFloorPct)}
              y1={padT - 4}
              x2={toX(marginFloorPct)}
              y2={svgHeight - padB + 4}
              stroke="#C62833"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text
              x={toX(marginFloorPct)}
              y={14}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#C62833"
              className="tabular-price"
            >
              Floor {marginFloorPct}%
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}

function MatchScoreHistogram({
  allCompetitors,
}: {
  allCompetitors: ScoredCompetitor[];
}) {
  const [viewAsTable, setViewAsTable] = useState(false);

  const buckets = [
    { label: '0–39', fullLabel: '0–39 (Excluded)', min: 0, max: 39, included: false },
    { label: '40–59', fullLabel: '40–59 (Excluded)', min: 40, max: 59, included: false },
    { label: '60–79', fullLabel: '60–79 (Comparable)', min: 60, max: 79, included: true },
    { label: '80–100', fullLabel: '80–100 (Same product)', min: 80, max: 100, included: true },
  ].map((b) => ({
    ...b,
    count: allCompetitors.filter(
      (c) => c.matchScore >= b.min && c.matchScore <= b.max
    ).length,
  }));

  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  const svgWidth = 480;
  const svgHeight = 200;
  const padL = 36;
  const padR = 20;
  const padT = 26;
  const padB = 42;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;
  const colW = plotW / buckets.length;

  return (
    <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[20px] font-bold text-[#101B3F]">
            Match score distribution
          </h3>
          <p className="mt-1 text-[14px] text-[#3D4A6B]">
            All {allCompetitors.length} competitor listings (sample data synthetic). Below 60 excluded from medians.
          </p>
        </div>
        <button
          type="button"
          data-action="toggle-histogram-table"
          onClick={() => setViewAsTable((prev) => !prev)}
          aria-pressed={viewAsTable}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
        >
          <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{viewAsTable ? 'View as chart' : 'View as table'}</span>
        </button>
      </div>

      {viewAsTable ? (
        <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#F4F7FC] text-[#101B3F] border-b border-[#D5DEF0]">
              <tr>
                <th className="px-3 py-2 font-semibold">Score band</th>
                <th className="px-3 py-2 font-semibold">Listings</th>
                <th className="px-3 py-2 font-semibold">Median status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              {buckets.map((b) => (
                <tr key={b.label}>
                  <td className="px-3 py-2 font-semibold text-[#101B3F] tabular-price">
                    {b.label}
                  </td>
                  <td className="px-3 py-2 tabular-price text-[#101B3F]">
                    {b.count}
                  </td>
                  <td className="px-3 py-2 text-[#2D3A5F]">
                    {b.included ? 'Included in median' : 'Excluded from median'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            data-chart="match-score-histogram"
            className="w-full h-auto"
            role="img"
            aria-label={`Histogram of match scores across ${allCompetitors.length} listings: ${buckets.map((b) => `${b.count} in ${b.fullLabel}`).join(', ')}.`}
          >
            <line
              x1={padL}
              y1={padT + plotH}
              x2={padL + plotW}
              y2={padT + plotH}
              stroke="#101B3F"
              strokeOpacity="0.25"
            />
            {buckets.map((b, idx) => {
              const barW = colW * 0.56;
              const x = padL + idx * colW + (colW - barW) / 2;
              const barH = (b.count / maxCount) * (plotH - 12);
              const y = padT + plotH - barH;
              return (
                <g key={b.label}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(2, barH)}
                    rx={4}
                    fill={b.included ? '#15803D' : '#C62833'}
                    fillOpacity={b.included ? 0.88 : 0.78}
                    stroke="#101B3F"
                    strokeWidth="1"
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#101B3F"
                    className="tabular-price"
                  >
                    {b.count}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={padT + plotH + 17}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="#101B3F"
                    className="tabular-price"
                  >
                    {b.label}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={padT + plotH + 32}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#3D4A6B"
                  >
                    {b.included ? 'Included' : 'Excluded'}
                  </text>
                </g>
              );
            })}
            <line
              x1={padL + 2 * colW}
              y1={padT - 6}
              x2={padL + 2 * colW}
              y2={padT + plotH + 4}
              stroke="#101B3F"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text
              x={padL + 2 * colW}
              y={14}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#101B3F"
            >
              Threshold 60
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}

function MatchAccuracyCard({
  matchAccuracyResults,
}: {
  matchAccuracyResults: ReturnType<typeof evaluateMatchAccuracy>;
}) {
  return (
    <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[20px] font-bold text-[#101B3F]">
            Match accuracy
          </h3>
          <p className="mt-1 text-[14px] text-[#3D4A6B]">
            Measured on sample pairs
          </p>
        </div>
        <span className="rounded-[6px] bg-[#FFC93C] px-3 py-1 text-[14px] font-bold text-[#101B3F] tabular-price">
          Match accuracy: {matchAccuracyResults.correctCount} of{' '}
          {matchAccuracyResults.total} ({matchAccuracyResults.accuracyPct}%) on a labelled sample set
        </span>
      </div>

      <p className="mt-3 text-[14px] leading-[1.55] text-[#2D3A5F]">
        Evaluated live across {matchAccuracyResults.total} hand-labelled product pairs at the 60 match threshold. Pairs where token overlap and pack rules miss a semantic difference appear below for manual review.
      </p>

      <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
        <table className="w-full text-left text-[13px]">
          <caption className="sr-only">
            Sample pairs where the automated match scorer disagreed with the hand label
          </caption>
          <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">
                Product A
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Product B
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Score
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Expected
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Scorer
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D5DEF0] text-[#2D3A5F]">
            {matchAccuracyResults.wrongPairs.map((pair) => (
              <tr key={`${pair.nameA}-${pair.nameB}`}>
                <td className="px-3 py-2 font-semibold text-[#101B3F]">
                  {pair.nameA}
                </td>
                <td className="px-3 py-2 font-semibold text-[#101B3F]">
                  {pair.nameB}
                </td>
                <td className="px-3 py-2 tabular-price font-bold text-[#101B3F]">
                  {pair.score}
                </td>
                <td className="px-3 py-2">
                  {pair.isSameProduct ? 'Same product' : 'Different'}
                </td>
                <td className="px-3 py-2 text-[#C62833] font-semibold">
                  {pair.predictedSame ? 'Matched (60+)' : 'Excluded (<60)'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProductsTableWithDrawer({
  products,
  decisions,
  onDecideProduct,
  openDrawerId,
  setOpenDrawerId,
  whatIfPrices,
  setWhatIfPrices,
  onOpenFormula,
  dataMode = 'sample',
  uploadedFileName = null,
}: {
  products: ComputedProduct[];
  decisions: Record<string, RowDecision>;
  onDecideProduct: (
    productId: string,
    action: 'accepted' | 'rejected' | 'pending'
  ) => void;
  openDrawerId: string | null;
  setOpenDrawerId: React.Dispatch<React.SetStateAction<string | null>>;
  whatIfPrices: Record<string, number>;
  setWhatIfPrices: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  onOpenFormula: () => void;
  dataMode?: DataMode;
  uploadedFileName?: string | null;
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-8 text-center">
        <p className="font-display text-[18px] font-bold text-[#101B3F]">
          No products match the current filter
        </p>
        <p className="mt-1 text-[14px] text-[#3D4A6B]">
          Clear your search text or select All to view all sample SKUs.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF]">
      <table className="w-full min-w-[780px] border-collapse text-left text-[14px]">
        <caption className="sr-only">
          GreenLeaf Organics product pricing recommendations and margin guardrails (sample data synthetic)
        </caption>
        <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
          <tr>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Product
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Your price and cost
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Market median (60+ match)
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              3-mo sales
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <span className="inline-flex items-center gap-2">
                <span>Suggested and floor</span>
                <span className="rounded-[6px] bg-[#6D4AFF] px-2 py-0.5 text-[11px] font-bold text-white">
                  Rule-based
                </span>
              </span>
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Decision
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D5DEF0]">
          {products.map((p) => {
            const isDrawerOpen = openDrawerId === p.raw.id;
            const decision = decisions[p.raw.id] ?? 'pending';
            const activeWhatIf = whatIfPrices[p.raw.id] ?? p.recommendedPrice;
            const whatIfClamped = Math.max(p.floorPrice, activeWhatIf);
            const whatIfMargin =
              ((whatIfClamped - p.raw.cost) / whatIfClamped) * 100;
            const whatIfBreakEven =
              ((p.raw.currentPrice - p.raw.cost) / (whatIfClamped - p.raw.cost) -
                1) *
              100;

            return (
              <React.Fragment key={p.raw.id}>
                <tr
                  id={`demo-row-${p.raw.id}`}
                  className={
                    isDrawerOpen ? 'bg-[#F4F7FC]' : 'hover:bg-[#F4F7FC]/60'
                  }
                >
                  <td className="px-4 py-3.5 align-top">
                    <button
                      type="button"
                      data-action="product-toggle-drawer"
                      aria-expanded={isDrawerOpen}
                      onClick={() =>
                        setOpenDrawerId(isDrawerOpen ? null : p.raw.id)
                      }
                      className="group flex items-start gap-2 text-left"
                    >
                      <span className="mt-0.5 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] p-1 text-[#101B3F] group-hover:border-[#2B4FD8] group-hover:text-[#2B4FD8]">
                        {isDrawerOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span>
                        <span className="block font-display text-[15px] font-bold text-[#101B3F] group-hover:text-[#2B4FD8]">
                          {p.raw.name}
                        </span>
                        <span className="block text-[13px] text-[#3D4A6B]">
                          {p.includedCount} matched sellers
                          {p.excludedCount > 0 ? `, ${p.excludedCount} excluded` : ''}
                        </span>
                      </span>
                    </button>
                  </td>

                  <td className="px-4 py-3.5 align-top tabular-price">
                    <span className="font-bold text-[#101B3F]">
                      {formatINR(p.raw.currentPrice)}
                    </span>
                    <span className="block text-[13px] text-[#3D4A6B]">
                      Cost {formatINR(p.raw.cost)} ({p.currentMarginPct.toFixed(1)}%)
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top tabular-price">
                    <span className="font-semibold text-[#101B3F]">
                      {formatINR(p.marketMedian)}
                    </span>
                    <span className="block text-[13px] text-[#3D4A6B]">
                      ₹{p.unitMarketMedian.toFixed(1)} {p.unitDisplayLabel}
                    </span>
                    {p.hasOldData && (
                      <span className="mt-1 inline-block rounded-[6px] bg-[#FFC93C] px-2 py-0.5 text-[12px] font-bold text-[#101B3F]">
                        Old data
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top tabular-price">
                    <span
                      className={`font-semibold ${
                        p.raw.salesTrendPct > 0
                          ? 'text-[#15803D]'
                          : p.raw.salesTrendPct < 0
                            ? 'text-[#C62833]'
                            : 'text-[#101B3F]'
                      }`}
                    >
                      {p.raw.salesTrendPct > 0 ? '+' : ''}
                      {p.raw.salesTrendPct}%
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top tabular-price">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[17px] font-extrabold text-[#101B3F]">
                        {formatINR(p.recommendedPrice)}
                      </span>
                      <span
                        className={`inline-block rounded-[6px] px-2 py-0.5 text-[12px] font-bold ${
                          p.status === 'overpriced'
                            ? 'bg-[#C62833] text-white'
                            : p.status === 'underpriced'
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#E6EDFA] text-[#101B3F]'
                        }`}
                      >
                        {p.status === 'overpriced'
                          ? 'Overpriced'
                          : p.status === 'underpriced'
                            ? 'Underpriced'
                            : 'Well priced'}
                      </span>
                    </div>
                    <span className="mt-0.5 block text-[13px] text-[#3D4A6B]">
                      Margin {p.recommendedMarginPct.toFixed(1)}% | Floor{' '}
                      {formatINR(p.floorPrice)}
                    </span>
                    {p.adjustedToFloor && (
                      <span className="mt-1 inline-block rounded-[6px] bg-[#FFC93C] px-2 py-0.5 text-[12px] font-bold text-[#101B3F]">
                        Adjusted to your margin floor
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-action="product-accept-price"
                        aria-pressed={decision === 'accepted'}
                        onClick={() =>
                          onDecideProduct(
                            p.raw.id,
                            decision === 'accepted' ? 'pending' : 'accepted'
                          )
                        }
                        className={`rounded-[6px] px-2.5 py-1.5 text-[13px] font-semibold ${
                          decision === 'accepted'
                            ? 'bg-[#15803D] text-white'
                            : 'border border-[#D5DEF0] bg-[#FFFFFF] text-[#101B3F] hover:border-[#15803D]'
                        }`}
                      >
                        {decision === 'accepted' ? 'Accepted' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        data-action="product-reject-price"
                        aria-pressed={decision === 'rejected'}
                        onClick={() =>
                          onDecideProduct(
                            p.raw.id,
                            decision === 'rejected' ? 'pending' : 'rejected'
                          )
                        }
                        className={`rounded-[6px] px-2.5 py-1.5 text-[13px] font-semibold ${
                          decision === 'rejected'
                            ? 'bg-[#101B3F] text-white'
                            : 'border border-[#D5DEF0] bg-[#FFFFFF] text-[#101B3F] hover:border-[#101B3F]'
                        }`}
                      >
                        {decision === 'rejected' ? 'Kept mine' : 'Keep'}
                      </button>
                      {decision !== 'pending' && (
                        <button
                          type="button"
                          data-action="product-undo-price"
                          onClick={() => onDecideProduct(p.raw.id, 'pending')}
                          className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2 py-1.5 text-[12px] font-semibold text-[#3D4A6B] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
                        >
                          Undo
                        </button>
                      )}
                    </div>
                  </td>
                </tr>

                {isDrawerOpen && (
                  <tr>
                    <td
                      colSpan={6}
                      className="bg-[#F4F7FC] px-4 py-5 sm:px-6 border-b border-[#D5DEF0]"
                    >
                      <div className="space-y-5">
                        <div
                          data-tour="drawer-calculation"
                          className="flex flex-wrap items-start justify-between gap-4"
                        >
                          <div className="max-w-[68ch] space-y-1.5">
                            <RuleBasedRecommendationHeader
                              onOpenFormula={onOpenFormula}
                            />
                            <p className="text-[15px] text-[#2D3A5F]">
                              {p.reason}{' '}
                              <span className="text-[13px] text-[#3D4A6B]">
                                (
                                {dataMode === 'upload' && uploadedFileName
                                  ? `Uploaded by owner: ${uploadedFileName}`
                                  : 'Sample data (synthetic)'}
                                , simulated)
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            data-action="product-close-drawer"
                            onClick={() => setOpenDrawerId(null)}
                            className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
                          >
                            Close drawer
                          </button>
                        </div>

                        <div
                          data-tour="drawer-whatif"
                          className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                              <label
                                htmlFor={`whatif-${p.raw.id}`}
                                className="text-[14px] font-semibold text-[#101B3F]"
                              >
                                What-if price simulator (locked at {formatINR(p.floorPrice)} floor)
                              </label>
                              <p className="text-[13px] text-[#3D4A6B] tabular-price">
                                Break-even:{' '}
                                {whatIfClamped === p.raw.currentPrice
                                  ? '0.0% unit change (current price)'
                                  : whatIfClamped < p.raw.currentPrice
                                    ? `you must sell ${whatIfBreakEven > 0 ? '+' : ''}${whatIfBreakEven.toFixed(1)}% more units to earn the same profit`
                                    : `you can sell ${Math.abs(whatIfBreakEven).toFixed(1)}% fewer units to earn the same profit`}
                              </p>
                              {activeWhatIf < p.floorPrice && (
                                <p className="mt-1 text-[12.5px] font-bold text-[#C62833] tabular-price">
                                  Tried {formatINR(activeWhatIf)} — clamped to your{' '}
                                  {formatINR(p.floorPrice)} margin floor so you never sell below minimum margin.
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-3 tabular-price">
                              <span className="font-display text-[24px] font-extrabold text-[#101B3F]">
                                {formatINR(whatIfClamped)}
                              </span>
                              <span className="rounded-[6px] bg-[#E6EDFA] px-2.5 py-1 text-[13px] font-semibold text-[#101B3F]">
                                {whatIfMargin.toFixed(1)}% margin
                              </span>
                            </div>
                          </div>

                          <input
                            id={`whatif-${p.raw.id}`}
                            type="range"
                            min={p.floorPrice}
                            max={Math.max(
                              p.floorPrice + 20,
                              Math.ceil(p.marketHigh),
                              p.raw.currentPrice
                            )}
                            step={1}
                            value={whatIfClamped}
                            onChange={(e) =>
                              setWhatIfPrices((prev) => ({
                                ...prev,
                                [p.raw.id]: Number(e.target.value),
                              }))
                            }
                            className="mt-3 w-full accent-[#2B4FD8]"
                          />
                        </div>

                        <CompetitorPriceDotsChart
                          product={p}
                          activePrice={whatIfClamped}
                          floorPrice={p.floorPrice}
                        />

                        <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                          <h4 className="font-display text-[16px] font-bold text-[#101B3F]">
                            Competitor listings and product match scores
                          </h4>
                          <p className="mt-1 text-[13px] text-[#3D4A6B]">
                            Scores combine 70% normalised token similarity and 30% pack compatibility. Listings below 60 are excluded from the market median.
                          </p>

                          <div className="mt-3 divide-y divide-[#D5DEF0]">
                            {p.scoredCompetitors.map((comp) => (
                              <div
                                key={`${comp.seller}-${comp.listingName}`}
                                className="py-3 first:pt-1 last:pb-1 grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center"
                              >
                                <div className="md:col-span-5">
                                  <p className="font-semibold text-[#101B3F]">
                                    {comp.listingName}
                                  </p>
                                  <p className="text-[13px] text-[#3D4A6B]">
                                    {comp.seller} | {formatDateShort(comp.date)} | Source:{' '}
                                    {comp.source}
                                  </p>
                                </div>

                                <div className="md:col-span-3 tabular-price">
                                  <span className="font-bold text-[#101B3F]">
                                    {formatINR(comp.price)}
                                  </span>{' '}
                                  <span className="text-[13px] text-[#3D4A6B]">
                                    ({comp.packAmount} {comp.packUnit} = ₹
                                    {comp.normalizedUnitPrice.toFixed(1)}{' '}
                                    {p.unitDisplayLabel})
                                  </span>
                                  {comp.isOldData && (
                                    <span className="ml-2 inline-block rounded-[6px] bg-[#FFC93C] px-2 py-0.5 text-[12px] font-bold text-[#101B3F]">
                                      Old data
                                    </span>
                                  )}
                                </div>

                                <div className="md:col-span-4">
                                  <div className="flex items-center justify-between gap-2 text-[13px]">
                                    <span
                                      className={`font-semibold ${
                                        comp.matchScore >= 80
                                          ? 'text-[#15803D]'
                                          : comp.matchScore >= 60
                                            ? 'text-[#101B3F]'
                                            : 'text-[#C62833]'
                                      }`}
                                    >
                                      {comp.matchLabel}
                                    </span>
                                    <span className="font-bold text-[#101B3F] tabular-price">
                                      {comp.matchScore}/100
                                    </span>
                                  </div>
                                  <div
                                    className="mt-1 h-2 w-full rounded-[6px] bg-[#E6EDFA] overflow-hidden"
                                    aria-hidden="true"
                                  >
                                    <div
                                      style={{ width: `${comp.matchScore}%` }}
                                      className={`h-full ${
                                        comp.matchScore >= 80
                                          ? 'bg-[#15803D]'
                                          : comp.matchScore >= 60
                                            ? 'bg-[#FFC93C]'
                                            : 'bg-[#C62833]'
                                      }`}
                                    />
                                  </div>
                                  {comp.exclusionReason && (
                                    <p className="mt-1 flex items-start gap-1.5 text-[12.5px] font-medium text-[#C62833]">
                                      <AlertTriangle
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>{comp.exclusionReason}</span>
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AppWorkspace({
  appRoute,
  onNavigateApp,
  onNavigateLanding,
  onNavigateLegal,
  onOpenDataSources,
  computedProducts,
  portfolioSummary,
  engineSettings,
  onUpdateSettings,
  onChangeMarginFloorInstant,
  decisions,
  onDecideProduct,
  onAcceptAll,
  onResetDecisions,
  openDrawerId,
  setOpenDrawerId,
  whatIfPrices,
  setWhatIfPrices,
  productFilter,
  setProductFilter,
  marketFilter,
  setMarketFilter,
  allDemoCompetitors,
  matchAccuracyResults,
  onOpenFormula,
  onTriggerCsvPicker,
  onLoadSampleCsv,
  uploadedFileName,
  uploadedAt,
  uploadedRowCount,
  dataMode,
  lastSavedAt,
  storageStatus,
  storeCounts,
  sources,
  auditLog,
  canUndoUpload,
  onUndoLastUpload,
  onAddSource,
  onResetToSampleData,
  onClearAllData,
  onRestoreBackup,
  onDownloadBackup,
  dbSelfChecks,
  onRerunDbSelfChecks,
  measuredCalcSeconds,
  judgeViewOpen,
  onToggleJudgeView,
  guidedTourStep,
  setGuidedTourStep,
  salesTab,
  setSalesTab,
  assistantOpen,
  setAssistantOpen,
  auditState,
  onRunLinkAndButtonAudit,
}: {
  appRoute: AppRoute;
  onNavigateApp: (route: AppRoute) => void;
  onNavigateLanding: () => void;
  onNavigateLegal: (route: LegalRoute) => void;
  onOpenDataSources: () => void;
  computedProducts: ComputedProduct[];
  portfolioSummary: PortfolioSummary;
  engineSettings: EngineSettings;
  onUpdateSettings: (next: EngineSettings, detail: string) => Promise<void>;
  onChangeMarginFloorInstant: (pct: number) => void;
  decisions: Record<string, RowDecision>;
  onDecideProduct: (
    productId: string,
    action: 'accepted' | 'rejected' | 'pending'
  ) => void;
  onAcceptAll: () => Promise<void>;
  onResetDecisions: () => Promise<void>;
  openDrawerId: string | null;
  setOpenDrawerId: React.Dispatch<React.SetStateAction<string | null>>;
  whatIfPrices: Record<string, number>;
  setWhatIfPrices: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  productFilter: DemoFilter;
  setProductFilter: React.Dispatch<React.SetStateAction<DemoFilter>>;
  marketFilter: 'all' | 'same' | 'comparable' | 'excluded' | 'old';
  setMarketFilter: React.Dispatch<
    React.SetStateAction<'all' | 'same' | 'comparable' | 'excluded' | 'old'>
  >;
  allDemoCompetitors: ScoredCompetitor[];
  matchAccuracyResults: ReturnType<typeof evaluateMatchAccuracy>;
  onOpenFormula: () => void;
  onTriggerCsvPicker: () => void;
  onLoadSampleCsv: () => void;
  uploadedFileName: string | null;
  uploadedAt: string | null;
  uploadedRowCount: number | null;
  dataMode: DataMode;
  lastSavedAt: string | null;
  storageStatus: StorageStatus;
  storeCounts: Record<StoreName, number>;
  sources: SourceRecord[];
  auditLog: AuditLogRecord[];
  canUndoUpload: boolean;
  onUndoLastUpload: () => Promise<void>;
  onAddSource: (
    input: Omit<SourceRecord, 'id' | 'lastUpdated'>
  ) => Promise<void>;
  onResetToSampleData: () => Promise<void>;
  onClearAllData: () => Promise<void>;
  onRestoreBackup: (backup: PricePulseBackup) => Promise<void>;
  onDownloadBackup: () => Promise<void>;
  dbSelfChecks: SelfCheckResult[];
  onRerunDbSelfChecks: () => Promise<void>;
  measuredCalcSeconds: number;
  judgeViewOpen: boolean;
  onToggleJudgeView: () => void;
  guidedTourStep: number | null;
  setGuidedTourStep: React.Dispatch<React.SetStateAction<number | null>>;
  salesTab: 'trend' | 'projection';
  setSalesTab: React.Dispatch<React.SetStateAction<'trend' | 'projection'>>;
  assistantOpen: boolean;
  setAssistantOpen: React.Dispatch<React.SetStateAction<boolean>>;
  auditState: LinkButtonAuditState;
  onRunLinkAndButtonAudit: () => void;
}) {
  const marginFloorPct = engineSettings.marginFloor;
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [floorPopoverOpen, setFloorPopoverOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  const drawerRef = useRef<HTMLDivElement | null>(null);
  const drawerBtnRef = useRef<HTMLButtonElement | null>(null);
  const floorPopoverRef = useRef<HTMLDivElement | null>(null);
  const floorBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!sidebarOpenMobile && !floorPopoverOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (floorPopoverOpen) {
          setFloorPopoverOpen(false);
          floorBtnRef.current?.focus();
        }
        if (sidebarOpenMobile) {
          setSidebarOpenMobile(false);
          drawerBtnRef.current?.focus();
        }
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        floorPopoverOpen &&
        floorPopoverRef.current &&
        !floorPopoverRef.current.contains(target) &&
        floorBtnRef.current &&
        !floorBtnRef.current.contains(target)
      ) {
        setFloorPopoverOpen(false);
      }
      if (
        sidebarOpenMobile &&
        drawerRef.current &&
        !drawerRef.current.contains(target) &&
        drawerBtnRef.current &&
        !drawerBtnRef.current.contains(target)
      ) {
        setSidebarOpenMobile(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [sidebarOpenMobile, floorPopoverOpen]);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    return computedProducts.filter((p) => {
      if (query && !p.raw.name.toLowerCase().includes(query)) return false;
      if (productFilter === 'all') return true;
      if (productFilter === 'low_confidence') return p.isLowConfidence;
      return p.status === productFilter;
    });
  }, [computedProducts, productSearch, productFilter]);

  const priorityProducts = useMemo(
    () =>
      computedProducts.filter(
        (p) => p.status === 'overpriced' || p.status === 'underpriced'
      ),
    [computedProducts]
  );

  const filteredMarketListings = useMemo(() => {
    return allDemoCompetitors.filter((comp) => {
      if (marketFilter === 'same') return comp.matchScore >= 80;
      if (marketFilter === 'comparable')
        return comp.matchScore >= 60 && comp.matchScore <= 79;
      if (marketFilter === 'excluded') return comp.matchScore < 60;
      if (marketFilter === 'old') return comp.isOldData;
      return true;
    });
  }, [allDemoCompetitors, marketFilter]);

  const activeSidebarMeta =
    SIDEBAR_ITEMS.find((i) => i.route === appRoute) ?? SIDEBAR_ITEMS[0];

  const renderSidebarLinks = (isMobile = false) => (
    <nav aria-label={isMobile ? 'App mobile navigation' : 'App navigation'} className="flex-1 space-y-1 py-4">
      {SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = appRoute === item.route;
        return (
          <a
            key={item.route}
            href={`#/app/${item.route}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigateApp(item.route);
              setSidebarOpenMobile(false);
            }}
            aria-current={isActive ? 'page' : undefined}
            className={`flex items-center gap-3 px-4 py-2.5 text-[14px] font-semibold transition-colors border-l-4 ${
              isActive
                ? 'border-[#FFC93C] bg-[#2B4FD8] text-[#FFFFFF]'
                : 'border-transparent text-[#D5DEF0] hover:bg-white/10 hover:text-[#FFFFFF]'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </a>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-[#101B3F] flex">
      {/* Desktop Sidebar (>= 900px) */}
      <aside className="hidden min-[900px]:flex min-[900px]:w-[256px] min-[900px]:shrink-0 min-[900px]:flex-col bg-[#101B3F] text-[#FFFFFF] sticky top-0 h-screen">
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/15">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLanding();
            }}
            className="rounded-[6px]"
          >
            <BrandLogo size={28} darkSurface />
          </a>
        </div>

        {renderSidebarLinks(false)}

        <div className="border-t border-white/15 p-4 space-y-2">
          <p className="text-[12px] text-[#D5DEF0]">
            {dataMode === 'upload' && uploadedFileName
              ? uploadedFileName
              : 'GreenLeaf Organics'}
          </p>
          <p className="text-[12px] text-[#FFC93C] font-semibold">
            {dataMode === 'upload' && uploadedFileName
              ? 'Uploaded by owner'
              : 'Sample data (synthetic)'}
          </p>
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLanding();
            }}
            className="mt-2 inline-flex items-center gap-2 text-[13px] font-semibold text-[#FFFFFF] hover:text-[#FFC93C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to landing page</span>
          </a>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* App Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#D5DEF0] bg-[#FFFFFF]">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                ref={drawerBtnRef}
                type="button"
                data-action="app-toggle-mobile-drawer"
                className="min-[900px]:hidden inline-flex items-center justify-center rounded-[6px] border border-[#D5DEF0] p-2 text-[#101B3F] min-h-[40px] min-w-[40px]"
                aria-expanded={sidebarOpenMobile}
                aria-controls="app-mobile-drawer"
                aria-label={sidebarOpenMobile ? 'Close app menu' : 'Open app menu'}
                onClick={() => setSidebarOpenMobile((prev) => !prev)}
              >
                {sidebarOpenMobile ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>

              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateLanding();
                }}
                className="min-[900px]:hidden rounded-[6px]"
              >
                <BrandLogo size={26} />
              </a>

              <span className="hidden min-[900px]:inline-block font-display text-[18px] font-bold text-[#101B3F]">
                {activeSidebarMeta.label}
              </span>

              <span className="inline-flex items-center rounded-[6px] bg-[#FFC93C] px-2.5 py-1 text-[12px] font-bold text-[#101B3F] whitespace-nowrap">
                {dataMode === 'upload' && uploadedFileName
                  ? 'Uploaded by owner'
                  : 'Sample data (synthetic)'}
              </span>
            </div>

            <div className="relative flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-action="app-start-guided-tour"
                onClick={() => {
                  setGuidedTourStep(0);
                  onNavigateApp('overview');
                }}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2B4FD8] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Guided demo</span>
              </button>

              <button
                type="button"
                data-action="app-upload-csv"
                data-tour="upload-csv"
                onClick={onTriggerCsvPicker}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload CSV</span>
              </button>

              <button
                ref={floorBtnRef}
                type="button"
                data-action="app-toggle-floor-popover"
                aria-expanded={floorPopoverOpen}
                aria-controls="topbar-margin-popover"
                onClick={() => setFloorPopoverOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-[6px] border border-[#101B3F]/25 bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] tabular-price"
              >
                <Lock className="h-3.5 w-3.5 text-[#2B4FD8]" aria-hidden="true" />
                <span>Floor: {marginFloorPct}%</span>
              </button>

              {floorPopoverOpen && (
                <div
                  id="topbar-margin-popover"
                  ref={floorPopoverRef}
                  role="dialog"
                  aria-label="Edit minimum margin floor"
                  className="absolute right-0 top-full mt-2 w-[300px] rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4 z-40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="topbar-floor-slider"
                      className="text-[14px] font-bold text-[#101B3F]"
                    >
                      Minimum margin floor
                    </label>
                    <span className="font-display text-[20px] font-extrabold text-[#2B4FD8] tabular-price">
                      {marginFloorPct}%
                    </span>
                  </div>
                  <input
                    id="topbar-floor-slider"
                    type="range"
                    min={5}
                    max={40}
                    step={1}
                    value={marginFloorPct}
                    onChange={(e) => onChangeMarginFloorInstant(Number(e.target.value))}
                    className="mt-2.5 w-full accent-[#2B4FD8]"
                  />
                  <p className="mt-2 text-[12.5px] text-[#3D4A6B]">
                    Updates every floor price (rounded up to the next ₹) across Overview, Products, and charts.
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      data-action="app-reset-floor-popover"
                      onClick={() => onChangeMarginFloorInstant(DEFAULT_MARGIN_FLOOR_PCT)}
                      className="text-[13px] font-semibold text-[#2B4FD8] hover:underline"
                    >
                      Reset to 18%
                    </button>
                    <button
                      type="button"
                      data-action="app-close-floor-popover"
                      onClick={() => setFloorPopoverOpen(false)}
                      className="rounded-[6px] bg-[#101B3F] px-3 py-1 text-[13px] font-semibold text-white"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Drawer (<900px) */}
          {sidebarOpenMobile && (
            <div
              id="app-mobile-drawer"
              ref={drawerRef}
              className="min-[900px]:hidden bg-[#101B3F] text-[#FFFFFF] border-t border-white/15"
            >
              {renderSidebarLinks(true)}
              <div className="border-t border-white/15 px-4 py-3 flex items-center justify-between">
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    setSidebarOpenMobile(false);
                    onNavigateLanding();
                  }}
                  className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#FFFFFF] hover:text-[#FFC93C]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to landing page</span>
                </a>
                <button
                  type="button"
                  data-action="app-mobile-upload-csv"
                  onClick={() => {
                    setSidebarOpenMobile(false);
                    onTriggerCsvPicker();
                  }}
                  className="rounded-[6px] bg-[#2B4FD8] px-3 py-1.5 text-[13px] font-semibold text-white"
                >
                  Upload CSV
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto space-y-6">
          {dataMode === 'upload' && uploadedFileName && (
            <div className="rounded-[6px] border border-[#2B4FD8]/30 bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#101B3F] flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-[#2B4FD8] shrink-0" aria-hidden="true" />
                <span>
                  Uploaded by owner: <strong>{uploadedFileName}</strong>
                  {uploadedRowCount !== null ? ` (${uploadedRowCount} products)` : ''}. Saved locally in your browser database.
                </span>
              </span>
              {canUndoUpload && (
                <button
                  type="button"
                  data-action="app-banner-undo-upload"
                  onClick={() => void onUndoLastUpload()}
                  className="text-[13px] font-semibold text-[#2B4FD8] hover:underline"
                >
                  Undo upload
                </button>
              )}
            </div>
          )}

          {/* ROUTE: OVERVIEW */}
          {appRoute === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
                    Store pricing overview
                  </h1>
                  <div className="mt-2">
                    <RuleBasedRecommendationHeader onOpenFormula={onOpenFormula} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    data-action="overview-toggle-judge-view"
                    aria-expanded={judgeViewOpen}
                    onClick={onToggleJudgeView}
                    className={`inline-flex items-center gap-2 rounded-[6px] px-3.5 py-2.5 text-[14px] font-semibold transition-colors ${
                      judgeViewOpen
                        ? 'bg-[#101B3F] text-white'
                        : 'border border-[#101B3F] bg-[#FFFFFF] text-[#101B3F] hover:bg-[#E6EDFA]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Judge view</span>
                  </button>
                  <button
                    type="button"
                    data-action="overview-review-all-products"
                    onClick={() => onNavigateApp('products')}
                    className="rounded-[6px] bg-[#2B4FD8] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#2240B5]"
                  >
                    Review all {portfolioSummary.totalSkus} products
                  </button>
                </div>
              </div>

              {judgeViewOpen && (
                <JudgeViewPanel
                  computedProducts={computedProducts}
                  portfolioSummary={portfolioSummary}
                  marginFloorPct={marginFloorPct}
                  measuredCalcSeconds={measuredCalcSeconds}
                  matchAccuracyResults={matchAccuracyResults}
                  onReMeasureSampleCsv={onLoadSampleCsv}
                  sources={sources}
                  dataMode={dataMode}
                  uploadedFileName={uploadedFileName}
                />
              )}

              {/* Overview KPI Strip */}
              <div
                data-tour="overview-kpis"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5">
                  <p className="text-[13px] text-[#3D4A6B]">
                    Catalogue analysed (
                    {dataMode === 'upload' && uploadedFileName
                      ? 'uploaded by owner'
                      : 'sample data (synthetic)'}
                    )
                  </p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#101B3F] tabular-price">
                    {portfolioSummary.totalSkus} products
                  </p>
                  <p className="mt-1 text-[13px] text-[#2D3A5F]">
                    {portfolioSummary.overpricedCount} overpriced,{' '}
                    {portfolioSummary.underpricedCount} underpriced,{' '}
                    {portfolioSummary.wellPricedCount} well priced
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5">
                  <p className="text-[13px] text-[#3D4A6B]">Guardrail compliance</p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#15803D] tabular-price">
                    {portfolioSummary.guardrailComplianceCount} of{' '}
                    {portfolioSummary.totalSkus} (
                    {portfolioSummary.guardrailCompliancePct}%)
                  </p>
                  <p className="mt-1 text-[13px] text-[#2D3A5F] tabular-price">
                    Minimum floor set at {marginFloorPct}%
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5">
                  <p className="text-[13px] text-[#3D4A6B]">
                    Projected gross margin (simulated)
                  </p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#101B3F] tabular-price">
                    {portfolioSummary.projectedAvgMarginPct.toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[13px] text-[#2D3A5F] tabular-price">
                    Current {portfolioSummary.currentAvgMarginPct.toFixed(1)}% (
                    {portfolioSummary.marginDeltaPts >= 0 ? '+' : ''}
                    {portfolioSummary.marginDeltaPts.toFixed(1)} pts)
                  </p>
                </div>

                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5">
                  <p className="text-[13px] text-[#3D4A6B]">
                    Decisions accepted (simulated)
                  </p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#101B3F] tabular-price">
                    {portfolioSummary.acceptedCount} of {portfolioSummary.totalSkus}
                  </p>
                  <p className="mt-1 text-[13px] text-[#2D3A5F] tabular-price">
                    {portfolioSummary.lowConfidenceCount} flagged low confidence
                  </p>
                </div>
              </div>

              {/* Priority Rule-Based Action List */}
              <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
                        Priority price adjustments
                      </h2>
                      <span className="rounded-[6px] bg-[#6D4AFF] px-2.5 py-0.5 text-[12px] font-bold text-white">
                        Rule-based
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] text-[#3D4A6B]">
                      Products sitting outside market median with clear sales momentum (
                      {dataMode === 'upload' && uploadedFileName
                        ? `uploaded by owner: ${uploadedFileName}`
                        : 'sample data (synthetic)'}
                      ).
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      data-action="overview-accept-all"
                      onClick={() => void onAcceptAll()}
                      className="rounded-[6px] bg-[#2B4FD8] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
                    >
                      Accept all
                    </button>
                    <button
                      type="button"
                      data-action="overview-reset-decisions"
                      onClick={() => void onResetDecisions()}
                      className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F]"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="mt-4 divide-y divide-[#D5DEF0]">
                  {priorityProducts.slice(0, 5).map((p) => {
                    const dec = decisions[p.raw.id] ?? 'pending';
                    return (
                      <div
                        key={p.raw.id}
                        className="py-4 first:pt-2 last:pb-1 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center"
                      >
                        <div className="lg:col-span-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-[16px] font-bold text-[#101B3F]">
                              {p.raw.name}
                            </span>
                            <span
                              className={`rounded-[6px] px-2 py-0.5 text-[12px] font-bold ${
                                p.status === 'overpriced'
                                  ? 'bg-[#C62833] text-white'
                                  : 'bg-[#15803D] text-white'
                              }`}
                            >
                              {p.status === 'overpriced' ? 'Overpriced' : 'Underpriced'}
                            </span>
                          </div>
                          <p className="mt-1 text-[13.5px] text-[#2D3A5F]">
                            {p.reason}
                          </p>
                        </div>

                        <div className="lg:col-span-4 flex flex-wrap gap-5 text-[14px] tabular-price">
                          <div>
                            <p className="text-[12px] text-[#3D4A6B]">Current</p>
                            <p className="font-bold text-[#101B3F]">
                              {formatINR(p.raw.currentPrice)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[12px] text-[#3D4A6B]">Suggested</p>
                            <p className="font-extrabold text-[#2B4FD8]">
                              {formatINR(p.recommendedPrice)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[12px] text-[#3D4A6B]">Floor</p>
                            <p className="font-semibold text-[#101B3F]">
                              {formatINR(p.floorPrice)}
                            </p>
                          </div>
                        </div>

                        <div className="lg:col-span-3 flex flex-wrap items-center lg:justify-end gap-2">
                          <button
                            type="button"
                            data-action={`overview-toggle-accept-${p.raw.id}`}
                            onClick={() =>
                              onDecideProduct(
                                p.raw.id,
                                dec === 'accepted' ? 'pending' : 'accepted'
                              )
                            }
                            className={`rounded-[6px] px-2.5 py-1.5 text-[13px] font-semibold ${
                              dec === 'accepted'
                                ? 'bg-[#15803D] text-white'
                                : 'border border-[#D5DEF0] bg-[#FFFFFF] text-[#101B3F] hover:border-[#15803D]'
                            }`}
                          >
                            {dec === 'accepted' ? 'Accepted' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            data-action={`overview-toggle-reject-${p.raw.id}`}
                            onClick={() =>
                              onDecideProduct(
                                p.raw.id,
                                dec === 'rejected' ? 'pending' : 'rejected'
                              )
                            }
                            className={`rounded-[6px] px-2.5 py-1.5 text-[13px] font-semibold ${
                              dec === 'rejected'
                                ? 'bg-[#101B3F] text-white'
                                : 'border border-[#D5DEF0] bg-[#FFFFFF] text-[#101B3F] hover:border-[#101B3F]'
                            }`}
                          >
                            {dec === 'rejected' ? 'Kept mine' : 'Keep'}
                          </button>
                          {dec !== 'pending' && (
                            <button
                              type="button"
                              data-action={`overview-undo-${p.raw.id}`}
                              onClick={() => onDecideProduct(p.raw.id, 'pending')}
                              className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2 py-1.5 text-[12px] font-semibold text-[#3D4A6B] hover:border-[#2B4FD8]"
                            >
                              Undo
                            </button>
                          )}
                          <button
                            type="button"
                            data-action={`overview-inspect-${p.raw.id}`}
                            onClick={() => {
                              setOpenDrawerId(p.raw.id);
                              onNavigateApp('products');
                            }}
                            className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1.5 text-[13px] font-semibold text-[#2B4FD8] hover:border-[#2B4FD8]"
                          >
                            Inspect
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-6" data-tour="price-position">
                  <WhereProductsSitScatter
                    products={computedProducts}
                    selectedId={openDrawerId}
                    onSelectProduct={(id) => {
                      setOpenDrawerId(id);
                      onNavigateApp('products');
                    }}
                  />
                </div>
                <div className="lg:col-span-6">
                  <MarginBeforeAfterChart
                    products={computedProducts}
                    decisions={decisions}
                    marginFloorPct={marginFloorPct}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ROUTE: PRODUCTS */}
          {appRoute === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
                    Products catalogue
                  </h1>
                  <div className="mt-2">
                    <RuleBasedRecommendationHeader onOpenFormula={onOpenFormula} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-semibold text-[#15803D] tabular-price">
                    Guardrail: {portfolioSummary.guardrailComplianceCount} of{' '}
                    {portfolioSummary.totalSkus} ({portfolioSummary.guardrailCompliancePct}%)
                  </span>
                  <button
                    type="button"
                    data-action="products-accept-all"
                    onClick={() => void onAcceptAll()}
                    className="rounded-[6px] bg-[#2B4FD8] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
                  >
                    Accept all
                  </button>
                  <button
                    type="button"
                    data-action="products-reset-decisions"
                    onClick={() => void onResetDecisions()}
                    className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
                  >
                    Reset decisions
                  </button>
                </div>
              </div>

              {/* Search & Status Filters */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D4A6B]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products..."
                    aria-label="Search products by name"
                    className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] py-2 pl-9 pr-3 text-[14px] text-[#101B3F]"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filter products by status"
                  className="flex flex-wrap items-center gap-2"
                >
                  {(
                    [
                      { id: 'all', label: `All (${portfolioSummary.totalSkus})` },
                      {
                        id: 'overpriced',
                        label: `Overpriced (${portfolioSummary.overpricedCount})`,
                      },
                      {
                        id: 'underpriced',
                        label: `Underpriced (${portfolioSummary.underpricedCount})`,
                      },
                      {
                        id: 'well_priced',
                        label: `Well priced (${portfolioSummary.wellPricedCount})`,
                      },
                      {
                        id: 'low_confidence',
                        label: `Low confidence (${portfolioSummary.lowConfidenceCount})`,
                      },
                    ] as { id: DemoFilter; label: string }[]
                  ).map((tab) => {
                    const isActive = productFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        data-action={`products-filter-${tab.id}`}
                        onClick={() => setProductFilter(tab.id)}
                        aria-pressed={isActive}
                        className={`rounded-[6px] px-3 py-1.5 text-[13px] font-semibold ${
                          isActive
                            ? 'bg-[#101B3F] text-[#FFFFFF]'
                            : 'border border-[#D5DEF0] bg-[#FFFFFF] text-[#101B3F] hover:border-[#2B4FD8]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ProductsTableWithDrawer
                products={filteredProducts}
                decisions={decisions}
                onDecideProduct={onDecideProduct}
                openDrawerId={openDrawerId}
                setOpenDrawerId={setOpenDrawerId}
                whatIfPrices={whatIfPrices}
                setWhatIfPrices={setWhatIfPrices}
                onOpenFormula={onOpenFormula}
                dataMode={dataMode}
                uploadedFileName={uploadedFileName}
              />
            </div>
          )}

          {/* ROUTE: MARKET INTELLIGENCE */}
          {appRoute === 'market' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
                    Market intelligence and match quality
                  </h1>
                  <p className="mt-1 text-[15px] text-[#2D3A5F]">
                    Sample data (synthetic). Unit-price matching and transparent exclusion rules keep bad competitor listings out of your medians.
                  </p>
                </div>
                <button
                  type="button"
                  data-action="market-open-formula"
                  onClick={onOpenFormula}
                  className="inline-flex items-center gap-2 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#2B4FD8] hover:border-[#2B4FD8]"
                >
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  <span>How this is calculated</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                  <p className="text-[13px] text-[#3D4A6B]">Verified listings (60+)</p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#15803D] tabular-price">
                    {portfolioSummary.totalVerifiedListings}
                  </p>
                  <p className="text-[13px] text-[#2D3A5F]">Included in medians</p>
                </div>
                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                  <p className="text-[13px] text-[#3D4A6B]">Excluded listings (&lt;60)</p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#C62833] tabular-price">
                    {portfolioSummary.totalExcludedListings}
                  </p>
                  <p className="text-[13px] text-[#2D3A5F]">Blocked from medians</p>
                </div>
                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                  <p className="text-[13px] text-[#3D4A6B]">Old data flags (&gt;30 days)</p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#101B3F] tabular-price">
                    {portfolioSummary.totalOldListings}
                  </p>
                  <p className="text-[13px] text-[#2D3A5F]">Hold price recommended</p>
                </div>
                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                  <p className="text-[13px] text-[#3D4A6B]">Sample pair accuracy</p>
                  <p className="mt-1 font-display text-[28px] font-extrabold text-[#101B3F] tabular-price">
                    {matchAccuracyResults.correctCount} of {matchAccuracyResults.total} (
                    {matchAccuracyResults.accuracyPct}%)
                  </p>
                  <p className="text-[13px] text-[#2D3A5F]">Measured on sample pairs</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-5">
                  <MatchScoreHistogram allCompetitors={allDemoCompetitors} />
                </div>
                <div className="lg:col-span-7">
                  <MatchAccuracyCard matchAccuracyResults={matchAccuracyResults} />
                </div>
              </div>

              {/* All Listings Ledger */}
              <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
                      All competitor listings
                    </h2>
                    <p className="mt-1 text-[13px] text-[#3D4A6B]">
                      Sample data (synthetic). Filter by match band or inspect exclusion reasons.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: `All (${allDemoCompetitors.length})` },
                        { id: 'same', label: 'Same product (80–100)' },
                        { id: 'comparable', label: 'Comparable (60–79)' },
                        { id: 'excluded', label: 'Excluded (<60)' },
                        { id: 'old', label: 'Old data (>30d)' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-action={`market-filter-${f.id}`}
                        onClick={() => setMarketFilter(f.id)}
                        aria-pressed={marketFilter === f.id}
                        className={`rounded-[6px] px-3 py-1.5 text-[13px] font-semibold ${
                          marketFilter === f.id
                            ? 'bg-[#101B3F] text-white'
                            : 'border border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
                  <table className="w-full min-w-[760px] text-left text-[13px]">
                    <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Store product</th>
                        <th className="px-3.5 py-2.5 font-semibold">Competitor listing</th>
                        <th className="px-3.5 py-2.5 font-semibold">Seller and date</th>
                        <th className="px-3.5 py-2.5 font-semibold">Price and unit</th>
                        <th className="px-3.5 py-2.5 font-semibold">Match score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D5DEF0]">
                      {filteredMarketListings.map((comp) => (
                        <tr key={`${comp.productId}-${comp.seller}-${comp.listingName}`}>
                          <td className="px-3.5 py-3 font-semibold text-[#101B3F]">
                            <button
                              type="button"
                              data-action={`market-open-product-${comp.productId}`}
                              onClick={() => {
                                setOpenDrawerId(comp.productId);
                                onNavigateApp('products');
                              }}
                              className="text-left hover:text-[#2B4FD8] hover:underline"
                            >
                              {comp.productName}
                            </button>
                          </td>
                          <td className="px-3.5 py-3 text-[#2D3A5F]">
                            {comp.listingName}
                            {comp.exclusionReason && (
                              <span className="mt-1 block text-[12px] text-[#C62833] font-medium">
                                {comp.exclusionReason}
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-3 text-[#2D3A5F] tabular-price">
                            <span className="block font-semibold text-[#101B3F]">
                              {comp.seller}
                            </span>
                            <span>
                              {formatDateShort(comp.date)} ({comp.source})
                            </span>
                            {comp.isOldData && (
                              <span className="ml-2 inline-block rounded-[6px] bg-[#FFC93C] px-1.5 py-0.5 text-[11px] font-bold text-[#101B3F]">
                                Old data
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-3 tabular-price">
                            <span className="font-bold text-[#101B3F]">
                              {formatINR(comp.price)}
                            </span>
                            <span className="block text-[#3D4A6B]">
                              {comp.packAmount} {comp.packUnit} (₹
                              {comp.normalizedUnitPrice.toFixed(1)}{' '}
                              {comp.unitDisplayLabel})
                            </span>
                          </td>
                          <td className="px-3.5 py-3 min-w-[160px]">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`font-semibold ${
                                  comp.matchScore >= 80
                                    ? 'text-[#15803D]'
                                    : comp.matchScore >= 60
                                      ? 'text-[#101B3F]'
                                      : 'text-[#C62833]'
                                }`}
                              >
                                {comp.matchLabel}
                              </span>
                              <span className="font-bold text-[#101B3F] tabular-price">
                                {comp.matchScore}
                              </span>
                            </div>
                            <div className="mt-1 h-2 w-full rounded-[6px] bg-[#E6EDFA] overflow-hidden">
                              <div
                                style={{ width: `${comp.matchScore}%` }}
                                className={`h-full ${
                                  comp.matchScore >= 80
                                    ? 'bg-[#15803D]'
                                    : comp.matchScore >= 60
                                      ? 'bg-[#FFC93C]'
                                      : 'bg-[#C62833]'
                                }`}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* ROUTE: PRICE TRENDS */}
          {appRoute === 'trends' && (
            <PriceTrendsView
              products={computedProducts}
              onCompareWithSuggested={(productId) => {
                setOpenDrawerId(productId);
                onNavigateApp('products');
              }}
              onOpenFormula={onOpenFormula}
              onLoadSampleCsv={onLoadSampleCsv}
              dataMode={dataMode}
              uploadedFileName={uploadedFileName}
            />
          )}

          {/* ROUTE: SALES ANALYTICS + DEMAND PROJECTION */}
          {appRoute === 'sales' && (
            <SalesAnalyticsView
              products={computedProducts}
              activeTab={salesTab}
              onChangeTab={setSalesTab}
              onInspectProduct={(productId) => {
                setOpenDrawerId(productId);
                onNavigateApp('products');
              }}
              onOpenFormula={onOpenFormula}
              dataMode={dataMode}
              uploadedFileName={uploadedFileName}
            />
          )}

          {/* ROUTE: REPORTS */}
          {appRoute === 'reports' && (
            <ReportsView
              products={computedProducts}
              decisions={decisions}
              marginFloorPct={marginFloorPct}
              uploadedFileName={uploadedFileName}
              dataMode={dataMode}
            />
          )}

          {/* ROUTE: SETTINGS + DATA & STORAGE + DATA SOURCES + LIVE SELF-CHECKS */}
          {appRoute === 'settings' && (
            <SettingsView
              computedProducts={computedProducts}
              settings={engineSettings}
              onUpdateSettings={onUpdateSettings}
              decisions={decisions}
              onResetDecisions={() => void onResetDecisions()}
              onTriggerCsvPicker={onTriggerCsvPicker}
              onLoadSampleCsv={onLoadSampleCsv}
              uploadedFileName={uploadedFileName}
              uploadedAt={uploadedAt}
              dataMode={dataMode}
              lastSavedAt={lastSavedAt}
              storageStatus={storageStatus}
              storeCounts={storeCounts}
              sources={sources}
              auditLog={auditLog}
              canUndoUpload={canUndoUpload}
              onUndoLastUpload={() => void onUndoLastUpload()}
              onAddSource={onAddSource}
              onResetToSampleData={onResetToSampleData}
              onClearAllData={onClearAllData}
              onRestoreBackup={onRestoreBackup}
              onDownloadBackup={onDownloadBackup}
              dbSelfChecks={dbSelfChecks}
              onRerunDbSelfChecks={onRerunDbSelfChecks}
              auditState={auditState}
              onRunLinkAndButtonAudit={onRunLinkAndButtonAudit}
            />
          )}

          {/* PLACEHOLDER ROUTES: INSIGHTS, SIMULATOR */}
          {!activeSidebarMeta.implementedInPartA && (
            <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-8 sm:p-10 max-w-2xl">
              <span className="inline-block rounded-[6px] bg-[#FFC93C] px-3 py-1 text-[13px] font-bold text-[#101B3F]">
                {dataMode === 'upload' && uploadedFileName
                  ? 'Uploaded by owner'
                  : 'Sample data (synthetic)'}
              </span>
              <h1 className="mt-4 font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
                {activeSidebarMeta.label}
              </h1>
              <p className="mt-2 font-display text-[20px] font-bold text-[#2B4FD8]">
                Coming in the next step
              </p>
              <p className="mt-3 text-[16px] leading-[1.6] text-[#2D3A5F]">
                This section will connect directly to the shared Price Pulse rule engine using the same {portfolioSummary.totalSkus} products and your {marginFloorPct}% minimum margin floor.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  data-action="placeholder-go-overview"
                  onClick={() => onNavigateApp('overview')}
                  className="rounded-[6px] bg-[#2B4FD8] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#2240B5]"
                >
                  Go to Overview
                </button>
                <button
                  type="button"
                  data-action="placeholder-go-sales"
                  onClick={() => onNavigateApp('sales')}
                  className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-4 py-2.5 text-[14px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
                >
                  Open Sales &amp; Projection
                </button>
              </div>
            </div>
          )}
        </main>

        <AppFooter
          storageStatus={storageStatus}
          dataMode={dataMode}
          lastUploadFilename={uploadedFileName}
          lastSavedAt={lastSavedAt}
          onNavigateLegal={onNavigateLegal}
          onOpenDataSources={onOpenDataSources}
        />
      </div>

      {/* 8-Step Guided Demo Tour Overlay */}
      <GuidedDemoTour
        stepIndex={guidedTourStep}
        onChangeStep={setGuidedTourStep}
        onClose={() => setGuidedTourStep(null)}
        onNavigateApp={onNavigateApp}
        onSetProductFilter={setProductFilter}
        onSetOpenDrawerId={setOpenDrawerId}
        onLoadSampleCsv={onLoadSampleCsv}
        onTryBelowFloorWhatIf={(productId, attemptedPrice) => {
          setOpenDrawerId(productId);
          setWhatIfPrices((prev) => ({
            ...prev,
            [productId]: attemptedPrice,
          }));
        }}
        onAcceptProduct={(productId) => onDecideProduct(productId, 'accepted')}
        computedProducts={computedProducts}
        decisions={decisions}
      />

      {/* Rule-Based Business Assistant (Floating button + side panel) */}
      <BusinessAssistant
        isOpen={assistantOpen}
        onToggleOpen={setAssistantOpen}
        computedProducts={computedProducts}
        portfolioSummary={portfolioSummary}
        marginFloorPct={marginFloorPct}
        decisions={decisions}
        onAcceptProduct={(productId) => onDecideProduct(productId, 'accepted')}
        onOpenProduct={(productId) => {
          setOpenDrawerId(productId);
          onNavigateApp('products');
        }}
        onOpenTrends={() => onNavigateApp('trends')}
        dataMode={dataMode}
        uploadedFileName={uploadedFileName}
      />
    </div>
  );
}

const EMPTY_STORE_COUNTS: Record<StoreName, number> = ALL_STORE_NAMES.reduce(
  (acc, name) => {
    acc[name] = 0;
    return acc;
  },
  {} as Record<StoreName, number>
);

export default function App() {
  // Single Engine State (shared across Hero, Landing Demo, and all App views; hydrated & persisted via pricePulseRepo)
  const [engineSettings, setEngineSettings] = useState<EngineSettings>(
    DEFAULT_ENGINE_SETTINGS
  );
  const marginFloorPct = engineSettings.marginFloor;

  const [sourceProducts, setSourceProducts] = useState<ProductRaw[]>(CATALOGUE_PRODUCTS);
  const [decisions, setDecisions] = useState<Record<string, RowDecision>>({});
  const [whatIfPrices, setWhatIfPrices] = useState<Record<string, number>>({});
  const [openDrawerId, setOpenDrawerId] = useState<string | null>(HERO_PRODUCT_ID);
  const [productFilter, setProductFilter] = useState<DemoFilter>('all');
  const [marketFilter, setMarketFilter] = useState<
    'all' | 'same' | 'comparable' | 'excluded' | 'old'
  >('all');

  // Local-first IndexedDB state
  const [dataMode, setDataMode] = useState<DataMode>('sample');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedAt, setUploadedAt] = useState<string | null>(null);
  const [uploadedRowCount, setUploadedRowCount] = useState<number | null>(null);
  const [sources, setSources] = useState<SourceRecord[]>(SEED_SOURCES);
  const [auditLog, setAuditLog] = useState<AuditLogRecord[]>([]);
  const [storeCounts, setStoreCounts] = useState<Record<StoreName, number>>(
    EMPTY_STORE_COUNTS
  );
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(() =>
    pricePulseRepo.getStorageStatus()
  );
  const [previousDatasetSnapshot, setPreviousDatasetSnapshot] =
    useState<PreviousDatasetSnapshot | null>(null);
  const [dbSelfChecks, setDbSelfChecks] = useState<SelfCheckResult[]>([]);
  const [pendingCsvUpload, setPendingCsvUpload] = useState<{
    filename: string;
    preview: CsvParsePreview;
  } | null>(null);

  const hydratedRef = useRef(false);
  const floorDebounceRef = useRef<number | null>(null);
  const previousHashRef = useRef<string>('#/');

  // Feature states: Judge view, Guided tour, Sales projection tab, Business assistant, Measured timing
  const [judgeViewOpen, setJudgeViewOpen] = useState<boolean>(false);
  const [guidedTourStep, setGuidedTourStep] = useState<number | null>(null);
  const [salesTab, setSalesTab] = useState<'trend' | 'projection'>('projection');
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [auditState, setAuditState] = useState<LinkButtonAuditState>({
    status: 'idle',
    items: [],
    lastRunAt: null,
  });
  const [measuredCalcSeconds, setMeasuredCalcSeconds] = useState<number>(() => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const parsed = parseCatalogueCsv(GREENLEAF_SAMPLE_CSV);
    computeCatalogue(DEFAULT_ENGINE_SETTINGS, parsed.products);
    const t1 = typeof performance !== 'undefined' ? performance.now() : 0;
    return Math.max(0.0001, (t1 - t0) / 1000);
  });

  // Hash Route State (Landing, App Workspace, Legal Pages)
  const [routeState, setRouteState] = useState<ParsedRouteState>(() =>
    typeof window !== 'undefined'
      ? parseHashRoute(window.location.hash)
      : { area: 'landing', isApp: false, appRoute: 'overview', legalRoute: 'privacy' }
  );

  // Landing Page Navigation & Modals State
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>('how-it-works');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileButtonRef = useRef<HTMLButtonElement | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loginOpen, setLoginOpen] = useState(false);
  const [formulaModalOpen, setFormulaModalOpen] = useState(false);

  const [openFaqId, setOpenFaqId] = useState<string>('csv-columns');
  const [demoFilter, setDemoFilter] = useState<DemoFilter>('all');

  // Apply snapshot helper
  const applySnapshot = (
    snap: WorkspaceSnapshot,
    options?: { applyUiPrefs?: boolean }
  ) => {
    setEngineSettings(snap.settings);
    setSourceProducts(snap.products);
    setDecisions(snap.decisionsMap);
    setDataMode(snap.dataMode);
    setLastSavedAt(snap.lastSavedAt);
    setUploadedFileName(snap.lastUploadFilename);
    setUploadedAt(snap.lastUploadAt);
    setUploadedRowCount(snap.dataMode === 'upload' ? snap.products.length : null);
    setSources(snap.sources);
    setAuditLog(snap.auditLog);
    setStoreCounts(snap.storeCounts);
    setStorageStatus(snap.storageStatus);
    if (options?.applyUiPrefs) {
      setOpenDrawerId(snap.uiPrefs.lastSelectedProductId);
      const validDemoFilters: DemoFilter[] = [
        'all',
        'overpriced',
        'underpriced',
        'well_priced',
        'low_confidence',
      ];
      const validMarketFilters = [
        'all',
        'same',
        'comparable',
        'excluded',
        'old',
      ] as const;
      setProductFilter(
        validDemoFilters.includes(snap.uiPrefs.productFilter as DemoFilter)
          ? (snap.uiPrefs.productFilter as DemoFilter)
          : 'all'
      );
      setMarketFilter(
        validMarketFilters.includes(
          snap.uiPrefs.marketFilter as (typeof validMarketFilters)[number]
        )
          ? (snap.uiPrefs.marketFilter as (typeof validMarketFilters)[number])
          : 'all'
      );
      setDemoFilter(
        validDemoFilters.includes(snap.uiPrefs.demoFilter as DemoFilter)
          ? (snap.uiPrefs.demoFilter as DemoFilter)
          : 'all'
      );
    }
  };

  // Startup hydration from IndexedDB repository + DB self-checks + cross-tab sync listener
  useEffect(() => {
    let active = true;

    const boot = async () => {
      try {
        const snap = await pricePulseRepo.initAndLoadWorkspace();
        if (!active) return;
        applySnapshot(snap, { applyUiPrefs: true });
        hydratedRef.current = true;

        const checks = await pricePulseRepo.runDatabaseSelfChecks();
        if (!active) return;
        setDbSelfChecks(checks);
        const refreshed = await pricePulseRepo.loadWorkspaceSnapshot();
        if (!active) return;
        applySnapshot(refreshed);
      } catch {
        if (!active) return;
        hydratedRef.current = true;
        setStorageStatus(pricePulseRepo.getStorageStatus());
      }
    };

    void boot();

    const unsubscribeSync = pricePulseRepo.subscribeCrossTabSync(() => {
      void pricePulseRepo.loadWorkspaceSnapshot().then((snap) => {
        if (active) {
          applySnapshot(snap);
        }
      });
    });

    return () => {
      active = false;
      unsubscribeSync();
      if (floorDebounceRef.current !== null) {
        window.clearTimeout(floorDebounceRef.current);
      }
    };
  }, []);

  // Persist local UI preferences when changed post-hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    void pricePulseRepo.saveUiPrefs({
      lastSelectedProductId: openDrawerId,
      productFilter,
      marketFilter,
      demoFilter,
      sidebarOpenMobile: false,
    });
  }, [openDrawerId, productFilter, marketFilter, demoFilter]);

  // Engine-derived calculations (single source of truth)
  const computedProducts = useMemo(
    () => computeCatalogue(engineSettings, sourceProducts),
    [engineSettings, sourceProducts]
  );

  const portfolioSummary = useMemo(
    () => computePortfolioSummary(computedProducts, decisions),
    [computedProducts, decisions]
  );

  const allDemoCompetitors = useMemo(
    () => computedProducts.flatMap((p) => p.scoredCompetitors),
    [computedProducts]
  );

  const matchAccuracyResults = useMemo(() => evaluateMatchAccuracy(), []);

  const heroProduct = useMemo(
    () =>
      computedProducts.find((p) => p.raw.id === HERO_PRODUCT_ID) ??
      computedProducts[0],
    [computedProducts]
  );

  // Hero interactive shelf tag state (initialised from engine values)
  const [tagPrice, setTagPrice] = useState<number>(() => {
    const initialHero = computeCatalogue(DEFAULT_ENGINE_SETTINGS)[0];
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return initialHero.recommendedPrice;
    }
    return initialHero.raw.currentPrice;
  });
  const [floorLockedNotice, setFloorLockedNotice] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const isDraggingRef = useRef(false);
  const animCancelledRef = useRef(false);
  const barRef = useRef<HTMLDivElement | null>(null);

  // Clamp hero shelf price if user raises the shared margin floor above current tagPrice
  useEffect(() => {
    if (tagPrice < heroProduct.floorPrice) {
      setTagPrice(heroProduct.floorPrice);
    }
  }, [heroProduct.floorPrice, tagPrice]);

  // Listen to browser hash changes
  useEffect(() => {
    const syncHash = () => {
      const parsed = parseHashRoute(window.location.hash);
      setRouteState(parsed);
      if (parsed.isApp || parsed.area === 'legal') {
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const navigateToAppRoute = (route: AppRoute) => {
    previousHashRef.current = `#/app/${route}`;
    window.location.hash = `#/app/${route}`;
    setRouteState({
      area: 'app',
      isApp: true,
      appRoute: route,
      legalRoute: 'privacy',
    });
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const navigateToLanding = () => {
    previousHashRef.current = '#/';
    window.location.hash = '#/';
    setRouteState({
      area: 'landing',
      isApp: false,
      appRoute: 'overview',
      legalRoute: 'privacy',
    });
    window.scrollTo({ top: 0 });
  };

  const navigateToLegalRoute = (legalRoute: LegalRoute) => {
    if (typeof window !== 'undefined') {
      const current = window.location.hash || '#/';
      if (!current.startsWith('#/legal/')) {
        previousHashRef.current = current;
      }
    }
    window.location.hash = `#/legal/${legalRoute}`;
    setRouteState({
      area: 'legal',
      isApp: false,
      appRoute: 'overview',
      legalRoute,
    });
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const navigateBackFromLegal = () => {
    const target = previousHashRef.current || '#/';
    const parsed = parseHashRoute(target);
    window.location.hash = target;
    setRouteState(parsed);
    window.scrollTo({ top: 0 });
  };

  const openDataSourcesRegister = () => {
    navigateToAppRoute('settings');
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const el = document.getElementById('data-sources-register');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    });
  };

  // Repository write-through actions
  const handleUpdateSettings = async (
    next: EngineSettings,
    detail: string
  ) => {
    setEngineSettings(next);
    const snap = await pricePulseRepo.saveSettings(next, detail);
    applySnapshot(snap);
  };

  const handleChangeMarginFloorInstant = (pct: number) => {
    const clamped = Math.max(5, Math.min(40, Math.round(pct)));
    const nextSettings: EngineSettings = {
      ...engineSettings,
      marginFloor: clamped,
    };
    setEngineSettings(nextSettings);

    if (floorDebounceRef.current !== null) {
      window.clearTimeout(floorDebounceRef.current);
    }
    floorDebounceRef.current = window.setTimeout(() => {
      void pricePulseRepo
        .saveSettings(
          nextSettings,
          `Adjusted minimum margin floor to ${clamped}%.`
        )
        .then((snap) => applySnapshot(snap));
    }, 180);
  };

  const handleDecideProduct = (
    productId: string,
    action: 'accepted' | 'rejected' | 'pending'
  ) => {
    const computed = computedProducts.find((p) => p.raw.id === productId);
    if (!computed) return;

    setDecisions((prev) => ({ ...prev, [productId]: action }));

    const repoAction = action === 'pending' ? 'undone' : action;
    const appliedPrice =
      action === 'accepted'
        ? computed.recommendedPrice
        : computed.raw.currentPrice;

    void pricePulseRepo
      .recordDecisionWithSnapshot({
        productId: computed.raw.id,
        productName: computed.raw.name,
        action: repoAction,
        oldPrice: computed.raw.currentPrice,
        suggestedPrice: computed.recommendedPrice,
        appliedPrice,
        confidence: computed.isLowConfidence ? 'Low' : 'High',
        reason: computed.reason,
        calculation: buildCalculationString(computed, marginFloorPct),
        marketMedian: computed.marketMedian,
        hasExistingHistory: computed.raw.priceHistory.length >= 2,
      })
      .then((snap) => applySnapshot(snap));
  };

  const handleAcceptAll = async () => {
    const items = computedProducts.map((p) => ({
      productId: p.raw.id,
      productName: p.raw.name,
      oldPrice: p.raw.currentPrice,
      suggestedPrice: p.recommendedPrice,
      appliedPrice: p.recommendedPrice,
      confidence: (p.isLowConfidence ? 'Low' : 'High') as 'High' | 'Low',
      reason: p.reason,
      calculation: buildCalculationString(p, marginFloorPct),
      marketMedian: p.marketMedian,
      hasExistingHistory: p.raw.priceHistory.length >= 2,
    }));
    const optimistic: Record<string, RowDecision> = {};
    for (const p of computedProducts) optimistic[p.raw.id] = 'accepted';
    setDecisions(optimistic);

    const snap = await pricePulseRepo.acceptAllDecisions(items);
    applySnapshot(snap);
  };

  const handleResetDecisions = async () => {
    setDecisions({});
    const snap = await pricePulseRepo.resetAllDecisions();
    applySnapshot(snap);
  };

  const handleConfirmCsvUpload = async () => {
    if (!pendingCsvUpload) return;
    const { filename, preview } = pendingCsvUpload;
    const t0 = performance.now();
    computeCatalogue(engineSettings, preview.products);
    const t1 = performance.now();

    const { snapshot, previousDataset } =
      await pricePulseRepo.applyUploadedCatalogue({
        filename,
        totalRows: preview.totalRows,
        acceptedCount: preview.acceptedCount,
        skippedCount: preview.skippedRows.length,
        warnings: preview.warnings,
        products: preview.products,
      });

    setPreviousDatasetSnapshot(previousDataset);
    setMeasuredCalcSeconds(Math.max(0.0001, (t1 - t0) / 1000));
    setPendingCsvUpload(null);
    applySnapshot(snapshot);
    setOpenDrawerId(preview.products[0]?.id ?? null);
  };

  const handleUndoLastUpload = async () => {
    if (!previousDatasetSnapshot) return;
    const snap = await pricePulseRepo.undoLastUpload(previousDatasetSnapshot);
    setPreviousDatasetSnapshot(null);
    applySnapshot(snap);
    setOpenDrawerId(snap.products[0]?.id ?? null);
  };

  const handleAddSource = async (
    input: Omit<SourceRecord, 'id' | 'lastUpdated'>
  ) => {
    const snap = await pricePulseRepo.addSourceRecord(input);
    applySnapshot(snap);
  };

  const handleResetToSampleData = async () => {
    const snap = await pricePulseRepo.resetToSampleData();
    setPreviousDatasetSnapshot(null);
    applySnapshot(snap);
    setOpenDrawerId(HERO_PRODUCT_ID);
  };

  const handleClearAllData = async () => {
    const snap = await pricePulseRepo.clearAllAndReseed();
    setPreviousDatasetSnapshot(null);
    applySnapshot(snap);
    setOpenDrawerId(HERO_PRODUCT_ID);
  };

  const handleDownloadBackup = async () => {
    const backup = await pricePulseRepo.exportBackup(true);
    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `price-pulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    const refreshed = await pricePulseRepo.loadWorkspaceSnapshot();
    applySnapshot(refreshed);
  };

  const handleRestoreBackup = async (backup: PricePulseBackup) => {
    const snap = await pricePulseRepo.restoreBackup(backup, true);
    setPreviousDatasetSnapshot(null);
    applySnapshot(snap);
    setOpenDrawerId(snap.products[0]?.id ?? HERO_PRODUCT_ID);
  };

  const handleRerunDbSelfChecks = async () => {
    const checks = await pricePulseRepo.runDatabaseSelfChecks();
    setDbSelfChecks(checks);
    const refreshed = await pricePulseRepo.loadWorkspaceSnapshot();
    applySnapshot(refreshed);
  };

  const runLinkAndButtonAudit = async () => {
    setAuditState((prev) => ({ ...prev, status: 'running' }));
    const items: AuditCheckItem[] = [];
    const runtimeErrors: string[] = [];

    const onWindowError = (ev: ErrorEvent) => {
      runtimeErrors.push(ev.message || 'Window runtime error');
    };
    const onUnhandledRejection = (ev: PromiseRejectionEvent) => {
      runtimeErrors.push(String(ev.reason || 'Unhandled promise rejection'));
    };
    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    const waitRender = () =>
      new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => {
          window.setTimeout(resolve, 65);
        });
      });

    const inspectDomLinksAndButtons = (
      scopeLabel: string
    ): {
      brokenLinks: string[];
      missingActionButtons: number;
      emptyCharts: string[];
      anchorCount: number;
      buttonCount: number;
      chartCount: number;
    } => {
      const anchors = Array.from(document.querySelectorAll('a'));
      const brokenLinks: string[] = [];
      for (const a of anchors) {
        const href = (a.getAttribute('href') || '').trim();
        if (!href || href === '#') {
          brokenLinks.push(`"${a.textContent?.trim() || 'link'}" (href="${href}")`);
          continue;
        }
        if (href.startsWith('#') && !href.startsWith('#/')) {
          const id = href.slice(1);
          if (id && !document.getElementById(id)) {
            brokenLinks.push(`#${id} target missing`);
          }
        }
      }

      const buttons = Array.from(document.querySelectorAll('button'));
      let missingActionButtons = 0;
      for (const btn of buttons) {
        const actionAttr = (btn.getAttribute('data-action') || '').trim();
        if (!actionAttr) {
          missingActionButtons += 1;
        }
      }

      const charts = Array.from(document.querySelectorAll('svg[data-chart]'));
      const emptyCharts: string[] = [];
      for (const svg of charts) {
        const chartId = svg.getAttribute('data-chart') || scopeLabel;
        const rect = svg.getBoundingClientRect();
        const geometryNodes = svg.querySelectorAll(
          'path, circle, rect, line, polygon, polyline'
        ).length;
        if (rect.width <= 0 || rect.height <= 0 || geometryNodes === 0) {
          emptyCharts.push(chartId);
        }
      }

      return {
        brokenLinks,
        missingActionButtons,
        emptyCharts,
        anchorCount: anchors.length,
        buttonCount: buttons.length,
        chartCount: charts.length,
      };
    };

    try {
      // 1. Audit Landing Page (#/) + all landing section anchors + LandingFooter
      window.location.hash = '#/';
      setRouteState({
        area: 'landing',
        isApp: false,
        appRoute: 'overview',
        legalRoute: 'privacy',
      });
      await waitRender();

      const landingH1 = document.querySelector('h1')?.textContent?.trim() ?? '';
      const missingSections = LANDING_SECTION_IDS.filter(
        (id) => !document.getElementById(id)
      );
      const landingFooterPresent = Boolean(
        document.querySelector('footer[role="contentinfo"]')
      );
      const landingDom = inspectDomLinksAndButtons('landing');

      items.push({
        id: 'audit-landing',
        name: 'Landing page (#/), section anchors & footer',
        detail: `${landingDom.anchorCount} links, ${landingDom.buttonCount} buttons, ${landingDom.chartCount} SVG charts, ${LANDING_SECTION_IDS.length - missingSections.length}/${LANDING_SECTION_IDS.length} sections${
          landingFooterPresent ? '' : ' (missing footer)'
        }${landingH1 ? '' : ' (missing h1)'}${
          landingDom.brokenLinks.length
            ? `; broken: ${landingDom.brokenLinks.join(', ')}`
            : ''
        }${
          landingDom.missingActionButtons
            ? `; ${landingDom.missingActionButtons} button(s) missing data-action`
            : ''
        }`,
        passed:
          landingH1.length > 0 &&
          landingFooterPresent &&
          missingSections.length === 0 &&
          landingDom.brokenLinks.length === 0 &&
          landingDom.missingActionButtons === 0 &&
          landingDom.emptyCharts.length === 0,
      });

      // 2. Audit all 9 App Routes + AppFooter
      for (const route of ALL_APP_ROUTES) {
        if (route === 'sales') {
          setSalesTab('projection');
        }
        window.location.hash = `#/app/${route}`;
        setRouteState({
          area: 'app',
          isApp: true,
          appRoute: route,
          legalRoute: 'privacy',
        });
        await waitRender();

        const routeH1 =
          document.querySelector('main h1')?.textContent?.trim() ?? '';
        const routeFooterPresent = Boolean(
          document.querySelector('footer[role="contentinfo"]')
        );
        const routeDom = inspectDomLinksAndButtons(`app-${route}`);

        let expectedChartsPresent = true;
        if (route === 'trends') {
          expectedChartsPresent =
            !!document.querySelector('svg[data-chart="trends-main"]') &&
            !!document.querySelector('svg[data-chart="trends-compare"]');
        } else if (route === 'overview') {
          expectedChartsPresent =
            !!document.querySelector('svg[data-chart="where-products-sit"]') &&
            !!document.querySelector('svg[data-chart="margin-before-after"]');
        } else if (route === 'market') {
          expectedChartsPresent = !!document.querySelector(
            'svg[data-chart="match-score-histogram"]'
          );
        } else if (route === 'sales') {
          expectedChartsPresent = !!document.querySelector(
            'svg[data-chart="sales-projection"]'
          );
        }

        items.push({
          id: `audit-route-${route}`,
          name: `App route #/app/${route}`,
          detail: `H1 "${routeH1 || 'missing'}" · ${routeDom.anchorCount} links · ${routeDom.buttonCount} buttons (${routeDom.missingActionButtons} missing handler) · ${routeDom.chartCount} SVG chart(s)${
            routeFooterPresent ? '' : ' · missing footer'
          }${
            routeDom.brokenLinks.length
              ? ` · broken links: ${routeDom.brokenLinks.join(', ')}`
              : ''
          }${
            routeDom.emptyCharts.length
              ? ` · empty charts: ${routeDom.emptyCharts.join(', ')}`
              : ''
          }${expectedChartsPresent ? '' : ' · expected chart missing'}`,
          passed:
            routeH1.length > 0 &&
            routeFooterPresent &&
            routeDom.brokenLinks.length === 0 &&
            routeDom.missingActionButtons === 0 &&
            routeDom.emptyCharts.length === 0 &&
            expectedChartsPresent,
        });
      }

      // 3. Audit both Legal Pages (#/legal/privacy and #/legal/data-terms)
      for (const legalRoute of ALL_LEGAL_ROUTES) {
        window.location.hash = `#/legal/${legalRoute}`;
        setRouteState({
          area: 'legal',
          isApp: false,
          appRoute: 'overview',
          legalRoute,
        });
        await waitRender();

        const legalH1 =
          document.querySelector('main h1')?.textContent?.trim() ?? '';
        const legalBackBtn = document.querySelector('button[data-action="legal-back"]');
        const legalArticleWords = (
          document.querySelector('main article')?.textContent ?? ''
        )
          .trim()
          .split(/\s+/)
          .filter(Boolean).length;
        const legalDom = inspectDomLinksAndButtons(`legal-${legalRoute}`);

        items.push({
          id: `audit-legal-${legalRoute}`,
          name: `Legal route #/legal/${legalRoute}`,
          detail: `H1 "${legalH1 || 'missing'}" · ${legalArticleWords} words (<350) · ${legalDom.anchorCount} links · ${legalDom.buttonCount} buttons`,
          passed:
            legalH1.length > 0 &&
            Boolean(legalBackBtn) &&
            legalArticleWords > 20 &&
            legalArticleWords < 350 &&
            legalDom.brokenLinks.length === 0 &&
            legalDom.missingActionButtons === 0,
        });
      }

      // 4. Audit all 5 downloadable CSV reports
      for (const meta of REPORT_DEFINITIONS) {
        const csvText = generateReportCsv(meta.id, {
          products: computedProducts,
          decisions,
          marginFloorPct,
          uploadedFileName,
          dataMode,
        });
        const lines = csvText
          .trim()
          .split(/\r?\n/)
          .filter((l) => l.trim().length > 0);
        const passed = lines.length >= 4 && csvText.includes(',');
        items.push({
          id: `audit-report-${meta.id}`,
          name: `Report CSV: ${meta.title}`,
          detail: `${lines.length} CSV lines generated (${meta.filename})`,
          passed,
        });
      }

      // 5. Database self-checks summary
      const latestDbChecks = await pricePulseRepo.runDatabaseSelfChecks();
      setDbSelfChecks(latestDbChecks);
      const dbPassedCount = latestDbChecks.filter((c) => c.passed).length;
      items.push({
        id: 'audit-db-self-checks',
        name: 'IndexedDB repository self-checks',
        detail: `${dbPassedCount} of ${latestDbChecks.length} database verification checks passed.`,
        passed:
          latestDbChecks.length === 8 &&
          dbPassedCount === latestDbChecks.length,
      });

      // 6. Verify 0 runtime errors during traversal
      items.push({
        id: 'audit-runtime-errors',
        name: 'Zero runtime or unhandled promise errors',
        detail:
          runtimeErrors.length === 0
            ? '0 runtime errors recorded across landing + 9 app routes + 2 legal routes.'
            : `${runtimeErrors.length} error(s): ${runtimeErrors[0]}`,
        passed: runtimeErrors.length === 0,
      });
    } finally {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      window.location.hash = '#/app/settings';
      setRouteState({
        area: 'app',
        isApp: true,
        appRoute: 'settings',
        legalRoute: 'privacy',
      });
      window.scrollTo({ top: 0 });
    }

    setAuditState({
      status: 'completed',
      items,
      lastRunAt: new Date().toLocaleTimeString(),
    });
  };

  // Single orchestrated entrance animation on hero shelf tag
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reducedMotion) {
      setTagPrice(heroProduct.recommendedPrice);
      return;
    }

    let frameId = 0;
    const startValue = heroProduct.raw.currentPrice;
    const endValue = heroProduct.recommendedPrice;
    const durationMs = 950;

    const timeoutId = window.setTimeout(() => {
      if (animCancelledRef.current) return;
      const startTime = performance.now();

      const step = (now: number) => {
        if (animCancelledRef.current) return;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextPrice = Math.round(startValue + (endValue - startValue) * eased);
        setTagPrice(nextPrice);
        if (t < 1) {
          frameId = window.requestAnimationFrame(step);
        }
      };

      frameId = window.requestAnimationFrame(step);
    }, 320);

    return () => {
      window.clearTimeout(timeoutId);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
    // Only run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (routeState.area !== 'landing') return;
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);

      const offset = 130;
      const scrollPos = window.scrollY + offset;
      let current: SectionId = 'how-it-works';

      for (const item of NAV_LINKS) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= scrollPos) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [routeState.area]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileButtonRef.current?.focus();
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(target) &&
        mobileButtonRef.current &&
        !mobileButtonRef.current.contains(target)
      ) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!loginOpen && !formulaModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLoginOpen(false);
        setFormulaModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [loginOpen, formulaModalOpen]);

  const scrollToSection = (id: SectionId) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const triggerCsvPicker = () => {
    fileInputRef.current?.click();
  };

  const loadSampleCsvWithTiming = () => {
    const t0 = performance.now();
    const parsed = parseCatalogueCsv(GREENLEAF_SAMPLE_CSV);
    computeCatalogue(engineSettings, parsed.products);
    const t1 = performance.now();
    setMeasuredCalcSeconds(Math.max(0.0001, (t1 - t0) / 1000));
    void handleResetToSampleData();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const preview = parseCatalogueCsv(reader.result);
        setPendingCsvUpload({
          filename: file.name,
          preview,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const clearUploadedFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    void handleResetToSampleData();
  };

  const filteredDemoProducts = useMemo(() => {
    if (demoFilter === 'all') return computedProducts;
    if (demoFilter === 'low_confidence') {
      return computedProducts.filter((p) => p.isLowConfidence);
    }
    return computedProducts.filter((p) => p.status === demoFilter);
  }, [computedProducts, demoFilter]);

  const handleSelectScatterProduct = (productId: string) => {
    setDemoFilter('all');
    setOpenDrawerId(productId);
    const rowEl = document.getElementById(`demo-row-${productId}`);
    if (rowEl) {
      rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Hero tag slider math (derived from engine heroProduct)
  const rangeSpan = Math.max(1, heroProduct.marketHigh - heroProduct.marketLow);
  const clampAndSetPrice = (rawPrice: number) => {
    animCancelledRef.current = true;
    setHasInteracted(true);
    const rounded = Math.round(rawPrice);
    if (rounded < heroProduct.floorPrice) {
      setTagPrice(heroProduct.floorPrice);
      setFloorLockedNotice(true);
      return;
    }
    const clampedHigh = Math.min(heroProduct.marketHigh, rounded);
    setTagPrice(clampedHigh);
    setFloorLockedNotice(false);
  };

  const updatePriceFromClientX = (clientX: number) => {
    const bar = barRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (clientX - rect.left) / rect.width;
    const boundedRatio = Math.max(0, Math.min(1, ratio));
    const rawPrice = heroProduct.marketLow + boundedRatio * rangeSpan;
    clampAndSetPrice(rawPrice);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePriceFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updatePriceFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let step = 0;
    const delta = e.shiftKey ? 10 : 1;

    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      step = -delta;
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      step = delta;
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      step = -10;
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      step = 10;
    } else if (e.key === 'Home') {
      e.preventDefault();
      animCancelledRef.current = true;
      setHasInteracted(true);
      setTagPrice(heroProduct.floorPrice);
      setFloorLockedNotice(false);
      return;
    } else if (e.key === 'End') {
      e.preventDefault();
      animCancelledRef.current = true;
      setHasInteracted(true);
      setTagPrice(heroProduct.marketHigh);
      setFloorLockedNotice(false);
      return;
    } else {
      return;
    }

    animCancelledRef.current = true;
    setHasInteracted(true);
    const next = tagPrice + step;
    if (next < heroProduct.floorPrice) {
      setTagPrice(heroProduct.floorPrice);
      setFloorLockedNotice(true);
    } else {
      setTagPrice(Math.min(heroProduct.marketHigh, next));
      setFloorLockedNotice(false);
    }
  };

  const handleResetToCurrent = () => {
    animCancelledRef.current = true;
    setHasInteracted(true);
    setTagPrice(heroProduct.raw.currentPrice);
    setFloorLockedNotice(false);
  };

  const heroMarginPct =
    ((tagPrice - heroProduct.raw.cost) / tagPrice) * 100;
  const heroCurrentMarginPct = heroProduct.currentMarginPct;
  const heroBreakEvenPct =
    ((heroProduct.raw.currentPrice - heroProduct.raw.cost) /
      (tagPrice - heroProduct.raw.cost) -
      1) *
    100;
  const heroVerdict = computeVerdictForPrice(tagPrice, heroProduct.marketMedian);

  const heroFloorPct =
    ((heroProduct.floorPrice - heroProduct.marketLow) / rangeSpan) * 100;
  const heroMedianPct =
    ((heroProduct.marketMedian - heroProduct.marketLow) / rangeSpan) * 100;
  const heroKnobPct = ((tagPrice - heroProduct.marketLow) / rangeSpan) * 100;
  const formattedHeroBreakEven = `${heroBreakEvenPct > 0 ? '+' : ''}${heroBreakEvenPct.toFixed(1)}%`;

  const demoShowcaseProduct = computedProducts[1] ?? computedProducts[0];

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload your product catalogue CSV file"
      />

      {storageStatus.isFallback && (
        <div
          role={storageStatus.isQuotaExceeded ? 'alert' : 'status'}
          className="relative z-50 border-b border-[#C62833]/35 bg-[#FFC93C] px-4 py-2.5 text-[14px] font-semibold text-[#101B3F]"
        >
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#C62833] shrink-0" aria-hidden="true" />
              <span>
                {storageStatus.bannerMessage ||
                  'Saving is off in this browser. Your changes will be lost when you close the tab.'}
              </span>
            </div>
            {storageStatus.isQuotaExceeded && (
              <button
                type="button"
                data-action="banner-download-backup"
                onClick={() => void handleDownloadBackup()}
                className="rounded-[6px] bg-[#101B3F] px-3 py-1 text-[13px] font-semibold text-white hover:bg-[#2B4FD8]"
              >
                Download JSON backup
              </button>
            )}
          </div>
        </div>
      )}

      {routeState.area === 'app' ? (
        <AppWorkspace
          appRoute={routeState.appRoute}
          onNavigateApp={navigateToAppRoute}
          onNavigateLanding={navigateToLanding}
          onNavigateLegal={navigateToLegalRoute}
          onOpenDataSources={openDataSourcesRegister}
          computedProducts={computedProducts}
          portfolioSummary={portfolioSummary}
          engineSettings={engineSettings}
          onUpdateSettings={handleUpdateSettings}
          onChangeMarginFloorInstant={handleChangeMarginFloorInstant}
          decisions={decisions}
          onDecideProduct={handleDecideProduct}
          onAcceptAll={handleAcceptAll}
          onResetDecisions={handleResetDecisions}
          openDrawerId={openDrawerId}
          setOpenDrawerId={setOpenDrawerId}
          whatIfPrices={whatIfPrices}
          setWhatIfPrices={setWhatIfPrices}
          productFilter={productFilter}
          setProductFilter={setProductFilter}
          marketFilter={marketFilter}
          setMarketFilter={setMarketFilter}
          allDemoCompetitors={allDemoCompetitors}
          matchAccuracyResults={matchAccuracyResults}
          onOpenFormula={() => setFormulaModalOpen(true)}
          onTriggerCsvPicker={triggerCsvPicker}
          onLoadSampleCsv={loadSampleCsvWithTiming}
          uploadedFileName={uploadedFileName}
          uploadedAt={uploadedAt}
          uploadedRowCount={uploadedRowCount}
          dataMode={dataMode}
          lastSavedAt={lastSavedAt}
          storageStatus={storageStatus}
          storeCounts={storeCounts}
          sources={sources}
          auditLog={auditLog}
          canUndoUpload={previousDatasetSnapshot !== null}
          onUndoLastUpload={handleUndoLastUpload}
          onAddSource={handleAddSource}
          onResetToSampleData={handleResetToSampleData}
          onClearAllData={handleClearAllData}
          onRestoreBackup={handleRestoreBackup}
          onDownloadBackup={handleDownloadBackup}
          dbSelfChecks={dbSelfChecks}
          onRerunDbSelfChecks={handleRerunDbSelfChecks}
          measuredCalcSeconds={measuredCalcSeconds}
          judgeViewOpen={judgeViewOpen}
          onToggleJudgeView={() => setJudgeViewOpen((prev) => !prev)}
          guidedTourStep={guidedTourStep}
          setGuidedTourStep={setGuidedTourStep}
          salesTab={salesTab}
          setSalesTab={setSalesTab}
          assistantOpen={assistantOpen}
          setAssistantOpen={setAssistantOpen}
          auditState={auditState}
          onRunLinkAndButtonAudit={runLinkAndButtonAudit}
        />
      ) : routeState.area === 'legal' ? (
        <LegalPageView
          legalRoute={routeState.legalRoute}
          onBack={navigateBackFromLegal}
          onNavigateLanding={navigateToLanding}
          onNavigateApp={navigateToAppRoute}
          onNavigateLegal={navigateToLegalRoute}
          onOpenDataSources={openDataSourcesRegister}
          storageStatus={storageStatus}
          dataMode={dataMode}
          lastUploadFilename={uploadedFileName}
          lastSavedAt={lastSavedAt}
        />
      ) : (
        <div className="min-h-screen bg-[#F4F7FC] text-[#101B3F]">
          {/* Sticky Navbar: transparent white text over hero, turns Paper white with Ink text on scroll */}
          <header
            className={`fixed inset-x-0 ${
              storageStatus.isFallback ? 'top-10' : 'top-0'
            } z-40 transition-colors duration-150 ${
              isScrolled
                ? 'bg-[#FFFFFF] text-[#101B3F] border-b border-[#D5DEF0]'
                : 'bg-transparent text-[#FFFFFF] border-b border-transparent'
            }`}
          >
            <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setMobileMenuOpen(false);
                }}
                className="rounded-[6px] shrink-0"
              >
                <BrandLogo size={32} darkSurface={!isScrolled} />
              </a>

              <nav
                aria-label="Primary navigation"
                className="hidden lg:flex items-center gap-5"
              >
                {NAV_LINKS.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection(item.id);
                      }}
                      aria-current={isActive ? 'location' : undefined}
                      className={`whitespace-nowrap shrink-0 text-[14px] font-medium py-1 border-b-2 transition-colors duration-150 ${
                        isScrolled
                          ? isActive
                            ? 'text-[#2B4FD8] border-[#2B4FD8]'
                            : 'text-[#101B3F]/85 border-transparent hover:text-[#101B3F] hover:border-[#101B3F]/30'
                          : isActive
                            ? 'text-[#FFC93C] border-[#FFC93C]'
                            : 'text-[#FFFFFF]/90 border-transparent hover:text-[#FFFFFF] hover:border-[#FFFFFF]/40'
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>

              <div className="hidden md:flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  data-action="nav-open-login"
                  onClick={() => setLoginOpen(true)}
                  className={`whitespace-nowrap shrink-0 text-[14px] font-semibold px-2 py-2 rounded-[6px] ${
                    isScrolled
                      ? 'text-[#101B3F] hover:text-[#2B4FD8]'
                      : 'text-[#FFFFFF] hover:text-[#FFC93C]'
                  }`}
                >
                  Local only
                </button>
                <a
                  href="#/app/overview"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToAppRoute('overview');
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-[6px] border px-3.5 py-2 text-[14px] font-semibold transition-colors ${
                    isScrolled
                      ? 'border-[#D5DEF0] text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]'
                      : 'border-white/40 text-[#FFFFFF] hover:border-white hover:bg-white/10'
                  }`}
                >
                  Open app
                </a>
                <a
                  href="#/app/overview"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToAppRoute('overview');
                  }}
                  className="whitespace-nowrap shrink-0 rounded-[6px] bg-[#2B4FD8] px-4 py-2 text-[14px] font-semibold text-white border border-white/20 hover:bg-[#2240B5]"
                >
                  Try the demo
                </a>
              </div>

              <button
                ref={mobileButtonRef}
                type="button"
                data-action="nav-toggle-mobile-menu"
                className={`md:hidden inline-flex items-center justify-center rounded-[6px] border p-2.5 min-h-[44px] min-w-[44px] ${
                  isScrolled
                    ? 'border-[#D5DEF0] text-[#101B3F]'
                    : 'border-white/30 text-[#FFFFFF]'
                }`}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={
                  mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
                }
                onClick={() => setMobileMenuOpen((prev) => !prev)}
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>

            {mobileMenuOpen && (
              <div
                id="mobile-nav-drawer"
                ref={mobileMenuRef}
                className="md:hidden border-t border-[#D5DEF0] bg-[#FFFFFF] text-[#101B3F] px-4 pb-6 pt-3 sm:px-6"
              >
                <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                  {NAV_LINKS.map((item) => {
                    const isActive = activeSection === item.id;
                    return (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToSection(item.id);
                        }}
                        className={`rounded-[6px] px-3 py-3 text-[16px] font-medium ${
                          isActive
                            ? 'bg-[#E6EDFA] text-[#2B4FD8] font-semibold'
                            : 'text-[#101B3F] hover:bg-[#F4F7FC]'
                        }`}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </nav>
                <div className="mt-4 flex flex-col gap-3 border-t border-[#D5DEF0] pt-4">
                  <button
                    type="button"
                    data-action="nav-mobile-open-login"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setLoginOpen(true);
                    }}
                    className="w-full rounded-[6px] border border-[#D5DEF0] px-4 py-3 text-[16px] font-semibold text-[#101B3F]"
                  >
                    Local storage info
                  </button>
                  <a
                    href="#/app/overview"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToAppRoute('overview');
                    }}
                    className="w-full rounded-[6px] border border-[#101B3F]/25 px-4 py-3 text-center text-[16px] font-semibold text-[#101B3F]"
                  >
                    Open app
                  </a>
                  <a
                    href="#/app/overview"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToAppRoute('overview');
                    }}
                    className="w-full rounded-[6px] bg-[#2B4FD8] px-4 py-3 text-center text-[16px] font-semibold text-white"
                  >
                    Try the demo
                  </a>
                </div>
              </div>
            )}
          </header>

          <main id="top" className="overflow-x-clip">
            {/* HERO SECTION — Ink (#101B3F) with 32px graph-paper grid */}
            <section className="relative bg-[#101B3F] text-[#FFFFFF] pb-16 pt-28 sm:pb-20 sm:pt-32 lg:pb-24 lg:pt-36">
              <div
                aria-hidden="true"
                className="hero-graph-grid pointer-events-none absolute inset-0"
              />
              <div className="relative z-10 mx-auto grid max-w-[1200px] grid-cols-1 items-start gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
                <div className="lg:col-span-6 lg:pt-2">
                  <h1 className="font-display text-[36px] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#FFFFFF] sm:text-[48px] lg:text-[64px] [text-wrap:balance]">
                    Is every product priced right? Find out in 10 minutes.
                  </h1>

                  <p className="mt-6 max-w-[54ch] text-[18px] leading-[1.55] text-[#E6EDFA]">
                    Upload your catalogue. Price Pulse compares it with the market and tells you the price to set, why, and what it does to your margin.
                  </p>

                  <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      data-action="hero-upload-csv"
                      onClick={triggerCsvPicker}
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[6px] border border-white/25 bg-[#2B4FD8] px-5 py-3 text-[16px] font-semibold text-white hover:bg-[#2240B5] whitespace-nowrap shrink-0"
                    >
                      <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Upload your catalogue (CSV)</span>
                    </button>

                    <a
                      href="#demo"
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection('demo');
                      }}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-[6px] border border-white/45 bg-transparent px-5 py-3 text-[16px] font-semibold text-[#FFFFFF] hover:border-white hover:bg-white/10 whitespace-nowrap shrink-0"
                    >
                      See the demo
                    </a>
                  </div>

                  {dataMode === 'upload' && uploadedFileName && (
                    <div
                      role="status"
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-4 py-2.5 text-[14px] text-[#101B3F]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileSpreadsheet
                          className="h-4 w-4 shrink-0 text-[#2B4FD8]"
                          aria-hidden="true"
                        />
                        <span className="font-semibold truncate">{uploadedFileName}</span>
                        {uploadedRowCount !== null && (
                          <span className="text-[#3D4A6B] tabular-price">
                            ({uploadedRowCount} product rows saved locally)
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        data-action="hero-clear-csv"
                        onClick={clearUploadedFile}
                        className="text-[14px] font-semibold text-[#2B4FD8] hover:underline shrink-0"
                      >
                        Reset to sample
                      </button>
                    </div>
                  )}

                  <p className="mt-5 text-[14px] text-[#D5DEF0]">
                    Uses only legal data. Every price shows its source and date. Saved only in this browser.
                  </p>
                </div>

                {/* Right Column: Hero Retail Shelf Tag (100% engine-driven) */}
                <div className="lg:col-span-6 lg:pl-2">
                  <div className="mx-1 sm:mx-2 lg:mx-0">
                    <article
                      aria-label={`Interactive sample shelf tag for ${heroProduct.raw.name}`}
                      className="relative rounded-[16px] border-2 border-[#101B3F] bg-[#FFFFFF] text-[#101B3F] shadow-[0_24px_48px_-14px_rgba(0,0,0,0.45)] -rotate-1 md:-rotate-[1.5deg] origin-top-left"
                    >
                      <div className="rounded-t-[14px] border-b-2 border-[#101B3F] bg-[#FFC93C] px-5 pb-4 pt-3.5 sm:px-6">
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-[14px] font-semibold text-[#101B3F]">
                            {dataMode === 'upload'
                              ? 'Uploaded by owner'
                              : 'Sample data (synthetic)'}
                          </span>
                          <span
                            aria-hidden="true"
                            className="inline-block h-4 w-4 rounded-full border-2 border-[#101B3F] bg-[#101B3F]"
                          />
                          <span className="text-[14px] font-medium text-[#101B3F] tabular-price">
                            {heroProduct.includedCount} sellers
                          </span>
                        </div>

                        <h2 className="font-display text-[24px] font-bold leading-tight text-[#101B3F]">
                          {heroProduct.raw.name}
                        </h2>

                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-[#101B3F]">
                          <span className="tabular-price">
                            Cost {formatINR(heroProduct.raw.cost)}
                          </span>
                          <span className="tabular-price">
                            Current price {formatINR(heroProduct.raw.currentPrice)}
                          </span>
                          <span>Updated {formatDateShort(heroProduct.latestDate)}</span>
                          <span>
                            Source:{' '}
                            {dataMode === 'upload' ? 'owner upload' : 'sample dataset'}
                          </span>
                        </div>
                      </div>

                      <div className="px-5 py-5 sm:px-6 sm:py-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-[14px] font-medium text-[#3D4A6B]">
                                {hasInteracted
                                  ? 'Simulated shelf price'
                                  : 'Suggested price (drag bar to test)'}
                              </p>
                              <span className="rounded-[6px] bg-[#6D4AFF] px-2 py-0.5 text-[11px] font-bold text-white">
                                Rule-based
                              </span>
                            </div>
                            <div className="mt-1 flex items-baseline gap-3">
                              <span className="font-display text-[48px] font-extrabold leading-none tracking-[-0.03em] text-[#101B3F] sm:text-[64px] tabular-price">
                                {formatINR(tagPrice)}
                              </span>
                              <span className="text-[14px] text-[#3D4A6B] tabular-price">
                                Suggested {formatINR(heroProduct.recommendedPrice)}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col items-start sm:items-end gap-2">
                            <span
                              className={`inline-flex items-center rounded-[6px] px-3 py-1.5 text-[14px] font-bold ${heroVerdict.bgClass}`}
                            >
                              {heroVerdict.label}
                            </span>
                            <button
                              type="button"
                              data-action="hero-reset-price"
                              onClick={handleResetToCurrent}
                              disabled={tagPrice === heroProduct.raw.currentPrice}
                              className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[14px] font-semibold transition-colors ${
                                tagPrice === heroProduct.raw.currentPrice
                                  ? 'border-[#D5DEF0] text-[#101B3F]/40 cursor-default'
                                  : 'border-[#101B3F]/30 text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]'
                              }`}
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reset to my price</span>
                            </button>
                          </div>
                        </div>

                        <div className="mt-7">
                          <div className="mb-2 flex items-center justify-between text-[14px] text-[#3D4A6B] tabular-price">
                            <span>Low {formatINR(heroProduct.marketLow)}</span>
                            <span className="font-semibold text-[#101B3F]">
                              Median {formatINR(heroProduct.marketMedian)}
                            </span>
                            <span>High {formatINR(heroProduct.marketHigh)}</span>
                          </div>

                          <div
                            ref={barRef}
                            role="slider"
                            tabIndex={0}
                            aria-label={`Price slider for ${heroProduct.raw.name}, minimum floor ${heroProduct.floorPrice} rupees, market high ${heroProduct.marketHigh} rupees`}
                            aria-valuemin={heroProduct.marketLow}
                            aria-valuemax={heroProduct.marketHigh}
                            aria-valuenow={tagPrice}
                            aria-valuetext={`${formatINR(tagPrice)}, ${heroVerdict.label}, margin ${heroMarginPct.toFixed(1)} percent`}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerUp}
                            onKeyDown={handleSliderKeyDown}
                            className="relative h-11 w-full cursor-pointer select-none touch-none flex items-center"
                          >
                            <div className="relative h-4 w-full rounded-[6px] border border-[#D5DEF0] bg-[#E6EDFA] overflow-hidden">
                              <div
                                style={{ width: `${heroFloorPct}%` }}
                                className="shelf-locked-stripe absolute inset-y-0 left-0 border-r-2 border-[#C62833] bg-[#C62833]/12"
                                aria-hidden="true"
                              />
                              <div
                                style={{ left: `${heroMedianPct}%` }}
                                className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#101B3F]"
                                aria-hidden="true"
                              />
                              <div
                                style={{
                                  left: `${((heroProduct.raw.currentPrice - heroProduct.marketLow) / rangeSpan) * 100}%`,
                                }}
                                className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#2B4FD8]/70"
                                aria-hidden="true"
                              />
                            </div>

                            <div
                              style={{ left: `${heroKnobPct}%` }}
                              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-7 items-center justify-center rounded-[6px] border-2 border-[#101B3F] bg-[#FFC93C]"
                              aria-hidden="true"
                            >
                              <span className="flex gap-1">
                                <span className="h-4 w-0.5 bg-[#101B3F]" />
                                <span className="h-4 w-0.5 bg-[#101B3F]" />
                              </span>
                            </div>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[14px]">
                            <span className="inline-flex items-center gap-1.5 text-[#3D4A6B] tabular-price">
                              <Lock className="h-3.5 w-3.5 text-[#101B3F]" aria-hidden="true" />
                              <span>
                                Floor {formatINR(heroProduct.floorPrice)} ({marginFloorPct}% margin minimum)
                              </span>
                            </span>

                            {floorLockedNotice && (
                              <span
                                role="alert"
                                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#C62833]/10 px-2.5 py-1 text-[14px] font-semibold text-[#C62833]"
                              >
                                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  Locked: below your {marginFloorPct}% margin floor
                                </span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#D5DEF0] pt-4 sm:grid-cols-2">
                          <div>
                            <p className="text-[14px] text-[#3D4A6B]">
                              Gross margin at this price
                            </p>
                            <p className="mt-0.5 font-display text-[24px] font-bold text-[#101B3F] tabular-price">
                              {heroMarginPct.toFixed(1)}%
                            </p>
                            <p className="text-[14px] text-[#3D4A6B] tabular-price">
                              Current price {formatINR(heroProduct.raw.currentPrice)} is{' '}
                              {heroCurrentMarginPct.toFixed(1)}%
                            </p>
                          </div>

                          <div>
                            <p className="text-[14px] text-[#3D4A6B]">
                              Profit sensitivity
                            </p>
                            <p className="mt-0.5 text-[16px] font-semibold leading-snug text-[#101B3F] tabular-price">
                              {tagPrice === heroProduct.raw.currentPrice
                                ? 'Break-even: 0.0% unit change (this is your current price)'
                                : tagPrice < heroProduct.raw.currentPrice
                                  ? `Break-even: you must sell ${formattedHeroBreakEven} more units to earn the same profit`
                                  : `Break-even: you can sell ${Math.abs(heroBreakEvenPct).toFixed(1)}% fewer units (${formattedHeroBreakEven}) to earn the same profit`}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D5DEF0] pt-3 text-[13px] text-[#3D4A6B]">
                          <span>
                            {dataMode === 'upload'
                              ? 'Uploaded by owner. Results are simulated.'
                              : 'Sample data (synthetic). Results are simulated.'}
                          </span>
                          <button
                            type="button"
                            data-action="hero-open-formula"
                            onClick={() => setFormulaModalOpen(true)}
                            className="font-semibold text-[#2B4FD8] hover:underline"
                          >
                            How this is calculated
                          </button>
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 1: HOW IT WORKS — Chalk (#F4F7FC) */}
            <section id="how-it-works" className="bg-[#F4F7FC] py-16 sm:py-20">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="max-w-[62ch]">
                  <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#101B3F] sm:text-[36px]">
                    How it works
                  </h2>
                  <p className="mt-3 text-[18px] leading-[1.55] text-[#2D3A5F]">
                    Three plain steps from your store spreadsheet to clear rupee prices you can act on.
                  </p>
                </div>

                <ol className="mt-10 divide-y divide-[#D5DEF0] border-y border-[#D5DEF0]">
                  <li className="grid grid-cols-1 gap-4 py-8 lg:grid-cols-12 lg:items-baseline lg:gap-8">
                    <div className="lg:col-span-4 flex items-baseline gap-4">
                      <span className="font-display text-[36px] font-extrabold leading-none text-[#2B4FD8] tabular-price">
                        1
                      </span>
                      <h3 className="font-display text-[24px] font-bold text-[#101B3F]">
                        Upload CSV
                      </h3>
                    </div>
                    <p className="lg:col-span-8 max-w-[65ch] text-[16px] leading-[1.6] text-[#2D3A5F]">
                      Export your product name, pack size, selling price, and cost price from Shopify, WooCommerce, or Excel and drop the file into Price Pulse. Personal-data columns are ignored automatically.
                    </p>
                  </li>

                  <li className="grid grid-cols-1 gap-6 py-8 lg:grid-cols-12 lg:items-start lg:gap-8">
                    <div className="lg:col-span-4 flex items-baseline gap-4">
                      <span className="font-display text-[36px] font-extrabold leading-none text-[#2B4FD8] tabular-price">
                        2
                      </span>
                      <h3 className="font-display text-[24px] font-bold text-[#101B3F]">
                        Match by unit price
                      </h3>
                    </div>
                    <div className="lg:col-span-8 space-y-5">
                      <p className="max-w-[65ch] text-[16px] leading-[1.6] text-[#2D3A5F]">
                        Price Pulse converts every bottle, jar, and pouch to a common per-100 g or per-100 ml rate so different pack sizes are compared on equal footing.
                      </p>

                      <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4 sm:p-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="rounded-[6px] border border-[#D5DEF0] bg-[#E6EDFA] px-4 py-3">
                            <p className="text-[14px] text-[#2D3A5F]">
                              1 kg pack at ₹520
                            </p>
                            <p className="mt-1 font-display text-[24px] font-extrabold text-[#101B3F] tabular-price">
                              ₹52 per 100 g
                            </p>
                          </div>
                          <div className="rounded-[6px] border border-[#D5DEF0] bg-[#FFC93C]/35 px-4 py-3">
                            <p className="text-[14px] text-[#101B3F]">
                              500 g pack at ₹270
                            </p>
                            <p className="mt-1 font-display text-[24px] font-extrabold text-[#101B3F] tabular-price">
                              ₹54 per 100 g
                            </p>
                          </div>
                        </div>
                        <p className="mt-3 text-[14px] text-[#3D4A6B]">
                          1 kg at ₹520 = ₹52 per 100 g, 500 g at ₹270 = ₹54 per 100 g
                        </p>
                      </div>
                    </div>
                  </li>

                  <li className="grid grid-cols-1 gap-4 py-8 lg:grid-cols-12 lg:items-baseline lg:gap-8">
                    <div className="lg:col-span-4 flex items-baseline gap-4">
                      <span className="font-display text-[36px] font-extrabold leading-none text-[#2B4FD8] tabular-price">
                        3
                      </span>
                      <h3 className="font-display text-[24px] font-bold text-[#101B3F]">
                        Get a price with a reason
                      </h3>
                    </div>
                    <p className="lg:col-span-8 max-w-[65ch] text-[16px] leading-[1.6] text-[#2D3A5F]">
                      See one clear price recommendation per product, the plain-language rule behind it, and the projected margin shift above your minimum margin floor.
                    </p>
                  </li>
                </ol>
              </div>
            </section>

            {/* SECTION 2: DEMO — Sky Mist (#E6EDFA) */}
            <section id="demo" className="bg-[#E6EDFA] py-16 sm:py-20">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                  <div className="max-w-[62ch]">
                    <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#101B3F] sm:text-[36px]">
                      Try the GreenLeaf Organics demo
                    </h2>
                    <p className="mt-2 text-[16px] leading-[1.55] text-[#2D3A5F]">
                      {dataMode === 'upload'
                        ? `Uploaded by owner (${uploadedFileName ?? 'CSV'}) across ${sourceProducts.length} store products. Adjust the minimum margin floor, inspect match scores, or open the full workspace.`
                        : `Sample data (synthetic) across ${sourceProducts.length} store products. Adjust the minimum margin floor, inspect match scores, or open the full workspace.`}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <RuleBasedRecommendationHeader
                        onOpenFormula={() => setFormulaModalOpen(true)}
                      />
                      <a
                        href="#/app/overview"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToAppRoute('overview');
                        }}
                        className="text-[14px] font-semibold text-[#101B3F] underline hover:text-[#2B4FD8]"
                      >
                        Open full app workspace
                      </a>
                    </div>
                  </div>

                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4 sm:p-5 lg:min-w-[340px]">
                    <div className="flex items-center justify-between gap-4">
                      <label
                        htmlFor="demo-margin-floor"
                        className="text-[14px] font-semibold text-[#101B3F]"
                      >
                        Minimum margin floor
                      </label>
                      <span className="font-display text-[24px] font-extrabold text-[#2B4FD8] tabular-price">
                        {marginFloorPct}%
                      </span>
                    </div>
                    <input
                      id="demo-margin-floor"
                      type="range"
                      min={5}
                      max={40}
                      step={1}
                      value={marginFloorPct}
                      onChange={(e) =>
                        handleChangeMarginFloorInstant(Number(e.target.value))
                      }
                      className="mt-2 w-full accent-[#2B4FD8]"
                    />
                    <div className="mt-1 flex justify-between text-[13px] text-[#3D4A6B] tabular-price">
                      <span>5%</span>
                      <span>Floor rounded up to next ₹</span>
                      <span>40%</span>
                    </div>
                  </div>
                </div>

                {/* Demo KPI Strip */}
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                    <p className="text-[13px] text-[#3D4A6B]">
                      {dataMode === 'upload'
                        ? 'Catalogue scope (uploaded by owner)'
                        : 'Catalogue scope (sample data (synthetic))'}
                    </p>
                    <p className="mt-1 font-display text-[24px] font-extrabold text-[#101B3F] tabular-price">
                      {portfolioSummary.totalSkus} of{' '}
                      {dataMode === 'upload' ? portfolioSummary.totalSkus : 40} products
                    </p>
                    <p className="mt-1 text-[13px] text-[#2D3A5F]">
                      {portfolioSummary.overpricedCount} overpriced,{' '}
                      {portfolioSummary.underpricedCount} underpriced,{' '}
                      {portfolioSummary.wellPricedCount} well priced
                    </p>
                  </div>

                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                    <p className="text-[13px] text-[#3D4A6B]">Guardrail compliance</p>
                    <p className="mt-1 font-display text-[24px] font-extrabold text-[#15803D] tabular-price">
                      {portfolioSummary.guardrailComplianceCount} of{' '}
                      {portfolioSummary.totalSkus} (
                      {portfolioSummary.guardrailCompliancePct}%)
                    </p>
                    <p className="mt-1 text-[13px] text-[#2D3A5F]">
                      Every recommendation at or above {marginFloorPct}% floor
                    </p>
                  </div>

                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
                    <p className="text-[13px] text-[#3D4A6B]">
                      Projected gross margin (simulated)
                    </p>
                    <p className="mt-1 font-display text-[24px] font-extrabold text-[#101B3F] tabular-price">
                      {portfolioSummary.projectedAvgMarginPct.toFixed(1)}%
                    </p>
                    <p className="mt-1 text-[13px] text-[#2D3A5F] tabular-price">
                      Current {portfolioSummary.currentAvgMarginPct.toFixed(1)}% (
                      {portfolioSummary.marginDeltaPts >= 0 ? '+' : ''}
                      {portfolioSummary.marginDeltaPts.toFixed(1)} pts)
                    </p>
                  </div>

                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4 flex flex-col justify-between">
                    <div>
                      <p className="text-[13px] text-[#3D4A6B]">Accepted changes</p>
                      <p className="mt-1 font-display text-[24px] font-extrabold text-[#101B3F] tabular-price">
                        {portfolioSummary.acceptedCount} of {portfolioSummary.totalSkus}
                      </p>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        data-action="demo-accept-all"
                        onClick={() => void handleAcceptAll()}
                        className="rounded-[6px] bg-[#2B4FD8] px-2.5 py-1 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
                      >
                        Accept all
                      </button>
                      <button
                        type="button"
                        data-action="demo-reset-decisions"
                        onClick={() => void handleResetDecisions()}
                        className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  role="group"
                  aria-label="Filter products by pricing status"
                  className="mt-6 flex flex-wrap items-center gap-2"
                >
                  {(
                    [
                      { id: 'all', label: `All (${portfolioSummary.totalSkus})` },
                      {
                        id: 'overpriced',
                        label: `Overpriced (${portfolioSummary.overpricedCount})`,
                      },
                      {
                        id: 'underpriced',
                        label: `Underpriced (${portfolioSummary.underpricedCount})`,
                      },
                      {
                        id: 'well_priced',
                        label: `Well priced (${portfolioSummary.wellPricedCount})`,
                      },
                      {
                        id: 'low_confidence',
                        label: `Low confidence (${portfolioSummary.lowConfidenceCount})`,
                      },
                    ] as { id: DemoFilter; label: string }[]
                  ).map((tab) => {
                    const isActive = demoFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        data-action={`demo-filter-${tab.id}`}
                        onClick={() => setDemoFilter(tab.id)}
                        aria-pressed={isActive}
                        className={`rounded-[6px] px-3.5 py-2 text-[14px] font-semibold transition-colors ${
                          isActive
                            ? 'bg-[#101B3F] text-[#FFFFFF]'
                            : 'border border-[#D5DEF0] bg-[#FFFFFF] text-[#101B3F] hover:border-[#2B4FD8]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4">
                  <ProductsTableWithDrawer
                    products={filteredDemoProducts}
                    decisions={decisions}
                    onDecideProduct={handleDecideProduct}
                    openDrawerId={openDrawerId}
                    setOpenDrawerId={setOpenDrawerId}
                    whatIfPrices={whatIfPrices}
                    setWhatIfPrices={setWhatIfPrices}
                    onOpenFormula={() => setFormulaModalOpen(true)}
                    dataMode={dataMode}
                    uploadedFileName={uploadedFileName}
                  />
                </div>

                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-6">
                    <WhereProductsSitScatter
                      products={computedProducts}
                      selectedId={openDrawerId}
                      onSelectProduct={handleSelectScatterProduct}
                    />
                  </div>
                  <div className="lg:col-span-6">
                    <MarginBeforeAfterChart
                      products={computedProducts}
                      decisions={decisions}
                      marginFloorPct={marginFloorPct}
                    />
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-5">
                    <MatchScoreHistogram allCompetitors={allDemoCompetitors} />
                  </div>
                  <div className="lg:col-span-7">
                    <MatchAccuracyCard matchAccuracyResults={matchAccuracyResults} />
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 3: FEATURES — Chalk (#F4F7FC) */}
            <section id="features" className="bg-[#F4F7FC] py-16 sm:py-20">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#101B3F] sm:text-[36px]">
                  What Price Pulse does for your prices
                </h2>

                <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-7 rounded-[16px] bg-[#101B3F] p-6 text-[#FFFFFF] sm:p-9">
                    <span className="inline-block rounded-[6px] bg-[#FFC93C] px-3 py-1 text-[14px] font-bold text-[#101B3F]">
                      Raise prices safely
                    </span>
                    <h3 className="mt-5 font-display text-[24px] font-bold leading-tight text-[#FFFFFF] sm:text-[36px]">
                      It tells you when to raise prices
                    </h3>
                    <p className="mt-4 max-w-[58ch] text-[16px] leading-[1.6] text-[#E6EDFA]">
                      Most store owners worry about overcharging and quietly underprice fast-moving staples while raw material costs climb. When an item sells steadily and sits well below the market median, Price Pulse flags the lost margin and recommends a measured increase.
                    </p>

                    {demoShowcaseProduct && (
                      <div className="mt-7 rounded-[16px] border border-[#FFFFFF]/20 bg-[#FFFFFF]/8 p-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-display text-[18px] font-bold text-[#FFFFFF]">
                            {demoShowcaseProduct.raw.name}
                          </span>
                          <span className="text-[14px] text-[#FFC93C] font-semibold">
                            {dataMode === 'upload'
                              ? 'Uploaded by owner'
                              : 'Sample data (synthetic)'}
                          </span>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 text-[14px] tabular-price">
                          <div>
                            <p className="text-[#E6EDFA]/80">Your price</p>
                            <p className="mt-0.5 font-display text-[24px] font-bold text-[#FFFFFF]">
                              {formatINR(demoShowcaseProduct.raw.currentPrice)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#E6EDFA]/80">Market median</p>
                            <p className="mt-0.5 font-display text-[24px] font-bold text-[#FFFFFF]">
                              {formatINR(demoShowcaseProduct.marketMedian)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#E6EDFA]/80">3-month sales</p>
                            <p className="mt-0.5 font-display text-[24px] font-bold text-[#FFC93C]">
                              {demoShowcaseProduct.raw.salesTrendPct > 0 ? '+' : ''}
                              {demoShowcaseProduct.raw.salesTrendPct}%
                            </p>
                          </div>
                          <div>
                            <p className="text-[#E6EDFA]/80">Suggested</p>
                            <p className="mt-0.5 font-display text-[24px] font-bold text-[#FFC93C]">
                              {formatINR(demoShowcaseProduct.recommendedPrice)}
                            </p>
                          </div>
                        </div>
                        <p className="mt-4 text-[14px] text-[#E6EDFA]">
                          Margin shifts from{' '}
                          {demoShowcaseProduct.currentMarginPct.toFixed(1)}% to{' '}
                          {demoShowcaseProduct.recommendedMarginPct.toFixed(1)}% (simulated) while staying above your margin floor.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 divide-y divide-[#D5DEF0] border-y border-[#D5DEF0]">
                    <div className="py-5 first:pt-2">
                      <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
                        Margin floor on every product
                      </h3>
                      <p className="mt-1.5 text-[16px] leading-[1.55] text-[#2D3A5F]">
                        Every recommendation respects your minimum margin percentage and rounds the floor up to the next whole rupee so you never lose money on a sale.
                      </p>
                    </div>

                    <div className="py-5">
                      <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
                        Pack-size and unit-price matching
                      </h3>
                      <p className="mt-1.5 text-[16px] leading-[1.55] text-[#2D3A5F]">
                        Compares 250 g, 500 g, and 1 kg packs accurately per 100 g or 100 ml instead of matching mismatched pack weights.
                      </p>
                    </div>

                    <div className="py-5">
                      <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
                        Plain-language reasons
                      </h3>
                      <p className="mt-1.5 text-[16px] leading-[1.55] text-[#2D3A5F]">
                        No black-box scores. Every recommendation uses transparent rules explaining how your price sits against the market median, how sales moved, and what happens to your margin.
                      </p>
                    </div>

                    <div className="py-5">
                      <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
                        &ldquo;Don&apos;t change yet&rdquo; when data is weak
                      </h3>
                      <p className="mt-1.5 text-[16px] leading-[1.55] text-[#2D3A5F]">
                        When fewer than three sellers match or prices are older than {engineSettings.staleDays} days, Price Pulse tells you to wait instead of nudging you on stale numbers.
                      </p>
                    </div>

                    <div className="py-5 last:pb-2">
                      <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
                        &ldquo;Don&apos;t compete on price&rdquo; for premium products
                      </h3>
                      <p className="mt-1.5 text-[16px] leading-[1.55] text-[#2D3A5F]">
                        If a single-origin or gift pack already sells well above the market median, Price Pulse recommends holding your price rather than chasing a discount war.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 4: DATA AND LEGALITY — Sky Mist (#E6EDFA) */}
            <section id="data-sources" className="bg-[#E6EDFA] py-16 sm:py-20">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="max-w-[62ch]">
                    <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#101B3F] sm:text-[36px]">
                      Data and legality
                    </h2>
                    <p className="mt-3 text-[18px] leading-[1.55] text-[#2D3A5F]">
                      Every market number comes from a permitted source and carries its origin and date.
                    </p>
                  </div>
                  <a
                    href="#/app/settings"
                    onClick={(e) => {
                      e.preventDefault();
                      openDataSourcesRegister();
                    }}
                    className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3.5 py-2 text-[14px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
                  >
                    Open Data sources register
                  </a>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-7">
                    <h3 className="font-display text-[24px] font-bold text-[#15803D]">
                      Allowed
                    </h3>
                    <ul className="mt-4 space-y-3 text-[16px] leading-[1.5] text-[#101B3F]">
                      <li className="flex items-start gap-2.5">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                        <span>Synthetic data</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                        <span>Open datasets with a licence that allows our use</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                        <span>Official APIs within their terms</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                        <span>
                          Public pages only where robots.txt and terms allow, at a polite request rate
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                        <span>Data the owner uploads</span>
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-7">
                    <h3 className="font-display text-[24px] font-bold text-[#C62833]">
                      Never
                    </h3>
                    <ul className="mt-4 space-y-3 text-[16px] leading-[1.5] text-[#101B3F]">
                      <li className="flex items-start gap-2.5">
                        <X className="mt-1 h-4 w-4 shrink-0 text-[#C62833]" aria-hidden="true" />
                        <span>Scraping behind a login or paywall</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <X className="mt-1 h-4 w-4 shrink-0 text-[#C62833]" aria-hidden="true" />
                        <span>Bypassing rate limits or CAPTCHAs</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <X className="mt-1 h-4 w-4 shrink-0 text-[#C62833]" aria-hidden="true" />
                        <span>Ignoring robots.txt or terms</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <X className="mt-1 h-4 w-4 shrink-0 text-[#C62833]" aria-hidden="true" />
                        <span>Collecting personal data</span>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="mt-10 overflow-x-auto rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF]">
                  <table className="w-full min-w-[680px] border-collapse text-left text-[14px]">
                    <caption className="sr-only">
                      Permitted data sources register, licence types, terms notes, robots status, and update dates
                    </caption>
                    <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                      <tr>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Source name
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Type
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Licence
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Terms note
                        </th>
                        <th scope="col" className="px-5 py-3.5 font-semibold">
                          Last updated
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D5DEF0] text-[#2D3A5F]">
                      {sources.map((row) => (
                        <tr key={row.id}>
                          <td className="px-5 py-3.5 font-semibold text-[#101B3F]">
                            {row.name}
                          </td>
                          <td className="px-5 py-3.5">{row.type}</td>
                          <td className="px-5 py-3.5">{row.licence}</td>
                          <td className="px-5 py-3.5">{row.termsNote}</td>
                          <td className="px-5 py-3.5 tabular-price whitespace-nowrap">
                            {row.lastUpdated}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="mt-6 max-w-[65ch] text-[16px] font-semibold text-[#101B3F]">
                  Price Pulse advises one business on its own prices. It never helps competitors coordinate prices.
                </p>
              </div>
            </section>

            {/* SECTION 5: PRICING — Chalk (#F4F7FC, light) */}
            <section id="pricing" className="bg-[#F4F7FC] py-16 sm:py-20">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <div className="max-w-[62ch]">
                  <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#101B3F] sm:text-[36px]">
                    Simple pricing for online and D2C store owners
                  </h2>
                  <p className="mt-3 text-[18px] leading-[1.55] text-[#2D3A5F]">
                    Built for independent Indian retail catalogues without enterprise retainers.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
                  <div className="lg:col-span-5 rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-8 flex flex-col justify-between">
                    <div>
                      <span className="inline-block rounded-[6px] bg-[#FFC93C] px-3 py-1 text-[14px] font-bold text-[#101B3F]">
                        Online and D2C stores
                      </span>
                      <h3 className="mt-4 font-display text-[36px] font-extrabold leading-tight text-[#101B3F] tabular-price">
                        Starter, ₹999 per month
                      </h3>
                      <p className="mt-2 text-[16px] font-medium text-[#2D3A5F] tabular-price">
                        About 0.2% of a ₹5 lakh monthly revenue.
                      </p>
                      <p className="mt-5 text-[16px] leading-[1.6] text-[#2D3A5F]">
                        We keep data cost low by using open and permitted sources and refreshing weekly.
                      </p>
                    </div>

                    <div className="mt-8 border-t border-[#D5DEF0] pt-5">
                      <p className="text-[16px] font-bold text-[#101B3F]">
                        Free first-week audit on your CSV.
                      </p>
                      <button
                        type="button"
                        data-action="pricing-upload-csv"
                        onClick={triggerCsvPicker}
                        className="mt-3 w-full rounded-[6px] bg-[#2B4FD8] px-5 py-3 text-[16px] font-semibold text-white hover:bg-[#2240B5]"
                      >
                        Upload CSV for a free audit
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 flex flex-col justify-between rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-8">
                    <div>
                      <h3 className="font-display text-[24px] font-bold text-[#101B3F]">
                        First week
                      </h3>
                      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-4">
                          <p className="font-display text-[18px] font-bold text-[#2B4FD8]">
                            Day 1
                          </p>
                          <p className="mt-1.5 text-[16px] leading-[1.5] text-[#101B3F]">
                            Upload and see recommendations
                          </p>
                        </div>
                        <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-4">
                          <p className="font-display text-[18px] font-bold text-[#2B4FD8]">
                            Day 3
                          </p>
                          <p className="mt-1.5 text-[16px] leading-[1.5] text-[#101B3F]">
                            Review and accept changes
                          </p>
                        </div>
                        <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-4">
                          <p className="font-display text-[18px] font-bold text-[#2B4FD8]">
                            Day 7
                          </p>
                          <p className="mt-1.5 text-[16px] leading-[1.5] text-[#101B3F]">
                            See your simulated profit report
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-8 border-t border-[#D5DEF0] pt-4 text-[14px] text-[#3D4A6B]">
                      Marketplace sellers and multi-store plans are coming later.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 6: FAQ — Sky Mist (#E6EDFA) */}
            <section id="faq" className="bg-[#E6EDFA] py-16 sm:py-20">
              <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <h2 className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[#101B3F] sm:text-[36px]">
                  Frequently asked questions
                </h2>

                <div className="mt-8 max-w-[78ch] rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] px-6 divide-y divide-[#D5DEF0]">
                  {FAQ_ITEMS.map((item) => {
                    const isOpen = openFaqId === item.id;
                    const panelId = `faq-panel-${item.id}`;
                    const buttonId = `faq-button-${item.id}`;

                    return (
                      <div key={item.id}>
                        <h3>
                          <button
                            id={buttonId}
                            type="button"
                            data-action={`faq-toggle-${item.id}`}
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                            className="flex w-full items-center justify-between gap-4 py-5 text-left text-[18px] font-semibold text-[#101B3F] hover:text-[#2B4FD8]"
                          >
                            <span>{item.question}</span>
                            <ChevronDown
                              className={`h-5 w-5 shrink-0 text-[#101B3F] transition-transform duration-150 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </h3>
                        <div
                          id={panelId}
                          role="region"
                          aria-labelledby={buttonId}
                          hidden={!isOpen}
                          className="pb-5 pr-6 text-[16px] leading-[1.6] text-[#2D3A5F] max-w-[65ch]"
                        >
                          {item.answer}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </main>

          <LandingFooter
            storageStatus={storageStatus}
            dataMode={dataMode}
            lastUploadFilename={uploadedFileName}
            lastSavedAt={lastSavedAt}
            onNavigateApp={navigateToAppRoute}
            onNavigateLegal={navigateToLegalRoute}
            onScrollToSection={scrollToSection}
            onOpenFormula={() => setFormulaModalOpen(true)}
            onOpenDataSources={openDataSourcesRegister}
          />
        </div>
      )}

      {/* CSV Upload Preview Modal (always previews and strips personal columns before saving) */}
      {pendingCsvUpload && (
        <CsvUploadPreviewModal
          filename={pendingCsvUpload.filename}
          preview={pendingCsvUpload.preview}
          onConfirm={() => void handleConfirmCsvUpload()}
          onCancel={() => setPendingCsvUpload(null)}
        />
      )}

      {/* Formula / Methodology Modal ("How this is calculated") */}
      {formulaModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="formula-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3F]/65 p-4"
          onClick={() => setFormulaModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block rounded-[6px] bg-[#6D4AFF] px-2.5 py-0.5 text-[12px] font-bold text-white">
                  Rule-based
                </span>
                <h2
                  id="formula-dialog-title"
                  className="mt-2 font-display text-[24px] font-bold text-[#101B3F]"
                >
                  How recommendations are calculated
                </h2>
              </div>
              <button
                type="button"
                data-action="formula-modal-close-x"
                aria-label="Close formula explanation dialog"
                onClick={() => setFormulaModalOpen(false)}
                className="rounded-[6px] p-1.5 text-[#101B3F] hover:bg-[#E6EDFA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-[14px] leading-[1.6] text-[#2D3A5F]">
              <p>
                Price Pulse uses transparent rules and arithmetic formulas rather than black-box models:
              </p>
              <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-3 tabular-price">
                <p className="font-semibold text-[#101B3F]">1. Minimum margin floor</p>
                <p>
                  Floor price = ceil(Cost / (1 - MarginFloor)). Current floor is{' '}
                  {marginFloorPct}%. No suggested price ever drops below this rupee floor.
                </p>
              </div>
              <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-3">
                <p className="font-semibold text-[#101B3F]">2. Unit-price and match scoring</p>
                <p>
                  Every listing is normalised per 100 g or 100 ml and scored from 0 to 100 using 70% token overlap + 30% pack compatibility. Listings under {engineSettings.matchThreshold} or missing source/date are excluded from medians.
                </p>
              </div>
              <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-3">
                <p className="font-semibold text-[#101B3F]">3. Rule flags and confidence</p>
                <p>
                  Products priced {engineSettings.overpricedPct}%+ above market median with falling 3-month sales flag Overpriced. Products {engineSettings.underpricedPct}%+ below median with strong sales flag Underpriced. Fewer than 3 verified sellers or dates older than {engineSettings.staleDays} days trigger &ldquo;Don&apos;t change yet&rdquo;.
                </p>
              </div>
            </div>

            <button
              type="button"
              data-action="formula-modal-close"
              onClick={() => setFormulaModalOpen(false)}
              className="mt-5 w-full rounded-[6px] bg-[#2B4FD8] px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-[#2240B5]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Privacy-first Local Storage Notice Modal (No accounts, no email forms, no personal data) */}
      {loginOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3F]/65 p-4"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="login-dialog-title"
                className="font-display text-[24px] font-bold text-[#101B3F]"
              >
                No account needed
              </h2>
              <button
                type="button"
                data-action="login-modal-close-x"
                aria-label="Close local storage dialog"
                onClick={() => setLoginOpen(false)}
                className="rounded-[6px] p-1.5 text-[#101B3F] hover:bg-[#E6EDFA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-[15px] leading-[1.6] text-[#2D3A5F]">
              <p>
                Price Pulse does not create accounts, set cookies, or collect emails or personal data. All pricing data and decisions stay in this browser&apos;s local database.
              </p>
              <p className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3.5 py-2.5 text-[13.5px] text-[#101B3F]">
                Status: {storageStatus.isFallback ? 'Saving is off (in-memory fallback)' : 'Saved locally in this browser (IndexedDB)'}.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-action="login-modal-open-app"
                  onClick={() => {
                    setLoginOpen(false);
                    navigateToAppRoute('overview');
                  }}
                  className="flex-1 rounded-[6px] bg-[#2B4FD8] px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-[#2240B5]"
                >
                  Open workspace app
                </button>
                <button
                  type="button"
                  data-action="login-modal-close"
                  onClick={() => setLoginOpen(false)}
                  className="rounded-[6px] border border-[#D5DEF0] px-4 py-2.5 text-[15px] font-semibold text-[#101B3F]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

