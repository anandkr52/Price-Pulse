import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  History,
  Link2,
  PlayCircle,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  ComputedProduct,
  DEFAULT_ENGINE_SETTINGS,
  DataMode,
  EngineSettings,
  RowDecision,
  SelfCheckResult,
  SourceRecord,
  SourceType,
  generateReportCsv,
  runEngineSelfChecks,
} from '../engine';
import {
  ALL_STORE_NAMES,
  AuditLogRecord,
  AuditLogType,
  PricePulseBackup,
  StorageStatus,
  StoreName,
  pricePulseRepo,
} from '../db';
import { REPORT_DEFINITIONS } from './ReportsView';
import { formatShortDateTime } from './SiteFooter';
import { runTypographySelfChecks } from '../typographyChecks';

export interface AuditCheckItem {
  id: string;
  name: string;
  detail: string;
  passed: boolean;
}

export interface LinkButtonAuditState {
  status: 'idle' | 'running' | 'completed';
  items: AuditCheckItem[];
  lastRunAt: string | null;
}

function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'Unavailable';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsView({
  computedProducts,
  settings,
  onUpdateSettings,
  decisions,
  onResetDecisions,
  onTriggerCsvPicker,
  onLoadSampleCsv,
  uploadedFileName,
  uploadedAt,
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
  auditState,
  onRunLinkAndButtonAudit,
}: {
  computedProducts: ComputedProduct[];
  settings: EngineSettings;
  onUpdateSettings: (next: EngineSettings, detail: string) => void;
  decisions: Record<string, RowDecision>;
  onResetDecisions: () => void;
  onTriggerCsvPicker: () => void;
  onLoadSampleCsv: () => void;
  uploadedFileName: string | null;
  uploadedAt: string | null;
  dataMode: DataMode;
  lastSavedAt: string | null;
  storageStatus: StorageStatus;
  storeCounts: Record<StoreName, number>;
  sources: SourceRecord[];
  auditLog: AuditLogRecord[];
  canUndoUpload: boolean;
  onUndoLastUpload: () => void;
  onAddSource: (input: Omit<SourceRecord, 'id' | 'lastUpdated'>) => Promise<void>;
  onResetToSampleData: () => Promise<void>;
  onClearAllData: () => Promise<void>;
  onRestoreBackup: (backup: PricePulseBackup) => Promise<void>;
  onDownloadBackup: () => Promise<void>;
  dbSelfChecks: SelfCheckResult[];
  onRerunDbSelfChecks: () => Promise<void>;
  auditState: LinkButtonAuditState;
  onRunLinkAndButtonAudit: () => void;
}) {
  const [recheckNonce, setRecheckNonce] = useState(0);
  const [typoChecks, setTypoChecks] = useState<SelfCheckResult[]>([]);
  const [spaceEstimate, setSpaceEstimate] = useState<{
    supported: boolean;
    usageBytes: number | null;
    quotaBytes: number | null;
  }>({ supported: false, usageBytes: null, quotaBytes: null });

  // Restore backup state
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restorePreview, setRestorePreview] = useState<PricePulseBackup | null>(
    null
  );

  // Clear all data modal state (requires typing DELETE)
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');

  // Add source form state
  const [srcName, setSrcName] = useState('');
  const [srcType, setSrcType] = useState<SourceType>('open dataset');
  const [srcTerms, setSrcTerms] = useState('');
  const [srcLicence, setSrcLicence] = useState('');
  const [srcRobotsDate, setSrcRobotsDate] = useState('');
  const [srcRobotsAllowed, setSrcRobotsAllowed] = useState<'null' | 'true' | 'false'>('null');
  const [srcFeedback, setSrcFeedback] = useState<string | null>(null);

  // Activity log filter
  const [logFilter, setLogFilter] = useState<'all' | AuditLogType>('all');

  useEffect(() => {
    let active = true;
    pricePulseRepo.estimateSpaceUsed().then((est) => {
      if (active) setSpaceEstimate(est);
    });
    return () => {
      active = false;
    };
  }, [lastSavedAt, storeCounts]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      runTypographySelfChecks().then((checks) => {
        if (active) setTypoChecks(checks);
      });
    }, 80);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [recheckNonce]);

  const engineChecks = useMemo(
    () =>
      runEngineSelfChecks(computedProducts, settings.marginFloor, decisions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [computedProducts, settings.marginFloor, decisions, recheckNonce]
  );

  const allChecks = useMemo(
    () => [...engineChecks, ...dbSelfChecks, ...typoChecks],
    [engineChecks, dbSelfChecks, typoChecks]
  );
  const passCount = allChecks.filter((c) => c.passed).length;
  const auditPassCount = auditState.items.filter((i) => i.passed).length;

  const filteredLog = useMemo(() => {
    const list =
      logFilter === 'all'
        ? auditLog
        : auditLog.filter((entry) => entry.type === logFilter);
    return list.slice(0, 50);
  }, [auditLog, logFilter]);

  const handleDownloadAllCsv = () => {
    REPORT_DEFINITIONS.forEach((meta, idx) => {
      window.setTimeout(() => {
        const csv = generateReportCsv(meta.id, {
          products: computedProducts,
          decisions,
          marginFloorPct: settings.marginFloor,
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
      }, idx * 140);
    });
  };

  const handleBackupFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result ?? ''));
        const validated = pricePulseRepo.validateBackupPayload(raw);
        if (!validated.valid || !validated.backup) {
          setRestoreError(validated.error ?? 'Invalid backup JSON file.');
          setRestorePreview(null);
        } else {
          setRestorePreview(validated.backup);
        }
      } catch {
        setRestoreError('Could not parse file as JSON. Select a valid Price Pulse backup file.');
        setRestorePreview(null);
      } finally {
        if (backupInputRef.current) backupInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleAddSourceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srcName.trim() || !srcTerms.trim() || !srcLicence.trim()) return;
    await onAddSource({
      name: srcName.trim(),
      type: srcType,
      termsNote: srcTerms.trim(),
      licence: srcLicence.trim(),
      robotsCheckedAt: srcRobotsDate ? srcRobotsDate : null,
      robotsAllowed:
        srcRobotsAllowed === 'true'
          ? true
          : srcRobotsAllowed === 'false'
            ? false
            : null,
    });
    setSrcName('');
    setSrcTerms('');
    setSrcLicence('');
    setSrcRobotsDate('');
    setSrcRobotsAllowed('null');
    setSrcFeedback('Saved source record to local Data sources register.');
    window.setTimeout(() => setSrcFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      <input
        ref={backupInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleBackupFileSelected}
        className="sr-only"
        aria-label="Select Price Pulse JSON backup file to restore"
      />

      <div>
        <h1 className="font-display text-[28px] font-extrabold text-[#101B3F] sm:text-[36px]">
          Settings, data and self-checks
        </h1>
        <p className="mt-1 text-[15px] text-[#2D3A5F]">
          Configure margin guardrails, rule thresholds, local browser database storage, data sources, and live verification tests.{' '}
          <strong className="text-[#101B3F]">
            {dataMode === 'upload'
              ? `Uploaded by owner${uploadedFileName ? `: ${uploadedFileName}` : ''}`
              : 'Sample data (synthetic)'}
          </strong>
          .
        </p>
      </div>

      {/* Margin Floor & Dataset Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
              Margin floor and rule thresholds
            </h2>
            <span className="text-[24px] font-bold text-[#2B4FD8] tabular-price">
              {settings.marginFloor}%
            </span>
          </div>

          <input
            id="settings-margin-floor"
            type="range"
            min={5}
            max={40}
            step={1}
            value={settings.marginFloor}
            onChange={(e) =>
              onUpdateSettings(
                { ...settings, marginFloor: Number(e.target.value) },
                `Updated minimum margin floor to ${e.target.value}%.`
              )
            }
            aria-label="Minimum margin floor percentage"
            className="w-full accent-[#2B4FD8]"
          />

          <p className="text-[13.5px] text-[#3D4A6B]">
            Floor price = ceil(Cost / (1 − MarginFloor)). Saved immediately to this browser&apos;s settings store.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <label className="text-[12.5px] text-[#3D4A6B] space-y-1">
              <span className="block font-semibold text-[#101B3F]">Overpriced %</span>
              <input
                type="number"
                min={1}
                max={50}
                value={settings.overpricedPct}
                onChange={(e) =>
                  onUpdateSettings(
                    {
                      ...settings,
                      overpricedPct: Math.max(1, Math.min(50, Number(e.target.value) || 6)),
                    },
                    `Updated overpriced threshold to ${e.target.value}%.`
                  )
                }
                className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1.5 text-[13.5px] font-semibold text-[#101B3F] tabular-price"
              />
            </label>
            <label className="text-[12.5px] text-[#3D4A6B] space-y-1">
              <span className="block font-semibold text-[#101B3F]">Underpriced %</span>
              <input
                type="number"
                min={1}
                max={50}
                value={settings.underpricedPct}
                onChange={(e) =>
                  onUpdateSettings(
                    {
                      ...settings,
                      underpricedPct: Math.max(1, Math.min(50, Number(e.target.value) || 5)),
                    },
                    `Updated underpriced threshold to ${e.target.value}%.`
                  )
                }
                className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1.5 text-[13.5px] font-semibold text-[#101B3F] tabular-price"
              />
            </label>
            <label className="text-[12.5px] text-[#3D4A6B] space-y-1">
              <span className="block font-semibold text-[#101B3F]">Stale days</span>
              <input
                type="number"
                min={7}
                max={180}
                value={settings.staleDays}
                onChange={(e) =>
                  onUpdateSettings(
                    {
                      ...settings,
                      staleDays: Math.max(7, Math.min(180, Number(e.target.value) || 30)),
                    },
                    `Updated stale listing limit to ${e.target.value} days.`
                  )
                }
                className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1.5 text-[13.5px] font-semibold text-[#101B3F] tabular-price"
              />
            </label>
            <label className="text-[12.5px] text-[#3D4A6B] space-y-1">
              <span className="block font-semibold text-[#101B3F]">Match min</span>
              <input
                type="number"
                min={40}
                max={95}
                value={settings.matchThreshold}
                onChange={(e) =>
                  onUpdateSettings(
                    {
                      ...settings,
                      matchThreshold: Math.max(40, Math.min(95, Number(e.target.value) || 60)),
                    },
                    `Updated match score threshold to ${e.target.value}.`
                  )
                }
                className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-2.5 py-1.5 text-[13.5px] font-semibold text-[#101B3F] tabular-price"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-action="settings-reset-floor"
              onClick={() =>
                onUpdateSettings(
                  { ...DEFAULT_ENGINE_SETTINGS },
                  'Reset margin floor and rule thresholds to defaults (18%, 6%, 5%, 30d, 60).'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset defaults (18%)</span>
            </button>
            <button
              type="button"
              data-action="settings-reset-decisions"
              onClick={onResetDecisions}
              className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
            >
              Reset accepted decisions
            </button>
          </div>
        </section>

        <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
            Catalogue CSV data
          </h2>
          <p className="text-[13.5px] text-[#3D4A6B]">
            Active source:{' '}
            <strong className="text-[#101B3F]">
              {dataMode === 'upload' && uploadedFileName
                ? `Uploaded by owner: ${uploadedFileName}`
                : 'Sample data (synthetic)'}
            </strong>{' '}
            ({computedProducts.length} SKUs). Upload a CSV to inspect row counts, skipped rows, and personal-column stripping before saving.
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              data-action="settings-upload-csv"
              onClick={onTriggerCsvPicker}
              className="inline-flex items-center gap-2 rounded-[6px] bg-[#2B4FD8] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#2240B5]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Upload CSV</span>
            </button>
            <button
              type="button"
              data-action="settings-load-sample-csv"
              onClick={onLoadSampleCsv}
              className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-4 py-2 text-[13.5px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
            >
              Load GreenLeaf sample CSV
            </button>
            {canUndoUpload && (
              <button
                type="button"
                data-action="settings-undo-upload-top"
                onClick={onUndoLastUpload}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#101B3F] bg-[#FFFFFF] px-3.5 py-2 text-[13.5px] font-semibold text-[#101B3F] hover:bg-[#E6EDFA]"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
                <span>Undo last upload</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Data and Storage Section */}
      <section
        id="data-storage"
        className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#2B4FD8]" aria-hidden="true" />
              <h2 className="font-display text-[22px] font-bold text-[#101B3F]">
                Data and storage
              </h2>
            </div>
            <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
              Local-first IndexedDB database (<code>pricepulse</code>, schema v1). Every store stays inside this browser and can be exported or deleted at any time.
            </p>
          </div>
        </div>

        {/* Status Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] p-3.5">
            <p className="text-[12px] text-[#3D4A6B]">Storage mode</p>
            <p
              className={`mt-0.5 text-[17px] font-bold ${
                storageStatus.isFallback ? 'text-[#C62833]' : 'text-[#15803D]'
              }`}
            >
              {storageStatus.isFallback ? 'Not saving' : 'Saved in this browser'}
            </p>
          </div>

          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] p-3.5">
            <p className="text-[12px] text-[#3D4A6B]">Data mode</p>
            <p className="mt-0.5 text-[16px] font-bold text-[#101B3F] truncate">
              {dataMode === 'upload'
                ? `Uploaded: ${uploadedFileName ?? 'CSV'}`
                : 'Sample data (synthetic)'}
            </p>
            {dataMode === 'upload' && uploadedAt && (
              <p className="text-[12px] text-[#3D4A6B] tabular-price">
                {formatShortDateTime(uploadedAt)}
              </p>
            )}
          </div>

          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] p-3.5">
            <p className="text-[12px] text-[#3D4A6B]">Last saved</p>
            <p className="mt-0.5 text-[16px] font-bold text-[#101B3F] tabular-price">
              {formatShortDateTime(lastSavedAt)}
            </p>
          </div>

          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] p-3.5">
            <p className="text-[12px] text-[#3D4A6B]">Browser space used</p>
            <p className="mt-0.5 text-[16px] font-bold text-[#101B3F] tabular-price">
              {spaceEstimate.supported
                ? `${formatBytes(spaceEstimate.usageBytes)}${
                    spaceEstimate.quotaBytes
                      ? ` / ${formatBytes(spaceEstimate.quotaBytes)}`
                      : ''
                  }`
                : 'Unavailable in this browser'}
            </p>
          </div>
        </div>

        {/* Store Row Counts Table */}
        <div>
          <h3 className="font-display text-[15px] font-bold text-[#101B3F] mb-2 flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[#2B4FD8]" aria-hidden="true" />
            <span>Object store row counts (10 stores)</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {ALL_STORE_NAMES.map((storeName) => (
              <div
                key={storeName}
                className="rounded-[8px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-2 flex items-center justify-between gap-2 text-[13px]"
              >
                <span className="font-medium text-[#2D3A5F] truncate">
                  {storeName}
                </span>
                <span className="font-bold text-[#101B3F] tabular-price">
                  {storeCounts[storeName] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Backup / Restore / Export / Reset / Clear / Undo buttons */}
        <div className="flex flex-wrap items-center gap-2.5 border-t border-[#D5DEF0] pt-4">
          <button
            type="button"
            data-action="storage-download-backup-json"
            onClick={() => void onDownloadBackup()}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2B4FD8] px-3.5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#2240B5]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download backup (JSON)</span>
          </button>

          <button
            type="button"
            data-action="storage-restore-backup-trigger"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3.5 py-2 text-[13.5px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Restore from backup</span>
          </button>

          <button
            type="button"
            data-action="storage-download-all-csv"
            onClick={handleDownloadAllCsv}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3.5 py-2 text-[13.5px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download all data as CSV (5 files)</span>
          </button>

          <button
            type="button"
            data-action="storage-reset-sample"
            onClick={() => void onResetToSampleData()}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3.5 py-2 text-[13.5px] font-semibold text-[#101B3F] hover:border-[#2B4FD8]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset to sample data</span>
          </button>

          {canUndoUpload && (
            <button
              type="button"
              data-action="storage-undo-last-upload"
              onClick={onUndoLastUpload}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#101B3F] bg-[#FFFFFF] px-3.5 py-2 text-[13.5px] font-semibold text-[#101B3F] hover:bg-[#E6EDFA]"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              <span>Undo last upload</span>
            </button>
          )}

          <button
            type="button"
            data-action="storage-clear-all-open"
            onClick={() => {
              setClearConfirmText('');
              setClearModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#C62833]/50 bg-[#FFFFFF] px-3.5 py-2 text-[13.5px] font-semibold text-[#C62833] hover:bg-[#C62833]/10"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clear all data</span>
          </button>
        </div>

        {restoreError && (
          <div
            role="alert"
            className="rounded-[10px] border border-[#C62833]/40 bg-[#C62833]/10 px-4 py-3 text-[13.5px] text-[#C62833] font-semibold"
          >
            {restoreError}
          </div>
        )}

        {/* Data Sources Register */}
        <div
          id="data-sources-register"
          className="border-t border-[#D5DEF0] pt-6 space-y-4"
        >
          <div>
            <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
              Data sources register
            </h3>
            <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
              Every market price must have a source and a date. Listings without them are excluded.
            </p>
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
            <table className="w-full min-w-[700px] text-left text-[14px]">
              <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Name</th>
                  <th className="px-3.5 py-2.5 font-semibold">Type</th>
                  <th className="px-3.5 py-2.5 font-semibold">Terms note</th>
                  <th className="px-3.5 py-2.5 font-semibold">Licence</th>
                  <th className="px-3.5 py-2.5 font-semibold">Robots checked</th>
                  <th className="px-3.5 py-2.5 font-semibold">Last updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DEF0]">
                {sources.map((src) => (
                  <tr key={src.id}>
                    <td className="px-3.5 py-2.5 font-semibold text-[#101B3F]">
                      {src.name}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#2D3A5F]">{src.type}</td>
                    <td className="px-3.5 py-2.5 text-[#2D3A5F]">{src.termsNote}</td>
                    <td className="px-3.5 py-2.5 text-[#2D3A5F]">{src.licence}</td>
                    <td className="px-3.5 py-2.5 text-[#2D3A5F] tabular-price">
                      {src.robotsCheckedAt
                        ? `${src.robotsCheckedAt} (${
                            src.robotsAllowed === true
                              ? 'Allowed'
                              : src.robotsAllowed === false
                                ? 'Disallowed'
                                : 'Unverified'
                          })`
                        : 'Not applicable'}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#2D3A5F] tabular-price whitespace-nowrap">
                      {src.lastUpdated}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add source form (local owner entry only; fetches nothing) */}
          <form
            onSubmit={handleAddSourceSubmit}
            className="rounded-[12px] border border-[#D5DEF0] bg-[#F4F7FC] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-[15px] font-bold text-[#101B3F]">
                Add source (owner record only)
              </h4>
              <span className="text-[12px] text-[#3D4A6B]">
                Records permitted sources you entered yourself; makes zero network calls.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="text-[12.5px] space-y-1">
                <span className="block font-semibold text-[#101B3F]">Source name *</span>
                <input
                  type="text"
                  required
                  value={srcName}
                  onChange={(e) => setSrcName(e.target.value)}
                  placeholder="e.g. Open Food Facts export"
                  className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] text-[#101B3F]"
                />
              </label>

              <label className="text-[12.5px] space-y-1">
                <span className="block font-semibold text-[#101B3F]">Type</span>
                <select
                  value={srcType}
                  onChange={(e) => setSrcType(e.target.value as SourceType)}
                  className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] text-[#101B3F]"
                >
                  <option value="open dataset">open dataset</option>
                  <option value="official API">official API</option>
                  <option value="public page">public page</option>
                  <option value="owner upload">owner upload</option>
                  <option value="synthetic">synthetic</option>
                </select>
              </label>

              <label className="text-[12.5px] space-y-1">
                <span className="block font-semibold text-[#101B3F]">Licence *</span>
                <input
                  type="text"
                  required
                  value={srcLicence}
                  onChange={(e) => setSrcLicence(e.target.value)}
                  placeholder="e.g. ODbL 1.0 / Owner terms"
                  className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] text-[#101B3F]"
                />
              </label>

              <label className="text-[12.5px] space-y-1 sm:col-span-2 lg:col-span-1">
                <span className="block font-semibold text-[#101B3F]">Terms note *</span>
                <input
                  type="text"
                  required
                  value={srcTerms}
                  onChange={(e) => setSrcTerms(e.target.value)}
                  placeholder="How use is permitted"
                  className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] text-[#101B3F]"
                />
              </label>

              <label className="text-[12.5px] space-y-1">
                <span className="block font-semibold text-[#101B3F]">robots.txt checked date</span>
                <input
                  type="date"
                  value={srcRobotsDate}
                  onChange={(e) => setSrcRobotsDate(e.target.value)}
                  className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] text-[#101B3F]"
                />
              </label>

              <label className="text-[12.5px] space-y-1">
                <span className="block font-semibold text-[#101B3F]">robots.txt result</span>
                <select
                  value={srcRobotsAllowed}
                  onChange={(e) =>
                    setSrcRobotsAllowed(e.target.value as 'null' | 'true' | 'false')
                  }
                  className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] text-[#101B3F]"
                >
                  <option value="null">Not applicable</option>
                  <option value="true">Allowed (true)</option>
                  <option value="false">Disallowed (false)</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                data-action="sources-add-submit"
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2B4FD8] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add source</span>
              </button>
              {srcFeedback && (
                <span className="text-[13px] font-semibold text-[#15803D]">
                  {srcFeedback}
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Activity Log (last 50 entries with filters) */}
        <div className="border-t border-[#D5DEF0] pt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#2B4FD8]" aria-hidden="true" />
              <h3 className="font-display text-[18px] font-bold text-[#101B3F]">
                Activity log (last 50 entries)
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'all',
                  'upload',
                  'decision',
                  'settings',
                  'reset',
                  'backup',
                  'restore',
                  'clear',
                ] as const
              ).map((t) => (
                <button
                  key={t}
                  type="button"
                  data-action={`audit-log-filter-${t}`}
                  onClick={() => setLogFilter(t)}
                  aria-pressed={logFilter === t}
                  className={`rounded-[6px] px-2.5 py-1 text-[12px] font-semibold ${
                    logFilter === t
                      ? 'bg-[#101B3F] text-white'
                      : 'border border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]'
                  }`}
                >
                  {t === 'all' ? 'All' : t}
                </button>
              ))}
            </div>
          </div>

          {filteredLog.length === 0 ? (
            <p className="rounded-[8px] border border-[#D5DEF0] bg-[#F4F7FC] px-4 py-3 text-[13px] text-[#3D4A6B]">
              No activity entries recorded for this filter yet.
            </p>
          ) : (
            <div className="max-h-64 overflow-y-auto rounded-[6px] border border-[#D5DEF0]">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Time</th>
                    <th className="px-3.5 py-2 font-semibold">Type</th>
                    <th className="px-3.5 py-2 font-semibold">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DEF0]">
                  {filteredLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-3.5 py-2 text-[#3D4A6B] tabular-price whitespace-nowrap">
                        {formatShortDateTime(entry.ts)}
                      </td>
                      <td className="px-3.5 py-2 font-semibold text-[#101B3F]">
                        {entry.type}
                      </td>
                      <td className="px-3.5 py-2 text-[#2D3A5F]">{entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Live Engine + Database Self-Checks Panel */}
      <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
              Live engine, database, and typography self-checks ({passCount} of {allChecks.length} passing)
            </h2>
            <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
              Verifies floor math, guardrail compliance, projection bounds, assistant rules, 6-month trends, all 8 local IndexedDB invariants, web-font loading, computed font families, tabular numerals, Hindi 360px layout, and font-only external requests.
            </p>
          </div>

          <button
            type="button"
            data-action="settings-rerun-self-checks"
            onClick={() => {
              setRecheckNonce((n) => n + 1);
              void onRerunDbSelfChecks();
            }}
            className="rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3.5 py-2 text-[13px] font-semibold text-[#2B4FD8] hover:border-[#2B4FD8]"
          >
            Re-run self-checks
          </button>
        </div>

        <div className="divide-y divide-[#D5DEF0]">
          {allChecks.map((chk) => (
            <div
              key={chk.id}
              className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
            >
              <div className="flex items-start gap-2.5">
                {chk.passed ? (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]"
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#C62833]"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <p className="font-semibold text-[14.5px] text-[#101B3F]">
                    {chk.title}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#3D4A6B] tabular-price">
                    {chk.detail}
                  </p>
                </div>
              </div>

              <span
                className={`self-start rounded-[6px] px-2.5 py-0.5 text-[12px] font-bold ${
                  chk.passed
                    ? 'bg-[#15803D] text-white'
                    : 'bg-[#C62833] text-white'
                }`}
              >
                {chk.passed ? 'Pass' : 'Fail'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Link and Button Audit Panel */}
      <section className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-[#2B4FD8]" aria-hidden="true" />
              <h2 className="font-display text-[20px] font-bold text-[#101B3F]">
                Link and button audit
              </h2>
            </div>
            <p className="mt-1 text-[13.5px] text-[#3D4A6B]">
              Programmatically visits the landing page, all 9 app routes, both legal pages, checks footer and section links, verifies every button has an action handler, inspects rendered SVG charts, and validates all 5 CSV exports.
            </p>
          </div>

          <button
            type="button"
            data-action="run-link-button-audit"
            disabled={auditState.status === 'running'}
            onClick={onRunLinkAndButtonAudit}
            className="inline-flex items-center gap-2 rounded-[6px] bg-[#2B4FD8] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#2240B5] disabled:opacity-60"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            <span>
              {auditState.status === 'running'
                ? 'Running audit...'
                : 'Run link and button audit'}
            </span>
          </button>
        </div>

        {auditState.status === 'idle' && (
          <div className="rounded-[10px] border border-[#D5DEF0] bg-[#F4F7FC] px-4 py-3 text-[13.5px] text-[#2D3A5F]">
            Click <strong>Run link and button audit</strong> to walk every route in the live DOM and verify links, footer links, legal pages, buttons, SVG charts, and downloadable reports.
          </div>
        )}

        {auditState.status === 'completed' && auditState.items.length > 0 && (
          <div className="space-y-3">
            <div
              role="status"
              className={`rounded-[10px] border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[14px] font-bold tabular-price ${
                auditPassCount === auditState.items.length
                  ? 'border-[#15803D]/40 bg-[#15803D]/10 text-[#15803D]'
                  : 'border-[#C62833]/40 bg-[#C62833]/10 text-[#C62833]'
              }`}
            >
              <span>
                {auditPassCount === auditState.items.length
                  ? `All ${auditState.items.length} checks passed`
                  : `${auditPassCount} of ${auditState.items.length} checks passed`}
              </span>
              {auditState.lastRunAt && (
                <span className="text-[12.5px] font-medium text-[#3D4A6B]">
                  Completed at {auditState.lastRunAt}
                </span>
              )}
            </div>

            <div className="overflow-x-auto rounded-[6px] border border-[#D5DEF0]">
              <table className="w-full min-w-[640px] text-left text-[14px]">
                <thead className="border-b border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Checked item</th>
                    <th className="px-3.5 py-2.5 font-semibold">Details</th>
                    <th className="px-3.5 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5DEF0]">
                  {auditState.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3.5 py-2.5 font-semibold text-[#101B3F]">
                        {item.name}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#2D3A5F] tabular-price">
                        {item.detail}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`inline-block rounded-[6px] px-2.5 py-0.5 text-[12px] font-bold ${
                            item.passed
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#C62833] text-white'
                          }`}
                        >
                          {item.passed ? 'Pass' : 'Fail'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Restore Backup Preview Confirmation Modal */}
      {restorePreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3F]/65 p-4"
          onClick={() => setRestorePreview(null)}
        >
          <div
            className="w-full max-w-lg rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="restore-dialog-title"
                className="font-display text-[20px] font-bold text-[#101B3F]"
              >
                Confirm backup restore
              </h2>
              <button
                type="button"
                data-action="restore-modal-close-x"
                aria-label="Close restore preview dialog"
                onClick={() => setRestorePreview(null)}
                className="rounded-[6px] p-1 text-[#101B3F] hover:bg-[#E6EDFA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-[14px] text-[#2D3A5F]">
              Exported: <strong className="text-[#101B3F]">{formatShortDateTime(restorePreview.exportedAt)}</strong> · Schema v{restorePreview.schemaVersion} · Checksum <code className="text-[#101B3F]">{restorePreview.checksum}</code>.
            </p>
            <div className="grid grid-cols-2 gap-2 text-[13px] rounded-[8px] border border-[#D5DEF0] bg-[#F4F7FC] p-3 tabular-price">
              <span>Products: <strong>{restorePreview.stores.products.length}</strong></span>
              <span>Decisions: <strong>{restorePreview.stores.decisions.length}</strong></span>
              <span>Listings: <strong>{restorePreview.stores.competitorListings.length}</strong></span>
              <span>Sources: <strong>{restorePreview.stores.sources.length}</strong></span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                data-action="restore-modal-cancel"
                onClick={() => setRestorePreview(null)}
                className="rounded-[6px] border border-[#D5DEF0] px-4 py-2 text-[13.5px] font-semibold text-[#101B3F]"
              >
                Cancel
              </button>
              <button
                type="button"
                data-action="restore-modal-confirm"
                onClick={() => {
                  const payload = restorePreview;
                  setRestorePreview(null);
                  void onRestoreBackup(payload);
                }}
                className="rounded-[6px] bg-[#2B4FD8] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#2240B5]"
              >
                Restore now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Data Confirmation Modal (requires typing DELETE) */}
      {clearModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B3F]/65 p-4"
          onClick={() => setClearModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-[#C62833] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2
                  id="clear-dialog-title"
                  className="font-display text-[20px] font-bold text-[#101B3F]"
                >
                  Clear all data?
                </h2>
                <p className="mt-1 text-[13.5px] text-[#2D3A5F]">
                  This wipes every IndexedDB store and your undo-upload snapshot, then reseeds the synthetic sample dataset. Type <strong>DELETE</strong> to confirm.
                </p>
              </div>
            </div>

            <input
              type="text"
              value={clearConfirmText}
              onChange={(e) => setClearConfirmText(e.target.value)}
              placeholder="Type DELETE"
              aria-label="Type DELETE to confirm clearing all data"
              className="w-full rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-2 text-[14px] text-[#101B3F]"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                data-action="clear-modal-cancel"
                onClick={() => setClearModalOpen(false)}
                className="rounded-[6px] border border-[#D5DEF0] px-4 py-2 text-[13.5px] font-semibold text-[#101B3F]"
              >
                Cancel
              </button>
              <button
                type="button"
                data-action="clear-modal-confirm"
                disabled={clearConfirmText.trim() !== 'DELETE'}
                onClick={() => {
                  setClearModalOpen(false);
                  void onClearAllData();
                }}
                className="rounded-[6px] bg-[#C62833] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#A61E28] disabled:opacity-50"
              >
                Clear and reseed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
