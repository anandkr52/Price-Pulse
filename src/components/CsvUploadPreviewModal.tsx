import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, ShieldAlert, X } from 'lucide-react';
import { CsvParsePreview } from '../engine';

export function CsvUploadPreviewModal({
  filename,
  preview,
  onConfirm,
  onCancel,
}: {
  filename: string;
  preview: CsvParsePreview;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const personalWarning =
    preview.ignoredPersonalColumns.length > 0
      ? `We ignored these columns because Price Pulse does not store personal data: ${preview.ignoredPersonalColumns.join(', ')}`
      : null;

  const otherWarnings = preview.warnings.filter(
    (w) => !w.startsWith('We ignored these columns because Price Pulse does not store personal data:')
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-preview-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3F]/65 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="h-6 w-6 text-[#2B4FD8] shrink-0 mt-1" aria-hidden="true" />
            <div>
              <h2
                id="csv-preview-dialog-title"
                className="font-display text-[22px] font-extrabold text-[#101B3F]"
              >
                Preview CSV before saving
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#3D4A6B]">
                File: <strong className="text-[#101B3F]">{filename}</strong> · Parsed locally in your browser; raw file text is not stored.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-action="csv-preview-close-x"
            aria-label="Close CSV preview dialog"
            onClick={onCancel}
            className="rounded-[6px] p-1.5 text-[#101B3F] hover:bg-[#E6EDFA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary counts */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] p-3.5">
            <p className="text-[12px] text-[#3D4A6B]">Rows read</p>
            <p className="mt-0.5 text-[24px] font-bold text-[#101B3F] tabular-price">
              {preview.totalRows}
            </p>
          </div>
          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] p-3.5">
            <p className="text-[12px] text-[#3D4A6B]">Accepted rows</p>
            <p className="mt-0.5 text-[24px] font-bold text-[#15803D] tabular-price">
              {preview.acceptedCount}
            </p>
          </div>
          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] p-3.5">
            <p className="text-[12px] text-[#3D4A6B]">Skipped rows</p>
            <p
              className={`mt-0.5 text-[24px] font-bold tabular-price ${
                preview.skippedRows.length > 0 ? 'text-[#C62833]' : 'text-[#101B3F]'
              }`}
            >
              {preview.skippedRows.length}
            </p>
          </div>
        </div>

        {/* Personal data columns ignored warning */}
        {personalWarning && (
          <div
            role="alert"
            className="rounded-[10px] border border-[#C62833]/40 bg-[#C62833]/10 p-4 flex items-start gap-2.5 text-[13.5px] text-[#101B3F]"
          >
            <ShieldAlert className="h-5 w-5 text-[#C62833] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-[#C62833]">Personal-data columns stripped</p>
              <p className="mt-0.5 text-[#101B3F]">{personalWarning}</p>
            </div>
          </div>
        )}

        {/* Other warnings */}
        {otherWarnings.length > 0 && (
          <div className="rounded-[10px] border border-[#FFC93C] bg-[#FFC93C]/20 p-4 space-y-1.5 text-[13.5px] text-[#101B3F]">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 text-[#101B3F] shrink-0" aria-hidden="true" />
              <span>Warnings</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-[#2D3A5F]">
              {otherWarnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Skipped rows details */}
        {preview.skippedRows.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-bold text-[#101B3F]">
              Skipped rows ({preview.skippedRows.length})
            </h3>
            <div className="max-h-40 overflow-y-auto rounded-[6px] border border-[#D5DEF0]">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">CSV Row</th>
                    <th className="px-3 py-2 font-semibold">Product</th>
                    <th className="px-3 py-2 font-semibold">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DEF0]">
                  {preview.skippedRows.map((row) => (
                    <tr key={`${row.rowNumber}-${row.rawName}`}>
                      <td className="px-3 py-2 tabular-price text-[#3D4A6B]">
                        #{row.rowNumber}
                      </td>
                      <td className="px-3 py-2 font-semibold text-[#101B3F]">
                        {row.rawName}
                      </td>
                      <td className="px-3 py-2 text-[#C62833]">{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Accepted rows preview */}
        {preview.acceptedCount > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[13.5px] text-[#15803D] font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Ready to save {preview.acceptedCount} parsed product(s) to this browser. You can undo this upload later in Settings.
              </span>
            </div>
            <div className="max-h-44 overflow-y-auto rounded-[6px] border border-[#D5DEF0]">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Product</th>
                    <th className="px-3 py-2 font-semibold">Pack</th>
                    <th className="px-3 py-2 text-right font-semibold">Selling (₹)</th>
                    <th className="px-3 py-2 text-right font-semibold">Cost (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DEF0]">
                  {preview.products.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-semibold text-[#101B3F]">
                        {p.name}
                      </td>
                      <td className="px-3 py-2 text-[#2D3A5F] tabular-price whitespace-nowrap">
                        {p.packAmount} {p.packUnit}
                      </td>
                      <td className="px-3 py-2 text-right text-[#101B3F] tabular-price whitespace-nowrap">
                        ₹{p.currentPrice}
                      </td>
                      <td className="px-3 py-2 text-right text-[#2D3A5F] tabular-price whitespace-nowrap">
                        ₹{p.cost}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.products.length > 8 && (
                <p className="border-t border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[12px] text-[#3D4A6B]">
                  Showing first 8 of {preview.products.length} accepted rows.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#D5DEF0] pt-4">
          <button
            type="button"
            data-action="csv-preview-cancel"
            onClick={onCancel}
            className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
          >
            Cancel
          </button>
          <button
            type="button"
            data-action="csv-preview-confirm"
            disabled={preview.acceptedCount === 0}
            onClick={onConfirm}
            className="rounded-[6px] bg-[#2B4FD8] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#2240B5] disabled:opacity-50"
          >
            Save {preview.acceptedCount} product(s)
          </button>
        </div>
      </div>
    </div>
  );
}
