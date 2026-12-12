import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  Minus,
  Search,
  Table as TableIcon,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  ChangeVerdict,
  ComputedProduct,
  DataMode,
  GREENLEAF_SAMPLE_CSV,
  ProductTrend,
  TrendDirection,
  computeProductTrend,
  computeTrendsSummary,
  formatINR,
  formatSignedPct,
} from '../engine';

const COMPARE_PALETTE = [
  '#2B4FD8',
  '#15803D',
  '#C62833',
  '#101B3F',
  '#6D4AFF',
];

function VerdictBadge({ verdict }: { verdict: ChangeVerdict | 'No changes' }) {
  if (verdict === 'Worked') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#15803D] px-2.5 py-0.5 text-[12px] font-bold text-white whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Worked</span>
      </span>
    );
  }
  if (verdict === "Didn't work") {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#C62833] px-2.5 py-0.5 text-[12px] font-bold text-white whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Didn&apos;t work</span>
      </span>
    );
  }
  if (verdict === 'Too early to judge') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#FFC93C] px-2.5 py-0.5 text-[12px] font-bold text-[#101B3F] whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Too early to judge</span>
      </span>
    );
  }
  if (verdict === 'No clear change') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#4B5563] px-2.5 py-0.5 text-[12px] font-bold text-white whitespace-nowrap">
        <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>No clear change</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#E6EDFA] px-2.5 py-0.5 text-[12px] font-semibold text-[#3D4A6B] whitespace-nowrap">
      <span>No changes</span>
    </span>
  );
}

