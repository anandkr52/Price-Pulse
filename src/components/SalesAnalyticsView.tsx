import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, Table as TableIcon, TrendingUp } from 'lucide-react';
import {
  ComputedProduct,
  DataMode,
  ProductProjection,
  computePortfolioProjections,
  formatINR,
  formatSignedINR,
} from '../engine';

function ProjectionLineChart({
  projection,
}: {
  projection: ProductProjection;
}) {
  const [viewTable, setViewTable] = useState(false);

  const [u1, u2, u3] = projection.lastThreeMonths;
  const hasUplift = projection.festivalUpliftPct !== 0;

  const points = [
    { label: 'Month 1 (actual)', value: u1, isProjected: false },
    { label: 'Month 2 (actual)', value: u2, isProjected: false },
    { label: 'Month 3 (actual)', value: u3, isProjected: false },
    {
      label: 'Next mo (simulated)',
      value: projection.projectedUnits,
      isProjected: true,
    },
  ];

  const allVals = [
    ...points.map((pt) => pt.value),
    projection.bandLow,
    projection.bandHigh,
    ...(hasUplift
      ? [projection.upliftBandLow, projection.upliftProjectedUnits, projection.upliftBandHigh]
      : []),
    projection.stockOnHand,
  ];
  const minVal = 0;
  const maxVal = Math.max(10, Math.ceil(Math.max(...allVals) * 1.15));

  const W = 680;
  const H = 290;
  const padL = 56;
  const padR = 32;
  const padT = 26;
  const padB = 48;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xForIdx = (idx: number) => padL + (idx / 3) * plotW;
  const yForVal = (val: number) =>
    padT + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

  const x0 = xForIdx(0);
  const x1 = xForIdx(1);
  const x2 = xForIdx(2);
  const x3 = xForIdx(3);

  const yU1 = yForVal(u1);
  const yU2 = yForVal(u2);
  const yU3 = yForVal(u3);
  const yProj = yForVal(projection.projectedUnits);
  const yBandLow = yForVal(projection.bandLow);
  const yBandHigh = yForVal(projection.bandHigh);
  const yStock = yForVal(projection.stockOnHand);

  const yUpliftProj = yForVal(projection.upliftProjectedUnits);

  const ariaSummary = `Demand trend line chart for ${projection.product.raw.name}. Actual 3 months: ${u1}, ${u2}, ${u3} units. Baseline simulated next month: ${projection.projectedUnits.toFixed(1)} units with shaded band ${projection.bandLow.toFixed(1)} to ${projection.bandHigh.toFixed(1)} units. Confidence ${projection.confidenceLabel}.`;

  return (
    <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
            Demand trend and next-month range: {projection.product.raw.name}
          </h3>
          <p className="mt-1 text-[13px] text-[#3D4A6B]">
            3 actual monthly points and 1 simulated projection with shaded band (±max(stdDev of changes, 10% of projected)).
          </p>
        </div>

        <button
          type="button"
          data-action="sales-toggle-chart-table"
          onClick={() => setViewTable((prev) => !prev)}
          aria-pressed={viewTable}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
        >
          <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{viewTable ? 'View chart' : 'View as table'}</span>
        </button>
      </div>

      {viewTable ? (
        <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full text-left text-[14px] tabular-price">
            <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
              <tr>
                <th className="px-3.5 py-2 font-semibold">Period</th>
                <th className="px-3.5 py-2 text-right font-semibold">Units</th>
                <th className="px-3.5 py-2 font-semibold">Band / Stock note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              <tr>
                <td className="px-3.5 py-2 font-semibold">Month 1 (actual)</td>
                <td className="px-3.5 py-2 text-right">{u1}</td>
                <td className="px-3.5 py-2 text-[#3D4A6B]">Baseline month</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2 font-semibold">Month 2 (actual)</td>
                <td className="px-3.5 py-2 text-right">{u2}</td>
                <td className="px-3.5 py-2 text-[#3D4A6B]">
                  Change {u2 - u1 >= 0 ? '+' : ''}
                  {u2 - u1}
                </td>
              </tr>
              <tr>
                <td className="px-3.5 py-2 font-semibold">Month 3 (actual)</td>
                <td className="px-3.5 py-2 text-right">{u3}</td>
                <td className="px-3.5 py-2 text-[#3D4A6B]">
                  Change {u3 - u2 >= 0 ? '+' : ''}
                  {u3 - u2} · Stock: {projection.stockOnHand}
                </td>
              </tr>
              <tr>
                <td className="px-3.5 py-2 font-semibold">Next month (simulated)</td>
                <td className="px-3.5 py-2 text-right font-bold text-[#2B4FD8]">
                  {projection.projectedUnits.toFixed(1)}
                </td>
                <td className="px-3.5 py-2 text-[#2D3A5F]">
                  Band: {projection.bandLow.toFixed(1)} – {projection.bandHigh.toFixed(1)}
                </td>
              </tr>
              {hasUplift && (
                <tr>
                  <td className="px-3.5 py-2 font-semibold">
                    With your {projection.festivalUpliftPct > 0 ? '+' : ''}
                    {projection.festivalUpliftPct}% uplift assumption
                  </td>
                  <td className="px-3.5 py-2 text-right font-bold text-[#101B3F]">
                    {projection.upliftProjectedUnits.toFixed(1)}
                  </td>
                  <td className="px-3.5 py-2 text-[#2D3A5F]">
                    Your assumption, not a forecast
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4">
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              data-chart="sales-projection"
              className="w-full min-w-[480px] h-auto"
              role="img"
              aria-label={ariaSummary}
            >
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + plotH - t * plotH;
                const val = Math.round(minVal + t * (maxVal - minVal));
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke="#E6EDFA"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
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

              {/* Stock on hand reference line */}
              <line
                x1={padL}
                y1={yStock}
                x2={W - padR}
                y2={yStock}
                stroke={projection.stockMayRunOut ? '#C62833' : '#15803D'}
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              <text
                x={padL + 6}
                y={Math.max(padT + 12, yStock - 6)}
                fill={projection.stockMayRunOut ? '#C62833' : '#15803D'}
                fontSize="12"
                fontWeight="700"
              >
                Stock on hand: {projection.stockOnHand} units
              </text>

              {/* Shaded projection uncertainty band from Month 3 to Next Month */}
              <polygon
                points={`${x2},${yU3} ${x3},${yBandHigh} ${x3},${yBandLow}`}
                fill="#2B4FD8"
                fillOpacity="0.16"
              />
              <line
                x1={x3}
                y1={yBandLow}
                x2={x3}
                y2={yBandHigh}
                stroke="#2B4FD8"
                strokeWidth="2"
                strokeOpacity="0.55"
              />

              {/* Actual 3-month solid line */}
              <polyline
                points={`${x0},${yU1} ${x1},${yU2} ${x2},${yU3}`}
                fill="none"
                stroke="#101B3F"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Projected dashed connector */}
              <line
                x1={x2}
                y1={yU3}
                x2={x3}
                y2={yProj}
                stroke="#2B4FD8"
                strokeWidth="3"
                strokeDasharray="6 4"
              />

              {/* Optional festival uplift marker (separate dashed line) */}
              {hasUplift && (
                <>
                  <line
                    x1={x2}
                    y1={yU3}
                    x2={x3}
                    y2={yUpliftProj}
                    stroke="#101B3F"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                  />
                  <polygon
                    points={`${x3},${yUpliftProj - 7} ${x3 + 7},${yUpliftProj} ${x3},${yUpliftProj + 7} ${x3 - 7},${yUpliftProj}`}
                    fill="#FFC93C"
                    stroke="#101B3F"
                    strokeWidth="2"
                  />
                  <text
                    x={x3 - 10}
                    y={yUpliftProj - 10}
                    textAnchor="end"
                    fill="#101B3F"
                    fontSize="12"
                    fontWeight="700"
                  >
                    Uplift: {projection.upliftProjectedUnits.toFixed(0)}
                  </text>
                </>
              )}

              {/* Actual data points */}
              {[
                { x: x0, y: yU1, val: u1, label: 'Month 1' },
                { x: x1, y: yU2, val: u2, label: 'Month 2' },
                { x: x2, y: yU3, val: u3, label: 'Month 3' },
              ].map((pt) => (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5.5"
                    fill="#101B3F"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 11}
                    textAnchor="middle"
                    fill="#101B3F"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {pt.val}
                  </text>
                  <text
                    x={pt.x}
                    y={H - 16}
                    textAnchor="middle"
                    fill="#3D4A6B"
                    fontSize="12"
                    fontWeight="600"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}

              {/* Projected point (Yellow diamond with Ink outline) */}
              <polygon
                points={`${x3},${yProj - 8} ${x3 + 8},${yProj} ${x3},${yProj + 8} ${x3 - 8},${yProj}`}
                fill="#FFC93C"
                stroke="#101B3F"
                strokeWidth="2"
              />
              <text
                x={x3 - 12}
                y={yProj + 4}
                textAnchor="end"
                fill="#2B4FD8"
                fontSize="12"
                fontWeight="700"
              >
                {projection.projectedUnits.toFixed(0)} units
              </text>
              <text
                x={x3}
                y={yBandHigh - 6}
                textAnchor="middle"
                fill="#2B4FD8"
                fontSize="12"
                fontWeight="700"
              >
                High {projection.bandHigh.toFixed(0)}
              </text>
              <text
                x={x3}
                y={Math.min(H - 32, yBandLow + 14)}
                textAnchor="middle"
                fill="#2B4FD8"
                fontSize="12"
                fontWeight="700"
              >
                Low {projection.bandLow.toFixed(0)}
              </text>
              <text
                x={x3}
                y={H - 16}
                textAnchor="middle"
                fill="#2B4FD8"
                fontSize="12"
                fontWeight="700"
              >
                Next mo (sim.)
              </text>
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-[12.5px] text-[#2D3A5F]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#101B3F]" aria-hidden="true" />
              Actual monthly units
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rotate-45 border border-[#101B3F] bg-[#FFC93C]"
                aria-hidden="true"
              />
              Projected next month (simulated)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-4 bg-[#2B4FD8]/20 border border-[#2B4FD8]/50" aria-hidden="true" />
              Band (±max(stdDev, 10%))
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function SalesAnalyticsView({
  products,
  activeTab,
  onChangeTab,
  onInspectProduct,
  onOpenFormula,
  dataMode = 'sample',
  uploadedFileName = null,
}: {
  products: ComputedProduct[];
  activeTab: 'trend' | 'projection';
  onChangeTab: (tab: 'trend' | 'projection') => void;
  onInspectProduct: (productId: string) => void;
  onOpenFormula: () => void;
  dataMode?: DataMode;
  uploadedFileName?: string | null;
}) {
  const [selectedSkuId, setSelectedSkuId] = useState<string>(
    products[0]?.raw.id ?? ''
  );
  const [festivalUpliftPct, setFestivalUpliftPct] = useState<number>(0);
  const [ownerVolumeChangeBySku, setOwnerVolumeChangeBySku] = useState<
    Record<string, number>
  >({});
  const [customWhatIfPrices, setCustomWhatIfPrices] = useState<
    Record<string, number>
  >({});

  const portfolioProj = useMemo(
    () =>
      computePortfolioProjections(
        products,
        festivalUpliftPct,
        ownerVolumeChangeBySku,
        customWhatIfPrices
      ),
    [products, festivalUpliftPct, ownerVolumeChangeBySku, customWhatIfPrices]
  );

  const selectedProj =
    portfolioProj.rows.find((r) => r.product.raw.id === selectedSkuId) ??
    portfolioProj.rows[0];

  const activeOwnerVolumePct = selectedProj
    ? ownerVolumeChangeBySku[selectedProj.product.raw.id] ?? 0
    : 0;

  const activeWhatIfPrice = selectedProj
    ? customWhatIfPrices[selectedProj.product.raw.id] ??
      selectedProj.product.recommendedPrice
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
            Sales analytics and demand projection
          </h1>
          <p className="mt-1 text-[15px] text-[#2D3A5F]">
            {dataMode === 'upload' && uploadedFileName
              ? `Simulated projection from uploaded catalogue (${uploadedFileName}), not a prediction of real demand.`
              : 'Simulated projection from sample data, not a prediction of real demand.'}
          </p>
        </div>

        <button
          type="button"
          data-action="sales-open-formula"
          onClick={onOpenFormula}
          className="inline-flex items-center gap-2 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-semibold text-[#2B4FD8] hover:border-[#2B4FD8]"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          <span>How this is calculated</span>
        </button>
      </div>

      {/* Tabs inside #/app/sales */}
      <div
        role="tablist"
        aria-label="Sales analytics views"
        className="inline-flex rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] p-1"
      >
        <button
          type="button"
          data-action="sales-tab-trend"
          role="tab"
          aria-selected={activeTab === 'trend'}
          onClick={() => onChangeTab('trend')}
          className={`rounded-[6px] px-4 py-2 text-[14px] font-semibold transition-colors ${
            activeTab === 'trend'
              ? 'bg-[#101B3F] text-[#FFFFFF]'
              : 'text-[#101B3F] hover:bg-[#F4F7FC]'
          }`}
        >
          3-month sales trend
        </button>
        <button
          type="button"
          data-action="sales-tab-projection"
          role="tab"
          aria-selected={activeTab === 'projection'}
          onClick={() => onChangeTab('projection')}
          className={`rounded-[6px] px-4 py-2 text-[14px] font-semibold transition-colors ${
            activeTab === 'projection'
              ? 'bg-[#2B4FD8] text-[#FFFFFF]'
              : 'text-[#101B3F] hover:bg-[#F4F7FC]'
          }`}
        >
          Projection
        </button>
      </div>

      {activeTab === 'trend' ? (
        <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
                3-month historical unit sales and stock on hand
              </h2>
              <p className="mt-1 text-[14px] text-[#3D4A6B]">
                {dataMode === 'upload' && uploadedFileName
                  ? `Uploaded by owner: ${uploadedFileName}. Switch to the Projection tab to simulate next-month units and profit.`
                  : 'Sample data (synthetic). Switch to the Projection tab to simulate next-month units and profit.'}
              </p>
            </div>
            <button
              type="button"
              data-action="sales-open-projection-tab"
              onClick={() => onChangeTab('projection')}
              className="inline-flex items-center gap-2 rounded-[6px] bg-[#2B4FD8] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
            >
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              <span>Open Projection tab</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
            <table className="w-full min-w-[700px] text-left text-[14px] tabular-price">
              <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 text-right font-semibold">Month 1</th>
                  <th className="px-4 py-3 text-right font-semibold">Month 2</th>
                  <th className="px-4 py-3 text-right font-semibold">Month 3</th>
                  <th className="px-4 py-3 text-right font-semibold">3-mo change</th>
                  <th className="px-4 py-3 text-right font-semibold">Current stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DEF0]">
                {portfolioProj.rows.map((r) => (
                  <tr key={r.product.raw.id} className="hover:bg-[#F4F7FC]/60">
                    <td className="px-4 py-3 font-semibold text-[#101B3F]">
                      <button
                        type="button"
                        data-action="sales-select-sku-trend"
                        onClick={() => {
                          setSelectedSkuId(r.product.raw.id);
                          onChangeTab('projection');
                        }}
                        className="text-left hover:text-[#2B4FD8] hover:underline"
                      >
                        {r.product.raw.name}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">{r.lastThreeMonths[0]}</td>
                    <td className="px-4 py-3 text-right">{r.lastThreeMonths[1]}</td>
                    <td className="px-4 py-3 text-right font-bold">{r.lastThreeMonths[2]}</td>
                    <td
                      className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${
                        r.product.raw.salesTrendPct > 0
                          ? 'text-[#15803D]'
                          : r.product.raw.salesTrendPct < 0
                            ? 'text-[#C62833]'
                            : 'text-[#101B3F]'
                      }`}
                    >
                      {r.product.raw.salesTrendPct > 0 ? '+' : ''}
                      {r.product.raw.salesTrendPct}%
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">{r.stockOnHand} units</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Honesty banner + summary KPI strip */}
          <div className="rounded-[16px] border border-[#FFC93C] bg-[#FFFFFF] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] font-semibold text-[#101B3F]">
              Simulated projection from sample data, not a prediction of real demand.
            </p>
            <span className="rounded-[6px] bg-[#E6EDFA] px-2.5 py-1 text-[12.5px] font-bold text-[#101B3F]">
              Confidence: {selectedProj?.confidenceLabel ?? 'Low (3 months of data)'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 tabular-price">
            <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
              <p className="text-[13px] text-[#3D4A6B]">
                Projected total units (simulated)
              </p>
              <p className="mt-1 text-[26px] font-bold text-[#101B3F]">
                {portfolioProj.totalProjectedUnits.toFixed(0)} units
              </p>
              <p className="text-[12.5px] text-[#2D3A5F]">
                Baseline slope sum: {portfolioProj.totalBaselineUnits.toFixed(0)} units
              </p>
            </div>

            <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
              <p className="text-[13px] text-[#3D4A6B]">
                Projected profit at current price (simulated)
              </p>
              <p className="mt-1 text-[26px] font-bold text-[#101B3F] whitespace-nowrap">
                {formatINR(portfolioProj.totalProfitCurrent)}
              </p>
              <p className="text-[12.5px] text-[#2D3A5F]">
                Same units assumption
              </p>
            </div>

            <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
              <p className="text-[13px] text-[#3D4A6B]">
                Projected profit at suggested price (simulated)
              </p>
              <p className="mt-1 text-[26px] font-bold text-[#2B4FD8] whitespace-nowrap">
                {formatINR(portfolioProj.totalProfitSuggested)}
              </p>
              <p
                className={`text-[12.5px] font-semibold whitespace-nowrap ${
                  portfolioProj.totalProfitDifference >= 0
                    ? 'text-[#15803D]'
                    : 'text-[#C62833]'
                }`}
              >
                Difference: {formatSignedINR(portfolioProj.totalProfitDifference)} (simulated)
              </p>
            </div>

            <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4">
              <p className="text-[13px] text-[#3D4A6B]">Stock cover warnings</p>
              <p
                className={`mt-1 text-[26px] font-bold ${
                  portfolioProj.stockRiskCount > 0
                    ? 'text-[#C62833]'
                    : 'text-[#15803D]'
                }`}
              >
                {portfolioProj.stockRiskCount} of {products.length}
              </p>
              <p className="text-[12.5px] text-[#2D3A5F]">
                {portfolioProj.stockRiskCount > 0
                  ? 'Stock may run out on flagged SKUs'
                  : 'All SKUs covered by stock'}
              </p>
            </div>
          </div>

          {/* Controls: SKU selector + Festival uplift (Your assumption, not a forecast) + Price/Volume what-if */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 space-y-5">
              <div>
                <label
                  htmlFor="projection-sku-select"
                  className="block text-[14px] font-bold text-[#101B3F]"
                >
                  Inspect product chart and formula
                </label>
                <select
                  id="projection-sku-select"
                  value={selectedProj?.product.raw.id ?? ''}
                  onChange={(e) => setSelectedSkuId(e.target.value)}
                  className="mt-1.5 w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 text-[14px] font-medium text-[#101B3F]"
                >
                  {products.map((p) => (
                    <option key={p.raw.id} value={p.raw.id}>
                      {p.raw.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-[#D5DEF0] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="festival-uplift-input"
                    className="text-[14px] font-bold text-[#101B3F]"
                  >
                    Festival uplift for next month (%)
                  </label>
                  <span className="text-[18px] font-bold text-[#101B3F] tabular-price whitespace-nowrap">
                    {festivalUpliftPct > 0 ? '+' : ''}
                    {festivalUpliftPct}%
                  </span>
                </div>
                <p className="mt-0.5 text-[12.5px] font-semibold text-[#C62833]">
                  Your assumption, not a forecast
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    id="festival-uplift-input"
                    type="range"
                    min={-30}
                    max={80}
                    step={5}
                    value={festivalUpliftPct}
                    onChange={(e) => setFestivalUpliftPct(Number(e.target.value))}
                    className="flex-1 accent-[#2B4FD8]"
                  />
                  <button
                    type="button"
                    data-action="sales-reset-uplift"
                    onClick={() => setFestivalUpliftPct(0)}
                    className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1 text-[12px] font-semibold text-[#101B3F]"
                  >
                    Reset 0%
                  </button>
                </div>
                <p className="mt-1.5 text-[12.5px] text-[#3D4A6B]">
                  No seasonality is estimated from 3 months of history. Any uplift multiplies the baseline trend and is shown separately.
                </p>
              </div>

              {selectedProj && (
                <div className="border-t border-[#D5DEF0] pt-4 space-y-3">
                  <p className="text-[14px] font-bold text-[#101B3F]">
                    Owner what-if volume assumption (not estimated elasticity)
                  </p>
                  <p className="text-[12.5px] text-[#3D4A6B]">
                    Price Pulse does not estimate price elasticity because there are not enough historical price changes. Enter your own expected volume change for {selectedProj.product.raw.name}:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-price">
                    <div>
                      <label
                        htmlFor="sales-whatif-price"
                        className="block text-[12.5px] font-semibold text-[#101B3F]"
                      >
                        Test price (floor {formatINR(selectedProj.product.floorPrice)})
                      </label>
                      <input
                        id="sales-whatif-price"
                        type="number"
                        min={selectedProj.product.floorPrice}
                        max={Math.max(selectedProj.product.raw.currentPrice * 2, 2000)}
                        value={activeWhatIfPrice}
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          if (!Number.isFinite(raw)) return;
                          setCustomWhatIfPrices((prev) => ({
                            ...prev,
                            [selectedProj.product.raw.id]: Math.max(
                              selectedProj.product.floorPrice,
                              Math.round(raw)
                            ),
                          }));
                        }}
                        className="mt-1 w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[14px] text-[#101B3F]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="sales-whatif-volume"
                        className="block text-[12.5px] font-semibold text-[#101B3F]"
                      >
                        Your volume change (%)
                      </label>
                      <input
                        id="sales-whatif-volume"
                        type="number"
                        min={-80}
                        max={150}
                        value={activeOwnerVolumePct}
                        onChange={(e) => {
                          const raw = Number(e.target.value);
                          if (!Number.isFinite(raw)) return;
                          setOwnerVolumeChangeBySku((prev) => ({
                            ...prev,
                            [selectedProj.product.raw.id]: Math.max(-80, Math.min(150, raw)),
                          }));
                        }}
                        className="mt-1 w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[14px] text-[#101B3F]"
                      />
                    </div>
                  </div>

                  <div className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-3 text-[13px] tabular-price">
                    <p className="font-semibold text-[#101B3F]">
                      Owner what-if result (simulated):{' '}
                      {selectedProj.whatIfUnits.toFixed(0)} units at{' '}
                      {formatINR(selectedProj.whatIfPrice)} →{' '}
                      {formatINR(selectedProj.whatIfProfit)} gross profit (
                      {formatSignedINR(selectedProj.whatIfProfitDifference)} vs current)
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-4">
              {selectedProj && (
                <>
                  <ProjectionLineChart projection={selectedProj} />
                  <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4 text-[13.5px] text-[#2D3A5F] tabular-price space-y-1.5">
                    <p className="font-bold text-[#101B3F]">
                      Exact formula breakdown ({selectedProj.product.raw.name})
                    </p>
                    <p>
                      Slope = (u3 − u1) / 2 = ({selectedProj.lastThreeMonths[2]} −{' '}
                      {selectedProj.lastThreeMonths[0]}) / 2 ={' '}
                      <strong>
                        {selectedProj.slope >= 0 ? '+' : ''}
                        {selectedProj.slope.toFixed(1)}
                      </strong>{' '}
                      units/month · Baseline projected = max(0, {selectedProj.lastThreeMonths[2]} +{' '}
                      {selectedProj.slope.toFixed(1)}) ={' '}
                      <strong>{selectedProj.projectedUnits.toFixed(1)}</strong> units (simulated).
                    </p>
                    <p>
                      Uncertainty band = projected ± max(stdDev of changes{' '}
                      {selectedProj.stdDevOfChanges.toFixed(1)}, 10% of projected{' '}
                      {(0.1 * selectedProj.projectedUnits).toFixed(1)}) →{' '}
                      <strong>
                        {selectedProj.bandLow.toFixed(1)} to{' '}
                        {selectedProj.bandHigh.toFixed(1)}
                      </strong>{' '}
                      units.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Per-product profit projection table (all labelled simulated) */}
          <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
                  Monthly profit projection by product (simulated)
                </h2>
                <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
                  Simulated projection from sample data, not a prediction of real demand. Compares current vs suggested price at identical projected units
                  {festivalUpliftPct !== 0
                    ? ` (including your +${festivalUpliftPct}% uplift assumption)`
                    : ''}.
                </p>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
              <table className="w-full min-w-[920px] text-left text-[14px] tabular-price">
                <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                  <tr>
                    <th className="px-3.5 py-3 font-semibold">Product</th>
                    <th className="px-3.5 py-3 font-semibold">Confidence</th>
                    <th className="px-3.5 py-3 text-right font-semibold">
                      Projected units (simulated)
                    </th>
                    <th className="px-3.5 py-3 font-semibold">
                      Stock check
                    </th>
                    <th className="px-3.5 py-3 text-right font-semibold">
                      Gross profit @ current (simulated)
                    </th>
                    <th className="px-3.5 py-3 text-right font-semibold">
                      Gross profit @ suggested (simulated)
                    </th>
                    <th className="px-3.5 py-3 text-right font-semibold">
                      Difference (simulated)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DEF0]">
                  {portfolioProj.rows.map((r) => {
                    const isSelected = r.product.raw.id === selectedProj?.product.raw.id;
                    return (
                      <tr
                        key={r.product.raw.id}
                        className={isSelected ? 'bg-[#F4F7FC]' : 'hover:bg-[#F4F7FC]/60'}
                      >
                        <td className="px-3.5 py-3 font-semibold text-[#101B3F]">
                          <div className="flex flex-col">
                            <button
                              type="button"
                              data-action="sales-select-sku-projection"
                              onClick={() => setSelectedSkuId(r.product.raw.id)}
                              className="text-left hover:text-[#2B4FD8] hover:underline"
                            >
                              {r.product.raw.name}
                            </button>
                            <button
                              type="button"
                              data-action="sales-inspect-product"
                              onClick={() => onInspectProduct(r.product.raw.id)}
                              className="mt-0.5 text-left text-[12px] font-medium text-[#2B4FD8] hover:underline"
                            >
                              Inspect in Products →
                            </button>
                          </div>
                        </td>
                        <td className="px-3.5 py-3">
                          <span className="font-semibold text-[#101B3F]">
                            {r.confidence}
                          </span>
                          <span className="block text-[12px] text-[#3D4A6B]">
                            {r.monthsCount} mo
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-right">
                          <span className="font-bold text-[#101B3F]">
                            {r.activeProjectedUnits.toFixed(0)}
                          </span>
                          <span className="block text-[12px] text-[#3D4A6B]">
                            Band: {r.bandLow.toFixed(0)}–{r.bandHigh.toFixed(0)}
                          </span>
                          {festivalUpliftPct !== 0 && (
                            <span className="block text-[12px] text-[#2B4FD8]">
                              Base {r.projectedUnits.toFixed(0)} + uplift
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-3">
                          {r.stockMayRunOut ? (
                            <span className="inline-flex items-start gap-1 text-[12.5px] font-bold text-[#C62833]">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                Stock may run out ({r.activeProjectedUnits.toFixed(0)} proj vs {r.stockOnHand} stock)
                              </span>
                            </span>
                          ) : (
                            <span className="text-[12.5px] font-medium text-[#15803D]">
                              Covered ({r.stockOnHand} in stock)
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-3 text-right font-medium text-[#101B3F] whitespace-nowrap">
                          {formatINR(r.projectedProfitCurrent)}
                          <span className="block text-[12px] text-[#3D4A6B] whitespace-nowrap">
                            @ {formatINR(r.product.raw.currentPrice)}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-right font-bold text-[#2B4FD8] whitespace-nowrap">
                          {formatINR(r.projectedProfitSuggested)}
                          <span className="block text-[12px] font-normal text-[#3D4A6B] whitespace-nowrap">
                            @ {formatINR(r.product.recommendedPrice)}
                          </span>
                        </td>
                        <td
                          className={`px-3.5 py-3 text-right font-bold whitespace-nowrap ${
                            r.profitDifference > 0
                              ? 'text-[#15803D]'
                              : r.profitDifference < 0
                                ? 'text-[#C62833]'
                                : 'text-[#101B3F]'
                          }`}
                        >
                          {formatSignedINR(r.profitDifference)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-[#101B3F] bg-[#F4F7FC] text-[#101B3F] font-bold">
                  <tr>
                    <td className="px-3.5 py-3">
                      Totals ({portfolioProj.rows.length} products, simulated)
                    </td>
                    <td className="px-3.5 py-3 text-[12px] font-semibold text-[#3D4A6B]">
                      All SKUs
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      {portfolioProj.totalProjectedUnits.toFixed(0)} units
                    </td>
                    <td className="px-3.5 py-3 text-[12.5px]">
                      {portfolioProj.stockRiskCount} stock warnings
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      {formatINR(portfolioProj.totalProfitCurrent)}
                    </td>
                    <td className="px-3.5 py-3 text-right text-[#2B4FD8] whitespace-nowrap">
                      {formatINR(portfolioProj.totalProfitSuggested)}
                    </td>
                    <td
                      className={`px-3.5 py-3 text-right whitespace-nowrap ${
                        portfolioProj.totalProfitDifference >= 0
                          ? 'text-[#15803D]'
                          : 'text-[#C62833]'
                      }`}
                    >
                      {formatSignedINR(portfolioProj.totalProfitDifference)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
