import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  ComputedProduct,
  DataMode,
  ReportId,
  RowDecision,
  generateReportCsv,
} from '../engine';

interface ReportMeta {
  id: ReportId;
  title: string;
  description: string;
  filename: string;
}

export const REPORT_DEFINITIONS: ReportMeta[] = [
  {
    id: 'recommendations',
    title: '1. Pricing Recommendations Report',
    description:
      'All SKUs with cost, current price, market median, floor guardrail, suggested price, decision status, and plain-language reasons.',
    filename: 'price-pulse-recommendations.csv',
  },
  {
    id: 'guardrails',
    title: '2. Margin Guardrail Report',
    description:
      'Compliance audit showing ceil-rounded rupee floors, suggested margins, and SKUs lifted to meet your minimum margin floor.',
    filename: 'price-pulse-margin-guardrails.csv',
  },
  {
    id: 'match-quality',
    title: '3. Competitor Match Quality Report',
    description:
      'Every competitor listing with seller, source, date, unit-normalised price, match score, and exclusion reason when under 60.',
    filename: 'price-pulse-match-quality.csv',
  },
  {
    id: 'demand-projection',
    title: '4. Demand & Profit Projection Report',
    description:
      'Simulated next-month unit projection using the last 3 months, uncertainty bands, stock-out warnings, and simulated profit delta.',
    filename: 'price-pulse-demand-projection.csv',
  },
  {
    id: 'price-movement',
    title: '5. Price Movement Report',
    description:
      '6-month history: first/last price, % change, direction, market % change, gap, each price change event with units & profit before/after, verdict, and calculation.',
    filename: 'price-pulse-price-movement-report.csv',
  },
];

export function ReportsView({
  products,
  decisions,
  marginFloorPct,
  uploadedFileName,
  dataMode = 'sample',
}: {
  products: ComputedProduct[];
  decisions: Record<string, RowDecision>;
  marginFloorPct: number;
  uploadedFileName: string | null;
  dataMode?: DataMode;
}) {
  const [previewReportId, setPreviewReportId] = useState<ReportId>('price-movement');

  const handleDownloadCsv = (meta: ReportMeta) => {
    const csv = generateReportCsv(meta.id, {
      products,
      decisions,
      marginFloorPct,
      uploadedFileName,
      dataMode,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = meta.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activeMeta =
    REPORT_DEFINITIONS.find((r) => r.id === previewReportId) ??
    REPORT_DEFINITIONS[4];
  const activeCsv = generateReportCsv(activeMeta.id, {
    products,
    decisions,
    marginFloorPct,
    uploadedFileName,
    dataMode,
  });

  const csvLines = activeCsv.split('\n');
  const headerMetaLines = csvLines.slice(0, 3);
  const tableLines = csvLines.slice(4);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
          Exportable reports
        </h1>
        <p className="mt-1 text-[15px] text-[#2D3A5F]">
          {dataMode === 'upload' && uploadedFileName
            ? `Uploaded by owner: ${uploadedFileName}. `
            : 'Sample data (synthetic). '}
          Every CSV and print view includes generated date, data source, and the assumption statement.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {REPORT_DEFINITIONS.map((meta) => {
          const isPreviewing = previewReportId === meta.id;
          return (
            <section
              key={meta.id}
              className={`rounded-[16px] border p-5 flex flex-col justify-between gap-4 bg-[#FFFFFF] ${
                isPreviewing ? 'border-2 border-[#2B4FD8]' : 'border-[#D5DEF0]'
              }`}
            >
              <div>
                <h2 className="font-display text-[18px] font-bold text-[#101B3F]">
                  {meta.title}
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#2D3A5F]">
                  {meta.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-action={`report-download-${meta.id}`}
                  onClick={() => handleDownloadCsv(meta)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2B4FD8] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download CSV</span>
                </button>
                <button
                  type="button"
                  data-action={`report-preview-${meta.id}`}
                  onClick={() => setPreviewReportId(meta.id)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3.5 py-2 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Print view</span>
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Print Preview Card */}
      <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
              Print preview: {activeMeta.title}
            </h2>
            <div className="mt-1 space-y-0.5 text-[12.5px] text-[#3D4A6B]">
              {headerMetaLines.map((line) => (
                <p key={line}>{line.replace(',', ': ')}</p>
              ))}
            </div>
          </div>

          <button
            type="button"
            data-action="report-print-window"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-[6px] bg-[#101B3F] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#2B4FD8]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print this report</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
          <table className="w-full min-w-[780px] text-left text-[14px] tabular-price">
            <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
              <tr>
                {tableLines[0]
                  ?.split(',')
                  .map((col, idx) => (
                    <th key={idx} className="px-3 py-2 font-semibold">
                      {col.replace(/^"|"$/g, '')}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DEF0]">
              {tableLines.slice(1).map((rowLine, rIdx) => {
                const cells: string[] = [];
                let cur = '';
                let inQ = false;
                for (let i = 0; i < rowLine.length; i += 1) {
                  const ch = rowLine[i];
                  if (ch === '"') inQ = !inQ;
                  else if (ch === ',' && !inQ) {
                    cells.push(cur);
                    cur = '';
                  } else cur += ch;
                }
                cells.push(cur);

                return (
                  <tr key={rIdx} className="hover:bg-[#F4F7FC]/60">
                    {cells.map((c, cIdx) => (
                      <td key={cIdx} className="px-3 py-2 text-[#101B3F]">
                        {c}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