function DirectionBadge({
  direction,
  pct,
}: {
  direction: TrendDirection;
  pct: number;
}) {
  if (direction === 'Rose') {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-[#C62833] tabular-price">
        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Rose {formatSignedPct(pct)}
        </span>
      </span>
    );
  }
  if (direction === 'Fell') {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-[#15803D] tabular-price">
        <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Fell {formatSignedPct(pct)}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-[#101B3F] tabular-price">
      <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        Flat {formatSignedPct(pct)}
      </span>
    </span>
  );
}

function MiniSparkline({ values }: { values: number[] }) {
  if (values.length < 2) {
    return <span className="text-[12px] text-[#3D4A6B]">-</span>;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const W = 84;
  const H = 26;
  const pad = 4;
  const pts = values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (W - pad * 2);
      const y = pad + (H - pad * 2) - ((v - min) / span) * (H - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      data-chart="trend-sparkline"
      role="img"
      aria-label={`Price sparkline from ${formatINR(values[0])} to ${formatINR(values[values.length - 1])}`}
      className="shrink-0"
    >
      <polyline
        points={pts}
        fill="none"
        stroke="#2B4FD8"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {values.map((v, i) => {
        const x = pad + (i / (values.length - 1)) * (W - pad * 2);
        const y = pad + (H - pad * 2) - ((v - min) / span) * (H - pad * 2);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i === values.length - 1 ? 2.6 : 1.6}
            fill="#FFFFFF"
            stroke="#2B4FD8"
            strokeWidth="1.4"
          />
        );
      })}
    </svg>
  );
}

export function PriceTrendsView({
  products,
  onCompareWithSuggested,
  onOpenFormula,
  onLoadSampleCsv,
  dataMode = 'sample',
  uploadedFileName = null,
}: {
  products: ComputedProduct[];
  onCompareWithSuggested: (productId: string) => void;
  onOpenFormula: () => void;
  onLoadSampleCsv: () => void;
  dataMode?: DataMode;
  uploadedFileName?: string | null;
}) {
  const trends = useMemo(() => products.map(computeProductTrend), [products]);
  const trendsWithHistory = useMemo(
    () => trends.filter((t) => t.hasPriceHistory),
    [trends]
  );
  const summary = useMemo(() => computeTrendsSummary(trends), [trends]);

  const [selectorQuery, setSelectorQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.raw.id ?? ''
  );
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(5);
  const [showUnitsAxis, setShowUnitsAxis] = useState<boolean>(false);
  const [mainChartTableView, setMainChartTableView] = useState<boolean>(false);
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(
    null
  );
  const [showAllEvents, setShowAllEvents] = useState<boolean>(false);
  const [expandedCalcs, setExpandedCalcs] = useState<Record<string, boolean>>(
    {}
  );

  // Board filters
  const [boardSearch, setBoardSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [directionFilter, setDirectionFilter] = useState<'all' | TrendDirection>(
    'all'
  );
  const [verdictFilter, setVerdictFilter] = useState<
    'all' | ChangeVerdict | 'too_early_or_unclear' | 'No changes'
  >('all');
  const [boardSort, setBoardSort] = useState<
    'pct_desc' | 'gap_desc' | 'name_asc'
  >('pct_desc');

  // Compare chart state (up to 5 SKUs)
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    products.slice(0, 4).map((p) => p.raw.id)
  );
  const [compareTableView, setCompareTableView] = useState<boolean>(false);

  const mainChartRef = useRef<HTMLDivElement | null>(null);

  const downloadSampleCsv = () => {
    const blob = new Blob([GREENLEAF_SAMPLE_CSV], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'greenleaf-sample-catalogue-with-trends.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (trendsWithHistory.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
            Price trends
          </h1>
          <p className="mt-1 text-[15px] text-[#2D3A5F]">
            Track how your prices and market medians moved over 6 months.
          </p>
        </div>

        <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-8 max-w-2xl space-y-4">
          <TrendingUp className="h-8 w-8 text-[#2B4FD8]" aria-hidden="true" />
          <h2 className="font-display text-[22px] font-extrabold text-[#101B3F]">
            Add monthly price history to see trends
          </h2>
          <p className="text-[15px] leading-[1.6] text-[#2D3A5F]">
            Your uploaded CSV did not include monthly price history columns (Price Month 1 to Price Month 6). Download the sample CSV template or reload GreenLeaf sample data to inspect 6-month price trends.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              data-action="trends-download-sample-csv"
              onClick={downloadSampleCsv}
              className="inline-flex items-center gap-2 rounded-[6px] bg-[#2B4FD8] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#2240B5]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download sample CSV</span>
            </button>
            <button
              type="button"
              data-action="trends-reload-sample"
              onClick={onLoadSampleCsv}
              className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-4 py-2.5 text-[14px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
            >
              Load GreenLeaf sample CSV
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectorFiltered = trends.filter((t) =>
    t.product.raw.name.toLowerCase().includes(selectorQuery.trim().toLowerCase())
  );

  const selectedTrend =
    trends.find((t) => t.product.raw.id === selectedProductId) ?? trends[0];

  const categories = Array.from(new Set(products.map((p) => p.raw.category)));

  const filteredBoard = [...trends]
    .filter((t) => {
      if (
        boardSearch.trim() &&
        !t.product.raw.name
          .toLowerCase()
          .includes(boardSearch.trim().toLowerCase())
      ) {
        return false;
      }
      if (categoryFilter !== 'all' && t.product.raw.category !== categoryFilter) {
        return false;
      }
      if (directionFilter !== 'all' && t.direction !== directionFilter) {
        return false;
      }
      if (verdictFilter !== 'all') {
        if (verdictFilter === 'too_early_or_unclear') {
          return t.events.some(
            (ev) =>
              ev.verdict === 'Too early to judge' ||
              ev.verdict === 'No clear change'
          );
        }
        if (verdictFilter === 'No changes') {
          return t.events.length === 0;
        }
        return t.events.some((ev) => ev.verdict === verdictFilter);
      }
      return true;
    })
    .sort((a, b) => {
      if (boardSort === 'pct_desc') {
        return Math.abs(b.priceChangePct) - Math.abs(a.priceChangePct);
      }
      if (boardSort === 'gap_desc') {
        return Math.abs(b.gapPct) - Math.abs(a.gapPct);
      }
      return a.product.raw.name.localeCompare(b.product.raw.name);
    });

  const eventsToDisplay = showAllEvents
    ? trends.flatMap((t) => t.events)
    : selectedTrend.events;

  // Main Line Graph geometry
  const W = 760;
  const H = 350;
  const padL = 70;
  const padR = showUnitsAxis ? 68 : 34;
  const padT = 32;
  const padB = 72;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const pricesForScale = [
    ...selectedTrend.priceHistory,
    ...selectedTrend.marketMedianHistory,
    ...selectedTrend.marketLowHistory,
    ...selectedTrend.marketHighHistory,
    selectedTrend.product.floorPrice,
  ];
  const minP = Math.floor(Math.min(...pricesForScale) * 0.9);
  const maxP = Math.ceil(Math.max(...pricesForScale) * 1.08);
  const spanP = Math.max(10, maxP - minP);

  const monthCount = selectedTrend.priceHistory.length;
  const xForM = (m: number) =>
    padL + (m / Math.max(1, monthCount - 1)) * plotW;
  const yForPrice = (val: number) =>
    padT + plotH - ((val - minP) / spanP) * plotH;

  const unitsMax = Math.max(
    10,
    Math.ceil(Math.max(...selectedTrend.monthlyUnits) * 1.15)
  );
  const yForUnits = (u: number) => padT + plotH - (u / unitsMax) * plotH;

  const clampedMonthIdx = Math.max(0, Math.min(monthCount - 1, activeMonthIdx));
  const activePriceAtMonth =
    selectedTrend.priceHistory[clampedMonthIdx] ??
    selectedTrend.product.raw.currentPrice;
  const activeMarketAtMonth =
    selectedTrend.marketMedianHistory[clampedMonthIdx] ??
    selectedTrend.product.marketMedian;
  const activeUnitsAtMonth =
    selectedTrend.monthlyUnits[clampedMonthIdx] ??
    selectedTrend.product.raw.weeklyUnits * 4;
  const activeMarginAtMonth =
    activePriceAtMonth > 0
      ? ((activePriceAtMonth - selectedTrend.product.raw.cost) /
          activePriceAtMonth) *
        100
      : 0;

  const hasMarketBand =
    selectedTrend.marketLowHistory.length === monthCount &&
    selectedTrend.marketHighHistory.length === monthCount;

  const bandPolygonPoints = hasMarketBand
    ? [
        ...selectedTrend.marketHighHistory.map(
          (val, m) => `${xForM(m).toFixed(1)},${yForPrice(val).toFixed(1)}`
        ),
        ...selectedTrend.marketLowHistory
          .map((val, m) => `${xForM(m).toFixed(1)},${yForPrice(val).toFixed(1)}`)
          .reverse(),
      ].join(' ')
    : '';

  const mainAriaSummary = `6-month price trend line graph for ${selectedTrend.product.raw.name} from Jun 2026 to Nov 2026. Your price moved from ${formatINR(selectedTrend.firstPrice)} to ${formatINR(selectedTrend.lastPrice)} (${formatSignedPct(selectedTrend.priceChangePct)}), market median moved ${formatSignedPct(selectedTrend.marketChangePct)}, floor price is ${formatINR(selectedTrend.product.floorPrice)}. ${selectedTrend.plainSentence}`;

  // Compare Index Chart setup
  const comparedTrends = trends.filter((t) =>
    compareIds.includes(t.product.raw.id)
  );
  const indexedSeries = comparedTrends.map((t, idx) => {
    const base = t.firstPrice || 1;
    const indices = t.priceHistory.map((p) => (p / base) * 100);
    return {
      trend: t,
      color: COMPARE_PALETTE[idx % COMPARE_PALETTE.length],
      indices,
    };
  });
  const allIndices = indexedSeries.flatMap((s) => s.indices);
  const minIdxVal = Math.floor(Math.min(95, ...(allIndices.length ? allIndices : [95])));
  const maxIdxVal = Math.ceil(Math.max(105, ...(allIndices.length ? allIndices : [105])));
  const spanIdx = Math.max(10, maxIdxVal - minIdxVal);

  const CW = 740;
  const CH = 300;
  const cPadL = 64;
  const cPadR = 165;
  const cPadT = 26;
  const cPadB = 64;
  const cPlotW = CW - cPadL - cPadR;
  const cPlotH = CH - cPadT - cPadB;

  const cxForM = (m: number) => cPadL + (m / 5) * cPlotW;
  const cyForVal = (val: number) =>
    cPadT + cPlotH - ((val - minIdxVal) / spanIdx) * cPlotH;

  const toggleCompareProduct = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  return (
    <div className="space-y-6">
      {/* Header + Honesty Rule Notice */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
            Price trends and change history
          </h1>
          <p className="mt-1 text-[15px] text-[#2D3A5F]">
            {dataMode === 'upload' && uploadedFileName
              ? `Uploaded by owner: ${uploadedFileName}. `
              : 'Sample data (synthetic). '}
            Verdicts describe what happened after a price change; they do not prove the price caused it (season, festivals and stock also move sales).
          </p>
        </div>

        <button
          type="button"
          data-action="trends-open-formula"
          onClick={onOpenFormula}
          className="inline-flex items-center gap-2 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#2B4FD8] hover:border-[#2B4FD8]"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          <span>How this is calculated</span>
        </button>
      </div>

      {/* a) Compact clickable summary strip */}
      <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] px-4 py-3.5 sm:px-5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 text-[14px] text-[#101B3F]">
          <button
            type="button"
            data-action="trends-summary-rose"
            onClick={() =>
              setDirectionFilter((prev) => (prev === 'Rose' ? 'all' : 'Rose'))
            }
            className={`rounded-[6px] px-2 py-0.5 font-bold underline-offset-2 hover:underline ${
              directionFilter === 'Rose'
                ? 'bg-[#C62833] text-white'
                : 'bg-[#F4F7FC] text-[#C62833]'
            }`}
          >
            {summary.roseCount} prices rose
          </button>
          <span>,</span>
          <button
            type="button"
            data-action="trends-summary-fell"
            onClick={() =>
              setDirectionFilter((prev) => (prev === 'Fell' ? 'all' : 'Fell'))
            }
            className={`rounded-[6px] px-2 py-0.5 font-bold underline-offset-2 hover:underline ${
              directionFilter === 'Fell'
                ? 'bg-[#15803D] text-white'
                : 'bg-[#F4F7FC] text-[#15803D]'
            }`}
          >
            {summary.fellCount} fell
          </button>
          <span>,</span>
          <button
            type="button"
            data-action="trends-summary-flat"
            onClick={() =>
              setDirectionFilter((prev) => (prev === 'Flat' ? 'all' : 'Flat'))
            }
            className={`rounded-[6px] px-2 py-0.5 font-bold underline-offset-2 hover:underline ${
              directionFilter === 'Flat'
                ? 'bg-[#101B3F] text-white'
                : 'bg-[#F4F7FC] text-[#101B3F]'
            }`}
          >
            {summary.flatCount} flat
          </button>
          <span className="text-[#3D4A6B]">in 6 months</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[14px] text-[#101B3F]">
          <button
            type="button"
            data-action="trends-summary-worked"
            onClick={() =>
              setVerdictFilter((prev) => (prev === 'Worked' ? 'all' : 'Worked'))
            }
            className={`rounded-[6px] px-2 py-0.5 font-bold underline-offset-2 hover:underline ${
              verdictFilter === 'Worked'
                ? 'bg-[#15803D] text-white'
                : 'bg-[#F4F7FC] text-[#15803D]'
            }`}
          >
            {summary.workedCount} price changes worked
          </button>
          <span>,</span>
          <button
            type="button"
            data-action="trends-summary-didnt-work"
            onClick={() =>
              setVerdictFilter((prev) =>
                prev === "Didn't work" ? 'all' : "Didn't work"
              )
            }
            className={`rounded-[6px] px-2 py-0.5 font-bold underline-offset-2 hover:underline ${
              verdictFilter === "Didn't work"
                ? 'bg-[#C62833] text-white'
                : 'bg-[#F4F7FC] text-[#C62833]'
            }`}
          >
            {summary.didntWorkCount} didn&apos;t
          </button>
          <span>,</span>
          <button
            type="button"
            data-action="trends-summary-unclear"
            onClick={() =>
              setVerdictFilter((prev) =>
                prev === 'too_early_or_unclear' ? 'all' : 'too_early_or_unclear'
              )
            }
            className={`rounded-[6px] px-2 py-0.5 font-bold underline-offset-2 hover:underline ${
              verdictFilter === 'too_early_or_unclear'
                ? 'bg-[#FFC93C] text-[#101B3F]'
                : 'bg-[#F4F7FC] text-[#101B3F]'
            }`}
          >
            {summary.tooEarlyOrUnclearCount} too early or unclear
          </button>
        </div>
      </div>

      {/* b) MAIN LINE GRAPH */}
      <section
        ref={mainChartRef}
        data-tour="trends-main-chart"
        className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          {/* Searchable product selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
            <div>
              <label
                htmlFor="trends-product-search"
                className="block text-[12.5px] font-semibold text-[#3D4A6B]"
              >
                Filter product list
              </label>
              <div className="relative mt-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D4A6B]"
                  aria-hidden="true"
                />
                <input
                  id="trends-product-search"
                  type="search"
                  value={selectorQuery}
                  onChange={(e) => {
                    const q = e.target.value;
                    setSelectorQuery(q);
                    const first = trends.find((t) =>
                      t.product.raw.name.toLowerCase().includes(q.trim().toLowerCase())
                    );
                    if (first) setSelectedProductId(first.product.raw.id);
                  }}
                  placeholder="Type to find product..."
                  className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] py-2 pl-8 pr-3 text-[13.5px] text-[#101B3F]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="trends-product-select"
                className="block text-[12.5px] font-semibold text-[#3D4A6B]"
              >
                Selected product (6-month graph)
              </label>
              <select
                id="trends-product-select"
                value={selectedTrend.product.raw.id}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  setHighlightedEventId(null);
                }}
                className="mt-1 w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 text-[14px] font-semibold text-[#101B3F]"
              >
                {(selectorFiltered.length > 0 ? selectorFiltered : trends).map(
                  (t) => (
                    <option key={t.product.raw.id} value={t.product.raw.id}>
                      {t.product.raw.name} ({formatSignedPct(t.priceChangePct)})
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-action="trends-toggle-units-axis"
              aria-pressed={showUnitsAxis}
              onClick={() => setShowUnitsAxis((prev) => !prev)}
              className={`rounded-[6px] px-3 py-2 text-[13px] font-semibold ${
                showUnitsAxis
                  ? 'bg-[#15803D] text-white'
                  : 'border border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F] hover:border-[#2B4FD8]'
              }`}
            >
              {showUnitsAxis ? 'Hide units sold' : 'Show units sold'}
            </button>

            <button
              type="button"
              data-action="trends-main-table-toggle"
              aria-pressed={mainChartTableView}
              onClick={() => setMainChartTableView((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-2 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
            >
              <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{mainChartTableView ? 'View chart' : 'View as table'}</span>
            </button>
          </div>
        </div>

        {/* Comparison badge + live month inspection bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] px-4 py-2.5 text-[13px] tabular-price">
          <div className="font-semibold text-[#101B3F]">
            {selectedTrend.comparisonText}{' '}
            <span className="text-[#3D4A6B]">
              (Gap: {formatSignedPct(selectedTrend.gapPct)})
            </span>
          </div>
          <div className="text-[#2D3A5F]">
            <strong>{selectedTrend.monthLabels[clampedMonthIdx]}:</strong> Your
            price {formatINR(activePriceAtMonth)} · Market median{' '}
            {formatINR(activeMarketAtMonth)} · Units {activeUnitsAtMonth} ·
            Margin {activeMarginAtMonth.toFixed(1)}%
          </div>
        </div>

        {mainChartTableView ? (
          <div className="overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
            <table className="w-full min-w-[560px] text-left text-[14px] tabular-price">
              <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Month</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Your price</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Market median</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Units sold</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Margin (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DEF0]">
                {selectedTrend.priceHistory.map((pr, m) => {
                  const mm =
                    selectedTrend.marketMedianHistory[m] ??
                    selectedTrend.product.marketMedian;
                  const u = selectedTrend.monthlyUnits[m] ?? 0;
                  const marg =
                    pr > 0 ? ((pr - selectedTrend.product.raw.cost) / pr) * 100 : 0;
                  return (
                    <tr key={selectedTrend.monthLabels[m]}>
                      <td className="px-3.5 py-2.5 font-semibold text-[#101B3F]">
                        {selectedTrend.monthLabels[m]}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold text-[#2B4FD8] whitespace-nowrap">
                        {formatINR(pr)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">{formatINR(mm)}</td>
                      <td className="px-3.5 py-2.5 text-right">{u}</td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">{marg.toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div>
            <div
              tabIndex={0}
              aria-label={`Interactive chart controls for ${selectedTrend.product.raw.name}. Use Left and Right arrow keys to inspect each month.`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setActiveMonthIdx((prev) => Math.max(0, prev - 1));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setActiveMonthIdx((prev) =>
                    Math.min(monthCount - 1, prev + 1)
                  );
                }
              }}
              className="rounded-[12px] border border-[#D5DEF0] bg-[#FFFFFF] p-2 focus:outline-2 focus:outline-[#2B4FD8]"
            >
              <svg
                viewBox={`0 0 ${W} ${H}`}
                data-chart="trends-main"
                className="w-full h-auto"
                role="img"
                aria-label={mainAriaSummary}
              >
                <defs>
                  <marker
                    id="pp-axis-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L0,6 L7,3 z" fill="#101B3F" />
                  </marker>
                </defs>

                {/* Horizontal & Vertical light grey grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + plotH - t * plotH;
                  const val = Math.round(minP + t * spanP);
                  return (
                    <g key={`h-${t}`}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={W - padR}
                        y2={y}
                        stroke="#E2E8F0"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill="#3D4A6B"
                        fontSize="12"
                      >
                        ₹{val}
                      </text>
                    </g>
                  );
                })}

                {selectedTrend.monthShortLabels.map((mLabel, m) => {
                  const x = xForM(m);
                  return (
                    <g key={`v-${mLabel}`}>
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={padT + plotH}
                        stroke="#E2E8F0"
                        strokeWidth="1"
                      />
                      <text
                        x={x}
                        y={padT + plotH + 18}
                        textAnchor="end"
                        transform={`rotate(-42 ${x} ${padT + plotH + 18})`}
                        fill="#101B3F"
                        fontSize="12"
                        fontWeight={m === clampedMonthIdx ? '700' : '500'}
                      >
                        {mLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Right axis labels if Units Sold enabled */}
                {showUnitsAxis &&
                  [0, 0.5, 1].map((t) => {
                    const y = padT + plotH - t * plotH;
                    const uVal = Math.round(t * unitsMax);
                    return (
                      <text
                        key={`u-${t}`}
                        x={W - padR + 8}
                        y={y + 4}
                        textAnchor="start"
                        fill="#15803D"
                        fontSize="12"
                        fontWeight="600"
                      >
                        {uVal} u
                      </text>
                    );
                  })}

                {/* Y Axis title */}
                <text
                  x={16}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 16 ${padT + plotH / 2})`}
                  fill="#101B3F"
                  fontSize="12"
                  fontWeight="700"
                >
                  Price (₹)
                </text>

                {/* Shaded Market Low-High Band */}
                {hasMarketBand && (
                  <polygon
                    points={bandPolygonPoints}
                    fill="#2B4FD8"
                    fillOpacity="0.09"
                  />
                )}

                {/* Dark Ink Axes with Arrowheads */}
                <line
                  x1={padL}
                  y1={padT + plotH}
                  x2={padL}
                  y2={padT - 12}
                  stroke="#101B3F"
                  strokeWidth="2"
                  markerEnd="url(#pp-axis-arrow)"
                />
                <line
                  x1={padL}
                  y1={padT + plotH}
                  x2={W - padR + 12}
                  y2={padT + plotH}
                  stroke="#101B3F"
                  strokeWidth="2"
                  markerEnd="url(#pp-axis-arrow)"
                />

                {/* Margin Floor Dashed Signal Red Line */}
                <line
                  x1={padL}
                  y1={yForPrice(selectedTrend.product.floorPrice)}
                  x2={W - padR}
                  y2={yForPrice(selectedTrend.product.floorPrice)}
                  stroke="#C62833"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <text
                  x={W - padR - 4}
                  y={yForPrice(selectedTrend.product.floorPrice) - 6}
                  textAnchor="end"
                  fill="#C62833"
                  fontSize="12"
                  fontWeight="700"
                >
                  Floor {formatINR(selectedTrend.product.floorPrice)}
                </text>

                {/* Market Median Dashed Ink Line */}
                {selectedTrend.marketMedianHistory.length >= 2 && (
                  <>
                    <polyline
                      points={selectedTrend.marketMedianHistory
                        .map(
                          (val, m) =>
                            `${xForM(m).toFixed(1)},${yForPrice(val).toFixed(1)}`
                        )
                        .join(' ')}
                      fill="none"
                      stroke="#101B3F"
                      strokeWidth="2.4"
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {selectedTrend.marketMedianHistory.map((val, m) => (
                      <circle
                        key={`mm-${m}`}
                        cx={xForM(m)}
                        cy={yForPrice(val)}
                        r="3.5"
                        fill="#FFFFFF"
                        stroke="#101B3F"
                        strokeWidth="2"
                      />
                    ))}
                  </>
                )}

                {/* Optional Units Sold Secondary Thin Line */}
                {showUnitsAxis && (
                  <>
                    <polyline
                      points={selectedTrend.monthlyUnits
                        .map(
                          (u, m) =>
                            `${xForM(m).toFixed(1)},${yForUnits(u).toFixed(1)}`
                        )
                        .join(' ')}
                      fill="none"
                      stroke="#15803D"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {selectedTrend.monthlyUnits.map((u, m) => (
                      <circle
                        key={`un-${m}`}
                        cx={xForM(m)}
                        cy={yForUnits(u)}
                        r="3"
                        fill="#15803D"
                      />
                    ))}
                  </>
                )}

                {/* Your Price Thick Cobalt Line */}
                <polyline
                  points={selectedTrend.priceHistory
                    .map(
                      (val, m) =>
                        `${xForM(m).toFixed(1)},${yForPrice(val).toFixed(1)}`
                    )
                    .join(' ')}
                  fill="none"
                  stroke="#2B4FD8"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Active month guide line */}
                <line
                  x1={xForM(clampedMonthIdx)}
                  y1={padT}
                  x2={xForM(clampedMonthIdx)}
                  y2={padT + plotH}
                  stroke="#2B4FD8"
                  strokeOpacity="0.25"
                  strokeWidth="2"
                />

                {/* Your Price Circle Markers + Price Change Yellow Diamonds */}
                {selectedTrend.priceHistory.map((val, m) => {
                  const x = xForM(m);
                  const y = yForPrice(val);
                  const eventHere = selectedTrend.events.find(
                    (ev) => ev.monthIndex === m
                  );
                  const isFocused = m === clampedMonthIdx;
                  return (
                    <g key={`pt-${m}`}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isFocused ? 8 : 6.5}
                        fill="#FFFFFF"
                        stroke="#2B4FD8"
                        strokeWidth={isFocused ? 3.5 : 3}
                        className="cursor-pointer"
                        onMouseEnter={() => setActiveMonthIdx(m)}
                        onClick={() => {
                          setActiveMonthIdx(m);
                          if (eventHere) setHighlightedEventId(eventHere.id);
                        }}
                      />

                      {eventHere && (
                        <g
                          className="cursor-pointer"
                          onClick={() => {
                            setActiveMonthIdx(m);
                            setHighlightedEventId(eventHere.id);
                          }}
                        >
                          <polygon
                            points={`${x},${y - 11} ${x + 11},${y} ${x},${y + 11} ${x - 11},${y}`}
                            fill="#FFC93C"
                            stroke="#101B3F"
                            strokeWidth="2"
                          />
                          <rect
                            x={x - 26}
                            y={y - 32}
                            width="52"
                            height="18"
                            rx="4"
                            fill="#FFC93C"
                            stroke="#101B3F"
                            strokeWidth="1"
                          />
                          <text
                            x={x}
                            y={y - 19}
                            textAnchor="middle"
                            fill="#101B3F"
                            fontSize="12"
                            fontWeight="700"
                          >
                            {eventHere.priceDeltaPct >= 0 ? '+' : ''}
                            {Math.round(eventHere.priceDeltaPct)}%
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Chart Legend + Keyboard month buttons for 360px touch usability */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-[#2D3A5F]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 rounded-full border-[2.5px] border-[#2B4FD8] bg-[#FFFFFF]"
                    aria-hidden="true"
                  />
                  Your price
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0.5 w-4 border-t-2 border-dashed border-[#101B3F]"
                    aria-hidden="true"
                  />
                  Market median
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-3 w-3 rotate-45 border border-[#101B3F] bg-[#FFC93C]"
                    aria-hidden="true"
                  />
                  Price change (click to inspect)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0.5 w-4 border-t-2 border-dashed border-[#C62833]"
                    aria-hidden="true"
                  />
                  Margin floor
                </span>
                {showUnitsAxis && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-0.5 w-4 bg-[#15803D]"
                      aria-hidden="true"
                    />
                    Units sold (right axis)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {selectedTrend.monthShortLabels.map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    data-action={`trends-month-chip-${idx}`}
                    onClick={() => setActiveMonthIdx(idx)}
                    aria-pressed={idx === clampedMonthIdx}
                    className={`rounded-[6px] px-2 py-1 text-[12px] font-semibold ${
                      idx === clampedMonthIdx
                        ? 'bg-[#101B3F] text-white'
                        : 'border border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Plain generated sentence below chart */}
        <p className="rounded-[10px] border border-[#D5DEF0] bg-[#E6EDFA]/60 px-4 py-3 text-[14.5px] font-medium text-[#101B3F]">
          {selectedTrend.plainSentence}
        </p>
      </section>

      {/* c) "Did it work?" list */}
      <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
              Did it work? Price change verdicts
            </h2>
            <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
              Compares monthly gross profit before vs after each change (verdicts describe what happened after a change, not proof of cause).
            </p>
          </div>

          <button
            type="button"
            data-action="trends-toggle-all-events"
            aria-pressed={showAllEvents}
            onClick={() => setShowAllEvents((prev) => !prev)}
            className={`rounded-[6px] px-3.5 py-2 text-[13px] font-semibold ${
              showAllEvents
                ? 'bg-[#101B3F] text-white'
                : 'border border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F] hover:border-[#2B4FD8]'
            }`}
          >
            {showAllEvents ? 'Showing all products' : 'Show all products'}
          </button>
        </div>

        {eventsToDisplay.length === 0 ? (
          <div className="rounded-[12px] border border-[#D5DEF0] bg-[#F4F7FC] p-4 text-[14px] text-[#2D3A5F] flex flex-wrap items-center justify-between gap-3">
            <span>
              No price changes were recorded for {selectedTrend.product.raw.name} during Jun–Nov 2026.
            </span>
            <button
              type="button"
              data-action="trends-compare-suggested-empty"
              onClick={() => onCompareWithSuggested(selectedTrend.product.raw.id)}
              className="font-semibold text-[#2B4FD8] hover:underline"
            >
              Compare with suggested price →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#D5DEF0]">
            {eventsToDisplay.map((ev) => {
              const isHighlighted = highlightedEventId === ev.id;
              const isCalcOpen = Boolean(expandedCalcs[ev.id]);
              return (
                <div
                  key={ev.id}
                  className={`py-4 first:pt-2 last:pb-1 space-y-2.5 ${
                    isHighlighted ? 'bg-[#FFC93C]/15 -mx-3 px-3 rounded-[10px]' : ''
                  }`}
                >
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15.5px] font-bold text-[#101B3F]">
                          {ev.monthLabel} · {ev.productName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#3D4A6B] tabular-price">
                        Price {formatINR(ev.pBefore)} → {formatINR(ev.pAfter)} (
                        {formatSignedPct(ev.priceDeltaPct)})
                      </p>
                    </div>

                    <div className="lg:col-span-4 flex flex-wrap gap-4 text-[13px] tabular-price">
                      <div>
                        <p className="text-[#3D4A6B]">Units / month</p>
                        <p className="font-semibold text-[#101B3F]">
                          {ev.unitsBefore.toFixed(1)} → {ev.unitsAfter.toFixed(1)} (
                          {formatSignedPct(ev.unitsDeltaPct)})
                        </p>
                      </div>
                      <div>
                        <p className="text-[#3D4A6B]">Monthly gross profit</p>
                        <p className="font-semibold text-[#101B3F]">
                          {formatINR(ev.profitBefore)} → {formatINR(ev.profitAfter)}
                        </p>
                      </div>
                    </div>

                    <div className="lg:col-span-4 flex flex-wrap items-center lg:justify-end gap-2">
                      <VerdictBadge verdict={ev.verdict} />
                      <button
                        type="button"
                        data-action={`trends-show-calc-${ev.id}`}
                        aria-expanded={isCalcOpen}
                        onClick={() =>
                          setExpandedCalcs((prev) => ({
                            ...prev,
                            [ev.id]: !prev[ev.id],
                          }))
                        }
                        className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1 text-[12.5px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
                      >
                        {isCalcOpen ? 'Hide calculation' : 'Show calculation'}
                      </button>
                      <button
                        type="button"
                        data-action={`trends-compare-suggested-${ev.id}`}
                        onClick={() => onCompareWithSuggested(ev.productId)}
                        className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-2.5 py-1 text-[12.5px] font-semibold text-[#2B4FD8] hover:border-[#2B4FD8]"
                      >
                        Compare with suggested price
                      </button>
                    </div>
                  </div>

                  {isCalcOpen && (
                    <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3.5 py-2.5 text-[13px] text-[#101B3F] tabular-price">
                      {ev.calculationString}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* d) Price movement board */}
      <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
              Price movement board ({filteredBoard.length} of {trends.length} products)
            </h2>
            <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
              Compare 6-month price moves against market medians and open any SKU in the main chart.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <label htmlFor="board-search" className="sr-only">
              Search board products
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3D4A6B]"
              aria-hidden="true"
            />
            <input
              id="board-search"
              type="search"
              value={boardSearch}
              onChange={(e) => setBoardSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] py-2 pl-8 pr-3 text-[13px] text-[#101B3F]"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#101B3F]"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by price direction"
            value={directionFilter}
            onChange={(e) =>
              setDirectionFilter(e.target.value as 'all' | TrendDirection)
            }
            className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#101B3F]"
          >
            <option value="all">All directions</option>
            <option value="Rose">Rose</option>
            <option value="Fell">Fell</option>
            <option value="Flat">Flat</option>
          </select>

          <select
            aria-label="Filter by latest verdict"
            value={verdictFilter}
            onChange={(e) =>
              setVerdictFilter(
                e.target.value as
                  | 'all'
                  | ChangeVerdict
                  | 'too_early_or_unclear'
                  | 'No changes'
              )
            }
            className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#101B3F]"
          >
            <option value="all">All verdicts</option>
            <option value="Worked">Worked</option>
            <option value="Didn't work">Didn&apos;t work</option>
            <option value="No clear change">No clear change</option>
            <option value="Too early to judge">Too early to judge</option>
            <option value="too_early_or_unclear">Too early or unclear</option>
            <option value="No changes">No changes</option>
          </select>

          <select
            aria-label="Sort movement board"
            value={boardSort}
            onChange={(e) =>
              setBoardSort(
                e.target.value as 'pct_desc' | 'gap_desc' | 'name_asc'
              )
            }
            className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 text-[13px] text-[#101B3F]"
          >
            <option value="pct_desc">Sort: Largest price move</option>
            <option value="gap_desc">Sort: Largest market gap</option>
            <option value="name_asc">Sort: Product name A–Z</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full min-w-[880px] text-left text-[14px] tabular-price">
            <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Product</th>
                <th className="px-3.5 py-2.5 font-semibold">6-mo line</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">First → Last</th>
                <th className="px-3.5 py-2.5 font-semibold">Your move</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Market move</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Gap to market</th>
                <th className="px-3.5 py-2.5 font-semibold">Latest verdict</th>
                <th className="px-3.5 py-2.5 font-semibold">Chart</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              {filteredBoard.map((t) => (
                <tr
                  key={t.product.raw.id}
                  className={
                    t.product.raw.id === selectedTrend.product.raw.id
                      ? 'bg-[#F4F7FC]'
                      : 'hover:bg-[#F4F7FC]/60'
                  }
                >
                  <td className="px-3.5 py-3">
                    <span className="block font-semibold text-[#101B3F]">
                      {t.product.raw.name}
                    </span>
                    <span className="text-[12px] text-[#3D4A6B]">
                      {t.product.raw.category}
                    </span>
                  </td>
                  <td className="px-3.5 py-3">
                    <MiniSparkline values={t.priceHistory} />
                  </td>
                  <td className="px-3.5 py-3 text-right font-medium text-[#101B3F] whitespace-nowrap">
                    {formatINR(t.firstPrice)} → {formatINR(t.lastPrice)}
                  </td>
                  <td className="px-3.5 py-3">
                    <DirectionBadge
                      direction={t.direction}
                      pct={t.priceChangePct}
                    />
                  </td>
                  <td className="px-3.5 py-3 text-right text-[#2D3A5F] whitespace-nowrap">
                    {formatSignedPct(t.marketChangePct)}
                  </td>
                  <td className="px-3.5 py-3 text-right font-semibold text-[#101B3F] whitespace-nowrap">
                    {formatSignedPct(t.gapPct, 1).replace('%', ' pts')}
                  </td>
                  <td className="px-3.5 py-3">
                    <VerdictBadge verdict={t.latestVerdict} />
                  </td>
                  <td className="px-3.5 py-3">
                    <button
                      type="button"
                      data-action={`trends-open-chart-${t.product.raw.id}`}
                      onClick={() => {
                        setSelectedProductId(t.product.raw.id);
                        setHighlightedEventId(null);
                        mainChartRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }}
                      className="font-semibold text-[#2B4FD8] hover:underline whitespace-nowrap"
                    >
                      Open chart
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* e) Compare chart: Price index (first month = 100) */}
      <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
              Compare price index (first month = 100)
            </h2>
            <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
              Select up to 5 products to compare relative percentage changes on a normalised index starting at 100 in Jun 2026.
            </p>
          </div>

          <button
            type="button"
            data-action="trends-compare-table-toggle"
            aria-pressed={compareTableView}
            onClick={() => setCompareTableView((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
          >
            <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{compareTableView ? 'View chart' : 'View as table'}</span>
          </button>
        </div>

        {/* Multi-select chips (up to 5) */}
        <div className="flex flex-wrap gap-1.5">
          {trends.map((t) => {
            const activeIdx = compareIds.indexOf(t.product.raw.id);
            const isSelected = activeIdx !== -1;
            const color = isSelected
              ? COMPARE_PALETTE[activeIdx % COMPARE_PALETTE.length]
              : undefined;
            return (
              <button
                key={t.product.raw.id}
                type="button"
                data-action={`trends-compare-pick-${t.product.raw.id}`}
                aria-pressed={isSelected}
                onClick={() => toggleCompareProduct(t.product.raw.id)}
                className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[12.5px] font-semibold border transition-colors ${
                  isSelected
                    ? 'bg-[#101B3F] text-white border-[#101B3F]'
                    : 'bg-[#F4F7FC] text-[#101B3F] border-[#D5DEF0] hover:border-[#2B4FD8]'
                }`}
              >
                {color && (
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                )}
                <span>{t.product.raw.name}</span>
              </button>
            );
          })}
        </div>

        {compareTableView ? (
          <div className="overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
            <table className="w-full min-w-[640px] text-left text-[14px] tabular-price">
              <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                <tr>
                  <th className="px-3.5 py-2 font-semibold">Product</th>
                  {HISTORY_MONTH_SHORT_READOUT.map((m) => (
                    <th key={m} className="px-3.5 py-2 text-right font-semibold">
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DEF0]">
                {indexedSeries.map((s) => (
                  <tr key={s.trend.product.raw.id}>
                    <td className="px-3.5 py-2 font-semibold text-[#101B3F]">
                      {s.trend.product.raw.name}
                    </td>
                    {s.indices.map((val, i) => (
                      <td key={i} className="px-3.5 py-2 text-right">
                        {val.toFixed(1)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[12px] border border-[#D5DEF0] bg-[#FFFFFF] p-2">
            <svg
              viewBox={`0 0 ${CW} ${CH}`}
              data-chart="trends-compare"
              className="w-full min-w-[540px] h-auto"
              role="img"
              aria-label={`Price index comparison chart (first month = 100) for ${comparedTrends.map((t) => t.product.raw.name).join(', ')}.`}
            >
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = cPadT + cPlotH - t * cPlotH;
                const val = (minIdxVal + t * spanIdx).toFixed(0);
                return (
                  <g key={`ch-${t}`}>
                    <line
                      x1={cPadL}
                      y1={y}
                      x2={CW - cPadR}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={cPadL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#3D4A6B"
                      fontSize="12"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Baseline 100 dashed */}
              <line
                x1={cPadL}
                y1={cyForVal(100)}
                x2={CW - cPadR}
                y2={cyForVal(100)}
                stroke="#101B3F"
                strokeOpacity="0.35"
                strokeDasharray="4 4"
              />

              {HISTORY_MONTH_SHORT_READOUT.map((mLabel, m) => {
                const x = cxForM(m);
                return (
                  <g key={`cv-${mLabel}`}>
                    <line
                      x1={x}
                      y1={cPadT}
                      x2={x}
                      y2={cPadT + cPlotH}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y={cPadT + cPlotH + 16}
                      textAnchor="end"
                      transform={`rotate(-40 ${x} ${cPadT + cPlotH + 16})`}
                      fill="#101B3F"
                      fontSize="12"
                    >
                      {mLabel}
                    </text>
                  </g>
                );
              })}

              {/* Axes with arrowheads */}
              <line
                x1={cPadL}
                y1={cPadT + cPlotH}
                x2={cPadL}
                y2={cPadT - 10}
                stroke="#101B3F"
                strokeWidth="2"
                markerEnd="url(#pp-axis-arrow)"
              />
              <line
                x1={cPadL}
                y1={cPadT + cPlotH}
                x2={CW - cPadR + 10}
                y2={cPadT + cPlotH}
                stroke="#101B3F"
                strokeWidth="2"
                markerEnd="url(#pp-axis-arrow)"
              />
              <text
                x={16}
                y={cPadT + cPlotH / 2}
                textAnchor="middle"
                transform={`rotate(-90 16 ${cPadT + cPlotH / 2})`}
                fill="#101B3F"
                fontSize="12"
                fontWeight="700"
              >
                Index (Jun = 100)
              </text>

              {indexedSeries.map((series, sIdx) => {
                const lastY = cyForVal(series.indices[series.indices.length - 1]);
                const shortName =
                  series.trend.product.raw.name.split('(')[0].trim().slice(0, 18);
                return (
                  <g key={series.trend.product.raw.id}>
                    <polyline
                      points={series.indices
                        .map(
                          (val, m) =>
                            `${cxForM(m).toFixed(1)},${cyForVal(val).toFixed(1)}`
                        )
                        .join(' ')}
                      fill="none"
                      stroke={series.color}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {series.indices.map((val, m) => (
                      <circle
                        key={m}
                        cx={cxForM(m)}
                        cy={cyForVal(val)}
                        r="4.5"
                        fill="#FFFFFF"
                        stroke={series.color}
                        strokeWidth="2.5"
                      />
                    ))}
                    <text
                      x={CW - cPadR + 8}
                      y={lastY + (sIdx % 2 === 0 ? -2 : 10)}
                      fill={series.color}
                      fontSize="12"
                      fontWeight="700"
                    >
                      {shortName} ({series.indices[series.indices.length - 1].toFixed(0)})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>
    </div>
  );
}

const HISTORY_MONTH_SHORT_READOUT = [
  'Jun 26',
  'Jul 26',
  'Aug 26',
  'Sep 26',
  'Oct 26',
  'Nov 26',
];
