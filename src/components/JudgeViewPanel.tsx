import React from 'react';
import {
  ComputedProduct,
  DATA_SOURCE_ROWS,
  DataMode,
  PortfolioSummary,
  SourceRecord,
  computeAllSuggestionsProfitDelta,
  evaluateMatchAccuracy,
  formatSignedINR,
} from '../engine';

export function JudgeViewPanel({
  computedProducts,
  portfolioSummary,
  marginFloorPct,
  measuredCalcSeconds,
  matchAccuracyResults,
  onReMeasureSampleCsv,
  sources,
  dataMode = 'sample',
  uploadedFileName = null,
}: {
  computedProducts: ComputedProduct[];
  portfolioSummary: PortfolioSummary;
  marginFloorPct: number;
  measuredCalcSeconds: number;
  matchAccuracyResults: ReturnType<typeof evaluateMatchAccuracy>;
  onReMeasureSampleCsv: () => void;
  sources?: SourceRecord[];
  dataMode?: DataMode;
  uploadedFileName?: string | null;
}) {
  const allSuggestionsGain = computeAllSuggestionsProfitDelta(computedProducts);
  const sourceRows =
    sources && sources.length > 0
      ? sources.map((s) => ({
          sourceName: s.name,
          type: s.type,
          termsNote: s.termsNote,
          lastUpdated: s.lastUpdated,
        }))
      : DATA_SOURCE_ROWS;

  return (
    <section
      aria-label="Judge verification metrics panel"
      className="rounded-[16px] border-2 border-[#101B3F] bg-[#FFFFFF] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-[6px] bg-[#FFC93C] px-2.5 py-0.5 text-[12px] font-bold text-[#101B3F]">
            Judge view · Live engine audit
          </span>
          <h2 className="mt-2 font-display text-[22px] font-extrabold text-[#101B3F]">
            Measured engineering checks and simulated portfolio impact
          </h2>
          <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
            Every value below is computed live by the shared engine module.{' '}
            {dataMode === 'upload' && uploadedFileName
              ? `Uploaded by owner: ${uploadedFileName}.`
              : 'Sample data (synthetic).'}
          </p>
        </div>

        <button
          type="button"
          data-action="judge-remeasure-csv"
          onClick={onReMeasureSampleCsv}
          className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#2B4FD8] hover:border-[#2B4FD8]"
        >
          Re-measure upload → recommendation time
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 tabular-price">
        <div className="rounded-[12px] border border-[#D5DEF0] bg-[#F4F7FC] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#3D4A6B]">
              Upload to first recommendation
            </span>
            <span className="rounded-[6px] bg-[#15803D] px-2 py-0.5 text-[12px] font-bold text-white">
              Measured
            </span>
          </div>
          <p className="mt-1.5 text-[26px] font-bold text-[#101B3F]">
            {measuredCalcSeconds.toFixed(4)} s
          </p>
          <p className="mt-1 text-[12px] text-[#2D3A5F]">
            Local CSV parse + {computedProducts.length}-SKU rule engine pass
          </p>
        </div>

        <div className="rounded-[12px] border border-[#D5DEF0] bg-[#F4F7FC] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#3D4A6B]">
              Guardrail compliance
            </span>
            <span className="rounded-[6px] bg-[#15803D] px-2 py-0.5 text-[12px] font-bold text-white">
              Measured
            </span>
          </div>
          <p className="mt-1.5 text-[26px] font-bold text-[#15803D]">
            {portfolioSummary.guardrailCompliancePct}%
          </p>
          <p className="mt-1 text-[12px] text-[#2D3A5F]">
            {portfolioSummary.guardrailComplianceCount} of{' '}
            {portfolioSummary.totalSkus} suggestions ≥ {marginFloorPct}% floor
          </p>
        </div>

        <div className="rounded-[12px] border border-[#D5DEF0] bg-[#F4F7FC] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#3D4A6B]">
              Match accuracy (30 pairs)
            </span>
            <span className="rounded-[6px] bg-[#15803D] px-2 py-0.5 text-[12px] font-bold text-white">
              Measured
            </span>
          </div>
          <p className="mt-1.5 text-[26px] font-bold text-[#101B3F]">
            {matchAccuracyResults.accuracyPct}% ({matchAccuracyResults.correctCount}/
            {matchAccuracyResults.total})
          </p>
          <p className="mt-1 text-[12px] text-[#2D3A5F]">
            Evaluated live on labelled sample pairs
          </p>
        </div>

        <div className="rounded-[12px] border border-[#D5DEF0] bg-[#F4F7FC] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#3D4A6B]">
              Gross-profit gain (all accepted)
            </span>
            <span className="rounded-[6px] bg-[#FFC93C] px-2 py-0.5 text-[12px] font-bold text-[#101B3F]">
              Simulated
            </span>
          </div>
          <p className="mt-1.5 text-[26px] font-bold text-[#2B4FD8]">
            {formatSignedINR(allSuggestionsGain.weeklyGain)} / wk
          </p>
          <p className="mt-1 text-[12px] text-[#2D3A5F]">
            {formatSignedINR(allSuggestionsGain.monthlyGain)} / 4 wks · {allSuggestionsGain.assumptionNote}
          </p>
        </div>
      </div>

      {/* Data sources list with dates */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-[16px] font-bold text-[#101B3F]">
            Data sources and update dates
          </h3>
          <span className="rounded-[6px] bg-[#15803D] px-2 py-0.5 text-[12px] font-bold text-white">
            Measured metadata
          </span>
        </div>

        <div className="mt-2.5 overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full min-w-[600px] text-left text-[14px]">
            <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
              <tr>
                <th className="px-3.5 py-2 font-semibold">Source</th>
                <th className="px-3.5 py-2 font-semibold">Type</th>
                <th className="px-3.5 py-2 font-semibold">Terms note</th>
                <th className="px-3.5 py-2 font-semibold">Last updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              {sourceRows.map((row) => (
                <tr key={row.sourceName}>
                  <td className="px-3.5 py-2 font-semibold text-[#101B3F]">
                    {row.sourceName}
                  </td>
                  <td className="px-3.5 py-2 text-[#2D3A5F]">{row.type}</td>
                  <td className="px-3.5 py-2 text-[#3D4A6B]">{row.termsNote}</td>
                  <td className="px-3.5 py-2 font-semibold text-[#101B3F] tabular-price">
                    {row.lastUpdated}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
