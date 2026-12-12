import {
  CATALOGUE_PRODUCTS,
  CURRENT_SNAPSHOT_MONTH_LABEL,
  CompetitorListingRaw,
  DEFAULT_ENGINE_SETTINGS,
  DataMode,
  EngineSettings,
  HISTORY_MONTH_LABELS,
  ProductRaw,
  RowDecision,
  SEED_SOURCES,
  SelfCheckResult,
  SourceRecord,
  computeCatalogue,
  computePortfolioSummary,
  isPersonalDataColumnName,
} from './engine';

/**
 * Local-first Price Pulse repository.
 * The UI and engine never call IndexedDB directly; they only call this repository
 * so it can be swapped for a cloud database later without rewriting business logic.
 */

export const DB_NAME = 'pricepulse';
export const DB_VERSION = 1;
export const SCHEMA_VERSION = 1;

export type StoreName =
  | 'meta'
  | 'settings'
  | 'products'
  | 'salesHistory'
  | 'priceHistory'
  | 'competitorListings'
  | 'sources'
  | 'decisions'
  | 'uploads'
  | 'auditLog';

export const ALL_STORE_NAMES: StoreName[] = [
  'meta',
  'settings',
  'products',
  'salesHistory',
  'priceHistory',
  'competitorListings',
  'sources',
  'decisions',
  'uploads',
  'auditLog',
];

export interface MetaRecord {
  key: string;
  value: unknown;
}

export interface SettingsRecord extends EngineSettings {
  id: 'default';
}

export interface ProductDbRecord {
  id: string;
  name: string;
  category: string;
  packSize: number;
  unit: 'g' | 'kg' | 'ml' | 'L';
  cost: number;
  currentPrice: number;
  stock: number;
  baseSuggestedPrice: number;
  salesTrendPct: number;
  weeklyUnits: number;
  premiumNote?: string;
  marketLowHistory?: number[];
  marketHighHistory?: number[];
  createdAt: string;
  updatedAt: string;
  origin: DataMode;
}

export interface SalesHistoryRecord {
  key: string; // `${productId}::${month}`
  productId: string;
  month: string;
  monthIndex: number;
  units: number;
}

export interface PriceHistoryRecord {
  key: string; // `${productId}::${month}`
  productId: string;
  month: string;
  monthIndex: number;
  ourPrice: number;
  marketMedian: number;
}

export interface CompetitorListingDbRecord {
  id: string;
  productId: string;
  seller: string;
  listingName: string;
  price: number;
  packSize: number;
  unit: 'g' | 'kg' | 'ml' | 'L';
  listedAt: string; // date of the price
  collectedAt: string;
  sourceId: string;
  origin: DataMode;
  excluded: boolean;
  reason: string | null;
}

export interface DecisionDbRecord {
  id: string;
  productId: string;
  action: 'accepted' | 'rejected' | 'undone';
  oldPrice: number;
  suggestedPrice: number;
  appliedPrice: number;
  confidence: 'High' | 'Low';
  reason: string;
  calculation: string;
  decidedAt: string;
}

export interface UploadDbRecord {
  id: string;
  filename: string;
  rows: number;
  accepted: number;
  skipped: number;
  warnings: string[];
  uploadedAt: string;
}

export type AuditLogType =
  | 'upload'
  | 'decision'
  | 'settings'
  | 'reset'
  | 'backup'
  | 'restore'
  | 'clear';

export interface AuditLogRecord {
  id: string;
  ts: string;
  type: AuditLogType;
  detail: string;
}

export interface UiPrefsRecord {
  lastSelectedProductId: string | null;
  productFilter: string;
  marketFilter: string;
  demoFilter: string;
  sidebarOpenMobile: boolean;
}

export const DEFAULT_UI_PREFS: UiPrefsRecord = {
  lastSelectedProductId: 'coconut-oil-1l',
  productFilter: 'all',
  marketFilter: 'all',
  demoFilter: 'all',
  sidebarOpenMobile: false,
};

export interface StorageStatus {
  isFallback: boolean;
  isQuotaExceeded: boolean;
  bannerMessage: string | null;
}

export interface WorkspaceSnapshot {
  meta: Record<string, unknown>;
  dataMode: DataMode;
  lastSavedAt: string | null;
  lastUploadFilename: string | null;
  lastUploadAt: string | null;
  firstRunAt: string | null;
  settings: EngineSettings;
  products: ProductRaw[];
  decisionsMap: Record<string, RowDecision>;
  decisionRecords: DecisionDbRecord[];
  sources: SourceRecord[];
  uploads: UploadDbRecord[];
  auditLog: AuditLogRecord[];
  storeCounts: Record<StoreName, number>;
  uiPrefs: UiPrefsRecord;
  storageStatus: StorageStatus;
}

export interface PreviousDatasetSnapshot {
  dataMode: DataMode;
  lastUploadId: string | null;
  lastUploadFilename: string | null;
  lastUploadAt: string | null;
  products: ProductDbRecord[];
  salesHistory: SalesHistoryRecord[];
  priceHistory: PriceHistoryRecord[];
  competitorListings: CompetitorListingDbRecord[];
  decisions: DecisionDbRecord[];
}

export interface PricePulseBackup {
  app: 'Price Pulse';
  schemaVersion: number;
  exportedAt: string;
  checksum: string;
  stores: {
    meta: MetaRecord[];
    settings: SettingsRecord[];
    products: ProductDbRecord[];
    salesHistory: SalesHistoryRecord[];
    priceHistory: PriceHistoryRecord[];
    competitorListings: CompetitorListingDbRecord[];
    sources: SourceRecord[];
    decisions: DecisionDbRecord[];
    uploads: UploadDbRecord[];
    auditLog: AuditLogRecord[];
  };
}

const STORE_KEY_PATHS: Record<StoreName, string> = {
  meta: 'key',
  settings: 'id',
  products: 'id',
  salesHistory: 'key',
  priceHistory: 'key',
  competitorListings: 'id',
  sources: 'id',
  decisions: 'id',
  uploads: 'id',
  auditLog: 'id',
};

const SYNC_CHANNEL_NAME = 'pricepulse-sync';
const SYNC_STORAGE_FALLBACK_KEY = 'pricepulse:sync-ping';
const MAX_AUDIT_ENTRIES = 500;

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.code === 22 ||
    e.code === 1014 ||
    Boolean(e.message && /quota/i.test(e.message))
  );
}

/**
 * Explicit schema migration runner (v0 -> v1, safe for future upgrades without wiping data).
 */
export function runMigrations(
  db: IDBDatabase,
  oldVersion: number,
  _newVersion: number,
  tx?: IDBTransaction | null
): void {
  if (oldVersion < 1) {
    for (const storeName of ALL_STORE_NAMES) {
      if (!db.objectStoreNames.contains(storeName)) {
        const keyPath = STORE_KEY_PATHS[storeName];
        db.createObjectStore(storeName, { keyPath });
      }
    }
  }
  if (tx && db.objectStoreNames.contains('meta')) {
    try {
      tx.objectStore('meta').put({ key: 'schemaVersion', value: SCHEMA_VERSION });
    } catch {
      // Handled by repository seed verification after open
    }
  }
}

export function normalizeListingRecord(
  input: CompetitorListingDbRecord
): CompetitorListingDbRecord {
  const hasSource = Boolean(input.sourceId && input.sourceId.trim());
  const hasDate = Boolean(input.listedAt && input.listedAt.trim());
  if (!hasSource || !hasDate) {
    return {
      ...input,
      excluded: true,
      reason: 'Missing source or date',
    };
  }
  return input;
}

export function computeBackupChecksum(
  stores: PricePulseBackup['stores']
): string {
  // Canonical FNV-1a 32-bit checksum across all stores
  const canonical = JSON.stringify({
    meta: [...stores.meta].sort((a, b) => a.key.localeCompare(b.key)),
    settings: stores.settings,
    products: [...stores.products].sort((a, b) => a.id.localeCompare(b.id)),
    salesHistory: [...stores.salesHistory].sort((a, b) =>
      a.key.localeCompare(b.key)
    ),
    priceHistory: [...stores.priceHistory].sort((a, b) =>
      a.key.localeCompare(b.key)
    ),
    competitorListings: [...stores.competitorListings].sort((a, b) =>
      a.id.localeCompare(b.id)
    ),
    sources: [...stores.sources].sort((a, b) => a.id.localeCompare(b.id)),
    decisions: [...stores.decisions].sort((a, b) => a.id.localeCompare(b.id)),
    uploads: [...stores.uploads].sort((a, b) => a.id.localeCompare(b.id)),
    auditLog: [...stores.auditLog].sort((a, b) => a.id.localeCompare(b.id)),
  });
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i += 1) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function getRecordKey(storeName: StoreName, record: unknown): string {
  const rec = record as Record<string, unknown>;
  const kp = STORE_KEY_PATHS[storeName];
  return String(rec[kp] ?? '');
}

export interface StorageRepository {
  get<T>(storeName: StoreName, key: string): Promise<T | undefined>;
  getAll<T>(storeName: StoreName): Promise<T[]>;
  put<T>(storeName: StoreName, record: T): Promise<void>;
  putMany<T>(storeName: StoreName, records: T[]): Promise<void>;
  delete(storeName: StoreName, key: string): Promise<void>;
  clear(storeName: StoreName): Promise<void>;
  count(storeName: StoreName): Promise<number>;
  runInTransaction<T>(
    storeNames: StoreName[],
    mode: IDBTransactionMode,
    fn: (txApi: {
      get: <R>(store: StoreName, key: string) => Promise<R | undefined>;
      getAll: <R>(store: StoreName) => Promise<R[]>;
      put: <R>(store: StoreName, rec: R) => Promise<void>;
      delete: (store: StoreName, key: string) => Promise<void>;
      clear: (store: StoreName) => Promise<void>;
    }) => Promise<T>
  ): Promise<T>;
}

class PricePulseIndexedDbRepository implements StorageRepository {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private memoryStores: Map<StoreName, Map<string, unknown>> = new Map();
  private fallbackMode = false;
  private quotaExceeded = false;
  private forceFailureMode = false;
  private tabId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  private channel: BroadcastChannel | null = null;
  private syncListeners = new Set<() => void>();

  constructor() {
    for (const s of ALL_STORE_NAMES) {
      this.memoryStores.set(s, new Map());
    }
    this.initCrossTabChannel();
  }

  private initCrossTabChannel() {
    if (typeof window === 'undefined') return;
    try {
      if ('BroadcastChannel' in window) {
        this.channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        this.channel.onmessage = (ev: MessageEvent) => {
          const msg = ev.data as { sender?: string; kind?: string } | null;
          if (msg && msg.sender !== this.tabId && msg.kind === 'data-changed') {
            this.notifySyncListeners();
          }
        };
      }
      window.addEventListener('storage', (ev: StorageEvent) => {
        if (ev.key === SYNC_STORAGE_FALLBACK_KEY && ev.newValue) {
          if (!ev.newValue.startsWith(this.tabId)) {
            this.notifySyncListeners();
          }
        }
      });
    } catch {
      // Cross-tab sync best-effort only
    }
  }

  private notifySyncListeners() {
    for (const cb of this.syncListeners) {
      try {
        cb();
      } catch {
        // Ignore subscriber error
      }
    }
  }

  public broadcastDataChange(): void {
    if (typeof window === 'undefined') return;
    try {
      if (this.channel) {
        this.channel.postMessage({ sender: this.tabId, kind: 'data-changed', ts: Date.now() });
      }
      window.localStorage.setItem(
        SYNC_STORAGE_FALLBACK_KEY,
        `${this.tabId}:${Date.now()}`
      );
    } catch {
      // Ignore private-mode storage exceptions
    }
  }

  public subscribeCrossTabSync(callback: () => void): () => void {
    this.syncListeners.add(callback);
    return () => {
      this.syncListeners.delete(callback);
    };
  }

  public getStorageStatus(): StorageStatus {
    if (this.quotaExceeded) {
      return {
        isFallback: true,
        isQuotaExceeded: true,
        bannerMessage:
          'Saving is off in this browser (storage quota exceeded). Download a backup (JSON) in Settings > Data and storage before closing this tab.',
      };
    }
    if (this.fallbackMode || this.forceFailureMode) {
      return {
        isFallback: true,
        isQuotaExceeded: false,
        bannerMessage:
          'Saving is off in this browser. Your changes will be lost when you close the tab.',
      };
    }
    return {
      isFallback: false,
      isQuotaExceeded: false,
      bannerMessage: null,
    };
  }

  public setForceFailureMode(enabled: boolean): void {
    this.forceFailureMode = enabled;
    if (enabled) {
      this.fallbackMode = true;
    }
  }

  private triggerFallback(err: unknown): void {
    this.fallbackMode = true;
    if (isQuotaError(err)) {
      this.quotaExceeded = true;
    }
  }

  private async openDb(): Promise<IDBDatabase | null> {
    if (this.forceFailureMode || this.fallbackMode) return null;
    if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
      this.fallbackMode = true;
      return null;
    }

    if (!this.dbPromise) {
      this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
        try {
          const req = window.indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = (ev) => {
            const db = req.result;
            runMigrations(
              db,
              ev.oldVersion || 0,
              ev.newVersion || DB_VERSION,
              req.transaction
            );
          };
          req.onsuccess = () => {
            const db = req.result;
            db.onversionchange = () => {
              db.close();
              this.dbPromise = null;
            };
            resolve(db);
          };
          req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
          req.onblocked = () => reject(new Error('IndexedDB open blocked'));
        } catch (err) {
          reject(err);
        }
      }).catch((err) => {
        this.triggerFallback(err);
        this.dbPromise = null;
        throw err;
      });
    }

    try {
      return await this.dbPromise;
    } catch {
      return null;
    }
  }

  private memGet<T>(storeName: StoreName, key: string): T | undefined {
    return this.memoryStores.get(storeName)?.get(key) as T | undefined;
  }

  private memGetAll<T>(storeName: StoreName): T[] {
    return Array.from(this.memoryStores.get(storeName)?.values() ?? []) as T[];
  }

  private memPut<T>(storeName: StoreName, record: T): void {
    const k = getRecordKey(storeName, record);
    this.memoryStores.get(storeName)?.set(k, structuredCloneSafe(record));
  }

  private memDelete(storeName: StoreName, key: string): void {
    this.memoryStores.get(storeName)?.delete(key);
  }

  private memClear(storeName: StoreName): void {
    this.memoryStores.get(storeName)?.clear();
  }

  private memCount(storeName: StoreName): number {
    return this.memoryStores.get(storeName)?.size ?? 0;
  }

  public async get<T>(storeName: StoreName, key: string): Promise<T | undefined> {
    try {
      const db = await this.openDb();
      if (!db) return this.memGet<T>(storeName, key);
      return await new Promise<T | undefined>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      this.triggerFallback(err);
      return this.memGet<T>(storeName, key);
    }
  }

  public async getAll<T>(storeName: StoreName): Promise<T[]> {
    try {
      const db = await this.openDb();
      if (!db) return this.memGetAll<T>(storeName);
      return await new Promise<T[]>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve((req.result as T[]) ?? []);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      this.triggerFallback(err);
      return this.memGetAll<T>(storeName);
    }
  }

  public async put<T>(storeName: StoreName, record: T): Promise<void> {
    this.memPut(storeName, record);
    try {
      const db = await this.openDb();
      if (!db) return;
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } catch (err) {
      this.triggerFallback(err);
    }
  }

  public async putMany<T>(storeName: StoreName, records: T[]): Promise<void> {
    for (const r of records) this.memPut(storeName, r);
    if (records.length === 0) return;
    try {
      const db = await this.openDb();
      if (!db) return;
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        for (const r of records) {
          store.put(r);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } catch (err) {
      this.triggerFallback(err);
    }
  }

  public async delete(storeName: StoreName, key: string): Promise<void> {
    this.memDelete(storeName, key);
    try {
      const db = await this.openDb();
      if (!db) return;
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      this.triggerFallback(err);
    }
  }

  public async clear(storeName: StoreName): Promise<void> {
    this.memClear(storeName);
    try {
      const db = await this.openDb();
      if (!db) return;
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      this.triggerFallback(err);
    }
  }

  public async count(storeName: StoreName): Promise<number> {
    try {
      const db = await this.openDb();
      if (!db) return this.memCount(storeName);
      return await new Promise<number>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).count();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      this.triggerFallback(err);
      return this.memCount(storeName);
    }
  }

  public async runInTransaction<T>(
    storeNames: StoreName[],
    mode: IDBTransactionMode,
    fn: (txApi: {
      get: <R>(store: StoreName, key: string) => Promise<R | undefined>;
      getAll: <R>(store: StoreName) => Promise<R[]>;
      put: <R>(store: StoreName, rec: R) => Promise<void>;
      delete: (store: StoreName, key: string) => Promise<void>;
      clear: (store: StoreName) => Promise<void>;
    }) => Promise<T>
  ): Promise<T> {
    const runMemoryTx = () =>
      fn({
        get: async <R>(s: StoreName, k: string) => this.memGet<R>(s, k),
        getAll: async <R>(s: StoreName) => this.memGetAll<R>(s),
        put: async <R>(s: StoreName, rec: R) => this.memPut(s, rec),
        delete: async (s: StoreName, k: string) => this.memDelete(s, k),
        clear: async (s: StoreName) => this.memClear(s),
      });

    try {
      const db = await this.openDb();
      if (!db) return await runMemoryTx();

      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeNames, mode);
        let resultVal: T;

        const txApi = {
          get: <R>(s: StoreName, k: string) =>
            new Promise<R | undefined>((res, rej) => {
              const req = tx.objectStore(s).get(k);
              req.onsuccess = () => res(req.result as R | undefined);
              req.onerror = () => rej(req.error);
            }),
          getAll: <R>(s: StoreName) =>
            new Promise<R[]>((res, rej) => {
              const req = tx.objectStore(s).getAll();
              req.onsuccess = () => res((req.result as R[]) ?? []);
              req.onerror = () => rej(req.error);
            }),
          put: async <R>(s: StoreName, rec: R) => {
            this.memPut(s, rec);
            tx.objectStore(s).put(rec);
          },
          delete: async (s: StoreName, k: string) => {
            this.memDelete(s, k);
            tx.objectStore(s).delete(k);
          },
          clear: async (s: StoreName) => {
            this.memClear(s);
            tx.objectStore(s).clear();
          },
        };

        tx.oncomplete = () => resolve(resultVal);
        tx.onerror = () => reject(tx.error ?? new Error('Transaction error'));
        tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'));

        fn(txApi)
          .then((val) => {
            resultVal = val;
          })
          .catch((err) => {
            try {
              tx.abort();
            } catch {
              // ignore abort error
            }
            reject(err);
          });
      });
    } catch (err) {
      this.triggerFallback(err);
      return await runMemoryTx();
    }
  }

  public async getStoreCounts(): Promise<Record<StoreName, number>> {
    const entries = await Promise.all(
      ALL_STORE_NAMES.map(async (s) => [s, await this.count(s)] as const)
    );
    return Object.fromEntries(entries) as Record<StoreName, number>;
  }

  public async appendAuditLog(
    type: AuditLogType,
    detail: string
  ): Promise<void> {
    const entry: AuditLogRecord = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ts: new Date().toISOString(),
      type,
      detail,
    };
    await this.put('auditLog', entry);
    const all = await this.getAll<AuditLogRecord>('auditLog');
    if (all.length > MAX_AUDIT_ENTRIES) {
      const sorted = [...all].sort((a, b) => a.ts.localeCompare(b.ts));
      const toDelete = sorted.slice(0, all.length - MAX_AUDIT_ENTRIES);
      for (const old of toDelete) {
        await this.delete('auditLog', old.id);
      }
    }
  }

  private buildSeedRecords(): {
    meta: MetaRecord[];
    settings: SettingsRecord;
    products: ProductDbRecord[];
    salesHistory: SalesHistoryRecord[];
    priceHistory: PriceHistoryRecord[];
    competitorListings: CompetitorListingDbRecord[];
    sources: SourceRecord[];
  } {
    const nowIso = new Date().toISOString();
    const meta: MetaRecord[] = [
      { key: 'schemaVersion', value: SCHEMA_VERSION },
      { key: 'dataMode', value: 'sample' satisfies DataMode },
      { key: 'lastSavedAt', value: nowIso },
      { key: 'lastUploadId', value: null },
      { key: 'lastUploadFilename', value: null },
      { key: 'lastUploadAt', value: null },
      { key: 'firstRunAt', value: nowIso },
    ];
    const settings: SettingsRecord = {
      id: 'default',
      ...DEFAULT_ENGINE_SETTINGS,
    };

    const products: ProductDbRecord[] = [];
    const salesHistory: SalesHistoryRecord[] = [];
    const priceHistory: PriceHistoryRecord[] = [];
    const competitorListings: CompetitorListingDbRecord[] = [];

    for (const raw of CATALOGUE_PRODUCTS) {
      products.push({
        id: raw.id,
        name: raw.name,
        category: raw.category,
        packSize: raw.packAmount,
        unit: raw.packUnit,
        cost: raw.cost,
        currentPrice: raw.currentPrice,
        stock: raw.stockOnHand,
        baseSuggestedPrice: raw.baseSuggestedPrice,
        salesTrendPct: raw.salesTrendPct,
        weeklyUnits: raw.weeklyUnits,
        premiumNote: raw.premiumNote,
        marketLowHistory: raw.marketLowHistory,
        marketHighHistory: raw.marketHighHistory,
        createdAt: '2026-12-10T00:00:00.000Z',
        updatedAt: '2026-12-10T00:00:00.000Z',
        origin: 'sample',
      });

      raw.monthlyUnits.forEach((units, idx) => {
        const month = HISTORY_MONTH_LABELS[idx] ?? `Month ${idx + 1}`;
        salesHistory.push({
          key: `${raw.id}::${month}`,
          productId: raw.id,
          month,
          monthIndex: idx,
          units,
        });
      });

      raw.priceHistory.forEach((ourPrice, idx) => {
        const month = HISTORY_MONTH_LABELS[idx] ?? `Month ${idx + 1}`;
        const marketMedian = raw.marketMedianHistory[idx] ?? ourPrice;
        priceHistory.push({
          key: `${raw.id}::${month}`,
          productId: raw.id,
          month,
          monthIndex: idx,
          ourPrice,
          marketMedian,
        });
      });

      raw.competitors.forEach((comp, idx) => {
        competitorListings.push(
          normalizeListingRecord({
            id: `${raw.id}-comp-${idx}`,
            productId: raw.id,
            seller: comp.seller,
            listingName: comp.listingName,
            price: comp.price,
            packSize: comp.packAmount,
            unit: comp.packUnit,
            listedAt: comp.date,
            collectedAt: '2026-12-10T00:00:00.000Z',
            sourceId: comp.sourceId ?? 'source-synthetic-sample',
            origin: 'sample',
            excluded: false,
            reason: null,
          })
        );
      });
    }

    return {
      meta,
      settings,
      products,
      salesHistory,
      priceHistory,
      competitorListings,
      sources: SEED_SOURCES.map((s) => ({ ...s })),
    };
  }

  public async seedSampleData(preserveAuditAndUi = false): Promise<void> {
    const seed = this.buildSeedRecords();
    const existingUi = preserveAuditAndUi
      ? await this.get<MetaRecord>('meta', 'ui')
      : undefined;
    const existingFirstRun = preserveAuditAndUi
      ? await this.get<MetaRecord>('meta', 'firstRunAt')
      : undefined;

    for (const s of ALL_STORE_NAMES) {
      if (preserveAuditAndUi && s === 'auditLog') continue;
      await this.clear(s);
    }

    await this.putMany('meta', [
      ...seed.meta.filter((m) => m.key !== 'firstRunAt'),
      existingFirstRun ?? { key: 'firstRunAt', value: new Date().toISOString() },
      ...(existingUi ? [existingUi] : []),
    ]);
    await this.put('settings', seed.settings);
    await this.putMany('products', seed.products);
    await this.putMany('salesHistory', seed.salesHistory);
    await this.putMany('priceHistory', seed.priceHistory);
    await this.putMany('competitorListings', seed.competitorListings);
    await this.putMany('sources', seed.sources);
  }

  public async resetToSampleData(): Promise<WorkspaceSnapshot> {
    await this.seedSampleData(true);
    await this.appendAuditLog(
      'reset',
      'Reset catalogue, history, listings, sources, and settings to sample data (synthetic).'
    );
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async clearAllAndReseed(): Promise<WorkspaceSnapshot> {
    for (const s of ALL_STORE_NAMES) {
      await this.clear(s);
    }
    await this.seedSampleData(false);
    await this.appendAuditLog(
      'clear',
      'Cleared all browser stores and reseeded sample data (synthetic).'
    );
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async initAndLoadWorkspace(): Promise<WorkspaceSnapshot> {
    const existingProducts = await this.count('products');
    const schemaMeta = await this.get<MetaRecord>('meta', 'schemaVersion');
    if (existingProducts === 0 || !schemaMeta) {
      await this.seedSampleData(false);
    } else {
      // Ensure seeded sources & settings exist cleanly
      const sourcesCount = await this.count('sources');
      if (sourcesCount === 0) {
        await this.putMany('sources', SEED_SOURCES.map((s) => ({ ...s })));
      }
      const settingsRec = await this.get<SettingsRecord>('settings', 'default');
      if (!settingsRec) {
        await this.put('settings', {
          id: 'default',
          ...DEFAULT_ENGINE_SETTINGS,
        });
      }
    }
    return this.loadWorkspaceSnapshot();
  }

  public async loadWorkspaceSnapshot(): Promise<WorkspaceSnapshot> {
    const [
      metaList,
      settingsRec,
      productRecs,
      salesRecs,
      priceRecs,
      listingRecs,
      sourceRecs,
      decisionRecs,
      uploadRecs,
      auditRecs,
      storeCounts,
    ] = await Promise.all([
      this.getAll<MetaRecord>('meta'),
      this.get<SettingsRecord>('settings', 'default'),
      this.getAll<ProductDbRecord>('products'),
      this.getAll<SalesHistoryRecord>('salesHistory'),
      this.getAll<PriceHistoryRecord>('priceHistory'),
      this.getAll<CompetitorListingDbRecord>('competitorListings'),
      this.getAll<SourceRecord>('sources'),
      this.getAll<DecisionDbRecord>('decisions'),
      this.getAll<UploadDbRecord>('uploads'),
      this.getAll<AuditLogRecord>('auditLog'),
      this.getStoreCounts(),
    ]);

    const meta: Record<string, unknown> = {};
    for (const m of metaList) {
      meta[m.key] = m.value;
    }

    const sourceById = new Map(sourceRecs.map((s) => [s.id, s]));

    const salesByProduct = new Map<string, SalesHistoryRecord[]>();
    for (const sr of salesRecs) {
      const list = salesByProduct.get(sr.productId) ?? [];
      list.push(sr);
      salesByProduct.set(sr.productId, list);
    }

    const priceByProduct = new Map<string, PriceHistoryRecord[]>();
    for (const pr of priceRecs) {
      const list = priceByProduct.get(pr.productId) ?? [];
      list.push(pr);
      priceByProduct.set(pr.productId, list);
    }

    const listingsByProduct = new Map<string, CompetitorListingDbRecord[]>();
    for (const cl of listingRecs) {
      const list = listingsByProduct.get(cl.productId) ?? [];
      list.push(normalizeListingRecord(cl));
      listingsByProduct.set(cl.productId, list);
    }

    const products: ProductRaw[] = productRecs.map((rec) => {
      const salesSorted = [...(salesByProduct.get(rec.id) ?? [])].sort(
        (a, b) => a.monthIndex - b.monthIndex
      );
      const priceSorted = [...(priceByProduct.get(rec.id) ?? [])].sort(
        (a, b) => a.monthIndex - b.monthIndex
      );
      const compsRaw: CompetitorListingRaw[] = (
        listingsByProduct.get(rec.id) ?? []
      ).map((cl) => {
        const srcName = sourceById.get(cl.sourceId)?.name ?? cl.sourceId ?? '';
        return {
          seller: cl.seller,
          listingName: cl.listingName,
          packAmount: cl.packSize,
          packUnit: cl.unit,
          price: cl.price,
          date: cl.listedAt,
          source: cl.excluded && cl.reason === 'Missing source or date' ? '' : srcName,
          sourceId: cl.sourceId,
        };
      });

      return {
        id: rec.id,
        name: rec.name,
        category: rec.category,
        packAmount: rec.packSize,
        packUnit: rec.unit,
        cost: rec.cost,
        currentPrice: rec.currentPrice,
        baseSuggestedPrice: rec.baseSuggestedPrice,
        salesTrendPct: rec.salesTrendPct,
        weeklyUnits: rec.weeklyUnits,
        monthlyUnits: salesSorted.map((s) => s.units),
        priceHistory: priceSorted.map((p) => p.ourPrice),
        marketMedianHistory: priceSorted.map((p) => p.marketMedian),
        marketLowHistory: rec.marketLowHistory,
        marketHighHistory: rec.marketHighHistory,
        stockOnHand: rec.stock,
        premiumNote: rec.premiumNote,
        origin: rec.origin,
        createdAt: rec.createdAt,
        updatedAt: rec.updatedAt,
        competitors: compsRaw,
      };
    });

    // Preserve deterministic seed order for sample products when IDs match
    const seedOrder = new Map(CATALOGUE_PRODUCTS.map((p, idx) => [p.id, idx]));
    products.sort((a, b) => {
      const oa = seedOrder.get(a.id);
      const ob = seedOrder.get(b.id);
      if (oa !== undefined && ob !== undefined) return oa - ob;
      if (oa !== undefined) return -1;
      if (ob !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });

    const decisionsMap: Record<string, RowDecision> = {};
    for (const dec of decisionRecs) {
      if (dec.action === 'accepted') decisionsMap[dec.productId] = 'accepted';
      else if (dec.action === 'rejected') decisionsMap[dec.productId] = 'rejected';
      else decisionsMap[dec.productId] = 'pending';
    }

    const sortedAudit = [...auditRecs].sort((a, b) =>
      b.ts.localeCompare(a.ts)
    );
    const sortedUploads = [...uploadRecs].sort((a, b) =>
      b.uploadedAt.localeCompare(a.uploadedAt)
    );

    const rawUi = meta.ui as Partial<UiPrefsRecord> | undefined;
    const uiPrefs: UiPrefsRecord = {
      ...DEFAULT_UI_PREFS,
      ...(rawUi ?? {}),
    };

    const settings: EngineSettings = settingsRec
      ? {
          marginFloor: settingsRec.marginFloor,
          overpricedPct: settingsRec.overpricedPct,
          underpricedPct: settingsRec.underpricedPct,
          staleDays: settingsRec.staleDays,
          matchThreshold: settingsRec.matchThreshold,
        }
      : { ...DEFAULT_ENGINE_SETTINGS };

    return {
      meta,
      dataMode: meta.dataMode === 'upload' ? 'upload' : 'sample',
      lastSavedAt:
        typeof meta.lastSavedAt === 'string' ? meta.lastSavedAt : null,
      lastUploadFilename:
        typeof meta.lastUploadFilename === 'string'
          ? meta.lastUploadFilename
          : null,
      lastUploadAt:
        typeof meta.lastUploadAt === 'string' ? meta.lastUploadAt : null,
      firstRunAt: typeof meta.firstRunAt === 'string' ? meta.firstRunAt : null,
      settings,
      products,
      decisionsMap,
      decisionRecords: decisionRecs,
      sources: sourceRecs,
      uploads: sortedUploads,
      auditLog: sortedAudit,
      storeCounts,
      uiPrefs,
      storageStatus: this.getStorageStatus(),
    };
  }

  public async saveSettings(
    settings: EngineSettings,
    detail: string
  ): Promise<WorkspaceSnapshot> {
    const nowIso = new Date().toISOString();
    await this.put<SettingsRecord>('settings', {
      id: 'default',
      ...settings,
    });
    await this.put<MetaRecord>('meta', { key: 'lastSavedAt', value: nowIso });
    await this.appendAuditLog('settings', detail);
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async saveUiPrefs(prefs: UiPrefsRecord): Promise<void> {
    // Saved only locally in this browser's meta store; intentionally not broadcast across tabs
    await this.put<MetaRecord>('meta', { key: 'ui', value: prefs });
  }

  public async recordDecisionWithSnapshot(params: {
    productId: string;
    productName: string;
    action: 'accepted' | 'rejected' | 'undone';
    oldPrice: number;
    suggestedPrice: number;
    appliedPrice: number;
    confidence: 'High' | 'Low';
    reason: string;
    calculation: string;
    marketMedian: number;
    hasExistingHistory: boolean;
  }): Promise<WorkspaceSnapshot> {
    const nowIso = new Date().toISOString();
    const record: DecisionDbRecord = {
      id: params.productId,
      productId: params.productId,
      action: params.action,
      oldPrice: params.oldPrice,
      suggestedPrice: params.suggestedPrice,
      appliedPrice: params.appliedPrice,
      confidence: params.confidence,
      reason: params.reason,
      calculation: params.calculation,
      decidedAt: nowIso,
    };
    await this.put('decisions', record);

    // Price history snapshot: when accepted, store current month snapshot keeping marketMedian unchanged
    const snapshotKey = `${params.productId}::${CURRENT_SNAPSHOT_MONTH_LABEL}`;
    if (params.action === 'accepted' && params.hasExistingHistory) {
      await this.put<PriceHistoryRecord>('priceHistory', {
        key: snapshotKey,
        productId: params.productId,
        month: CURRENT_SNAPSHOT_MONTH_LABEL,
        monthIndex: 6,
        ourPrice: params.appliedPrice,
        marketMedian: params.marketMedian,
      });
    } else {
      await this.delete('priceHistory', snapshotKey);
    }

    await this.put<MetaRecord>('meta', { key: 'lastSavedAt', value: nowIso });
    await this.appendAuditLog(
      'decision',
      `${params.action.toUpperCase()}: ${params.productName} (${params.oldPrice} -> ${params.appliedPrice} INR).`
    );
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async acceptAllDecisions(
    items: {
      productId: string;
      productName: string;
      oldPrice: number;
      suggestedPrice: number;
      appliedPrice: number;
      confidence: 'High' | 'Low';
      reason: string;
      calculation: string;
      marketMedian: number;
      hasExistingHistory: boolean;
    }[]
  ): Promise<WorkspaceSnapshot> {
    const nowIso = new Date().toISOString();
    const records: DecisionDbRecord[] = items.map((item) => ({
      id: item.productId,
      productId: item.productId,
      action: 'accepted',
      oldPrice: item.oldPrice,
      suggestedPrice: item.suggestedPrice,
      appliedPrice: item.appliedPrice,
      confidence: item.confidence,
      reason: item.reason,
      calculation: item.calculation,
      decidedAt: nowIso,
    }));
    await this.putMany('decisions', records);

    const priceSnapshots: PriceHistoryRecord[] = items
      .filter((item) => item.hasExistingHistory)
      .map((item) => ({
        key: `${item.productId}::${CURRENT_SNAPSHOT_MONTH_LABEL}`,
        productId: item.productId,
        month: CURRENT_SNAPSHOT_MONTH_LABEL,
        monthIndex: 6,
        ourPrice: item.appliedPrice,
        marketMedian: item.marketMedian,
      }));
    if (priceSnapshots.length > 0) {
      await this.putMany('priceHistory', priceSnapshots);
    }

    await this.put<MetaRecord>('meta', { key: 'lastSavedAt', value: nowIso });
    await this.appendAuditLog(
      'decision',
      `Accepted recommended prices for all ${items.length} products.`
    );
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async resetAllDecisions(): Promise<WorkspaceSnapshot> {
    const nowIso = new Date().toISOString();
    const existingPrice = await this.getAll<PriceHistoryRecord>('priceHistory');
    for (const pr of existingPrice) {
      if (pr.month === CURRENT_SNAPSHOT_MONTH_LABEL) {
        await this.delete('priceHistory', pr.key);
      }
    }
    await this.clear('decisions');
    await this.put<MetaRecord>('meta', { key: 'lastSavedAt', value: nowIso });
    await this.appendAuditLog('decision', 'Reset all pricing decisions to pending.');
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async captureCurrentDatasetForUndo(): Promise<PreviousDatasetSnapshot> {
    const [
      dataModeMeta,
      lastUploadIdMeta,
      lastUploadFilenameMeta,
      lastUploadAtMeta,
      products,
      salesHistory,
      priceHistory,
      competitorListings,
      decisions,
    ] = await Promise.all([
      this.get<MetaRecord>('meta', 'dataMode'),
      this.get<MetaRecord>('meta', 'lastUploadId'),
      this.get<MetaRecord>('meta', 'lastUploadFilename'),
      this.get<MetaRecord>('meta', 'lastUploadAt'),
      this.getAll<ProductDbRecord>('products'),
      this.getAll<SalesHistoryRecord>('salesHistory'),
      this.getAll<PriceHistoryRecord>('priceHistory'),
      this.getAll<CompetitorListingDbRecord>('competitorListings'),
      this.getAll<DecisionDbRecord>('decisions'),
    ]);

    return {
      dataMode: dataModeMeta?.value === 'upload' ? 'upload' : 'sample',
      lastUploadId:
        typeof lastUploadIdMeta?.value === 'string'
          ? lastUploadIdMeta.value
          : null,
      lastUploadFilename:
        typeof lastUploadFilenameMeta?.value === 'string'
          ? lastUploadFilenameMeta.value
          : null,
      lastUploadAt:
        typeof lastUploadAtMeta?.value === 'string'
          ? lastUploadAtMeta.value
          : null,
      products,
      salesHistory,
      priceHistory,
      competitorListings,
      decisions,
    };
  }

  public async applyUploadedCatalogue(params: {
    filename: string;
    totalRows: number;
    acceptedCount: number;
    skippedCount: number;
    warnings: string[];
    products: ProductRaw[];
  }): Promise<{ snapshot: WorkspaceSnapshot; previousDataset: PreviousDatasetSnapshot }> {
    const previousDataset = await this.captureCurrentDatasetForUndo();
    const nowIso = new Date().toISOString();
    const uploadId = `upload-${Date.now()}`;

    const dbProducts: ProductDbRecord[] = [];
    const salesHistory: SalesHistoryRecord[] = [];
    const priceHistory: PriceHistoryRecord[] = [];
    const competitorListings: CompetitorListingDbRecord[] = [];

    for (const raw of params.products) {
      dbProducts.push({
        id: raw.id,
        name: raw.name,
        category: raw.category,
        packSize: raw.packAmount,
        unit: raw.packUnit,
        cost: raw.cost,
        currentPrice: raw.currentPrice,
        stock: raw.stockOnHand,
        baseSuggestedPrice: raw.baseSuggestedPrice,
        salesTrendPct: raw.salesTrendPct,
        weeklyUnits: raw.weeklyUnits,
        premiumNote: raw.premiumNote,
        marketLowHistory: raw.marketLowHistory,
        marketHighHistory: raw.marketHighHistory,
        createdAt: raw.createdAt ?? nowIso,
        updatedAt: nowIso,
        origin: 'upload',
      });

      raw.monthlyUnits.forEach((units, idx) => {
        const month = HISTORY_MONTH_LABELS[idx] ?? `Month ${idx + 1}`;
        salesHistory.push({
          key: `${raw.id}::${month}`,
          productId: raw.id,
          month,
          monthIndex: idx,
          units,
        });
      });

      raw.priceHistory.forEach((ourPrice, idx) => {
        const month = HISTORY_MONTH_LABELS[idx] ?? `Month ${idx + 1}`;
        const marketMedian = raw.marketMedianHistory[idx] ?? ourPrice;
        priceHistory.push({
          key: `${raw.id}::${month}`,
          productId: raw.id,
          month,
          monthIndex: idx,
          ourPrice,
          marketMedian,
        });
      });

      raw.competitors.forEach((comp, idx) => {
        competitorListings.push(
          normalizeListingRecord({
            id: `${raw.id}-upload-comp-${idx}`,
            productId: raw.id,
            seller: comp.seller,
            listingName: comp.listingName,
            price: comp.price,
            packSize: comp.packAmount,
            unit: comp.packUnit,
            listedAt: comp.date,
            collectedAt: nowIso,
            sourceId: comp.sourceId ?? 'source-owner-upload',
            origin: 'upload',
            excluded: false,
            reason: null,
          })
        );
      });
    }

    await this.clear('products');
    await this.clear('salesHistory');
    await this.clear('priceHistory');
    await this.clear('competitorListings');
    await this.clear('decisions');

    await this.putMany('products', dbProducts);
    await this.putMany('salesHistory', salesHistory);
    await this.putMany('priceHistory', priceHistory);
    await this.putMany('competitorListings', competitorListings);

    const uploadRec: UploadDbRecord = {
      id: uploadId,
      filename: params.filename,
      rows: params.totalRows,
      accepted: params.acceptedCount,
      skipped: params.skippedCount,
      warnings: params.warnings,
      uploadedAt: nowIso,
    };
    await this.put('uploads', uploadRec);

    await this.putMany('meta', [
      { key: 'dataMode', value: 'upload' satisfies DataMode },
      { key: 'lastUploadId', value: uploadId },
      { key: 'lastUploadFilename', value: params.filename },
      { key: 'lastUploadAt', value: nowIso },
      { key: 'lastSavedAt', value: nowIso },
    ]);

    await this.appendAuditLog(
      'upload',
      `Uploaded ${params.filename}: ${params.acceptedCount} accepted, ${params.skippedCount} skipped.`
    );

    this.broadcastDataChange();
    const snapshot = await this.loadWorkspaceSnapshot();
    return { snapshot, previousDataset };
  }

  public async undoLastUpload(
    previous: PreviousDatasetSnapshot
  ): Promise<WorkspaceSnapshot> {
    const nowIso = new Date().toISOString();
    await this.clear('products');
    await this.clear('salesHistory');
    await this.clear('priceHistory');
    await this.clear('competitorListings');
    await this.clear('decisions');

    await this.putMany('products', previous.products);
    await this.putMany('salesHistory', previous.salesHistory);
    await this.putMany('priceHistory', previous.priceHistory);
    await this.putMany('competitorListings', previous.competitorListings);
    await this.putMany('decisions', previous.decisions);

    await this.putMany('meta', [
      { key: 'dataMode', value: previous.dataMode },
      { key: 'lastUploadId', value: previous.lastUploadId },
      { key: 'lastUploadFilename', value: previous.lastUploadFilename },
      { key: 'lastUploadAt', value: previous.lastUploadAt },
      { key: 'lastSavedAt', value: nowIso },
    ]);

    await this.appendAuditLog(
      'reset',
      'Undid last CSV upload and restored the previous dataset.'
    );
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async addSourceRecord(
    input: Omit<SourceRecord, 'id' | 'lastUpdated'>
  ): Promise<WorkspaceSnapshot> {
    const nowIso = new Date().toISOString();
    const todayDate = nowIso.slice(0, 10);
    const rec: SourceRecord = {
      id: `source-custom-${Date.now()}`,
      name: input.name.trim(),
      type: input.type,
      termsNote: input.termsNote.trim(),
      licence: input.licence.trim(),
      robotsCheckedAt: input.robotsCheckedAt || null,
      robotsAllowed: input.robotsAllowed,
      lastUpdated: todayDate,
    };
    await this.put('sources', rec);
    await this.put<MetaRecord>('meta', { key: 'lastSavedAt', value: nowIso });
    await this.appendAuditLog(
      'settings',
      `Added permitted data source "${rec.name}" (${rec.type}) locally.`
    );
    this.broadcastDataChange();
    return this.loadWorkspaceSnapshot();
  }

  public async exportBackup(recordAudit = true): Promise<PricePulseBackup> {
    if (recordAudit) {
      await this.appendAuditLog('backup', 'Exported full JSON database backup.');
    }
    const [
      meta,
      settings,
      products,
      salesHistory,
      priceHistory,
      competitorListings,
      sources,
      decisions,
      uploads,
      auditLog,
    ] = await Promise.all([
      this.getAll<MetaRecord>('meta'),
      this.getAll<SettingsRecord>('settings'),
      this.getAll<ProductDbRecord>('products'),
      this.getAll<SalesHistoryRecord>('salesHistory'),
      this.getAll<PriceHistoryRecord>('priceHistory'),
      this.getAll<CompetitorListingDbRecord>('competitorListings'),
      this.getAll<SourceRecord>('sources'),
      this.getAll<DecisionDbRecord>('decisions'),
      this.getAll<UploadDbRecord>('uploads'),
      this.getAll<AuditLogRecord>('auditLog'),
    ]);

    const stores: PricePulseBackup['stores'] = {
      meta,
      settings,
      products,
      salesHistory,
      priceHistory,
      competitorListings,
      sources,
      decisions,
      uploads,
      auditLog,
    };

    return {
      app: 'Price Pulse',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      checksum: computeBackupChecksum(stores),
      stores,
    };
  }

  public validateBackupPayload(raw: unknown): {
    valid: boolean;
    error?: string;
    backup?: PricePulseBackup;
  } {
    if (!raw || typeof raw !== 'object') {
      return { valid: false, error: 'Backup file is not a valid JSON object.' };
    }
    const obj = raw as Partial<PricePulseBackup>;
    if (obj.app !== 'Price Pulse') {
      return {
        valid: false,
        error: 'Unrecognised backup file: missing Price Pulse identifier.',
      };
    }
    if (obj.schemaVersion !== SCHEMA_VERSION) {
      return {
        valid: false,
        error: `Unsupported backup schemaVersion (${String(obj.schemaVersion)}). Expected version ${SCHEMA_VERSION}.`,
      };
    }
    if (!obj.stores || typeof obj.stores !== 'object') {
      return { valid: false, error: 'Backup file is missing the stores payload.' };
    }
    for (const storeName of ALL_STORE_NAMES) {
      if (!Array.isArray(obj.stores[storeName])) {
        return {
          valid: false,
          error: `Backup file is incomplete: store "${storeName}" must be an array.`,
        };
      }
    }
    if (obj.stores.products.length === 0) {
      return {
        valid: false,
        error: 'Backup file contains 0 products and cannot replace your catalogue.',
      };
    }
    const expectedChecksum = computeBackupChecksum(obj.stores);
    if (obj.checksum && obj.checksum !== expectedChecksum) {
      return {
        valid: false,
        error: 'Backup checksum mismatch. File may be corrupted or edited.',
      };
    }
    return { valid: true, backup: obj as PricePulseBackup };
  }

  public async restoreBackup(
    backup: PricePulseBackup,
    recordAudit = true
  ): Promise<WorkspaceSnapshot> {
    for (const storeName of ALL_STORE_NAMES) {
      await this.clear(storeName);
      const list = backup.stores[storeName];
      if (list.length > 0) {
        await this.putMany(storeName, list as unknown[]);
      }
    }
    if (recordAudit) {
      const nowIso = new Date().toISOString();
      await this.put<MetaRecord>('meta', { key: 'lastSavedAt', value: nowIso });
      await this.appendAuditLog(
        'restore',
        `Restored backup (${backup.stores.products.length} products, checksum ${backup.checksum}).`
      );
      this.broadcastDataChange();
    }
    return this.loadWorkspaceSnapshot();
  }

  public async estimateSpaceUsed(): Promise<{
    supported: boolean;
    usageBytes: number | null;
    quotaBytes: number | null;
  }> {
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.storage &&
        typeof navigator.storage.estimate === 'function'
      ) {
        const est = await navigator.storage.estimate();
        return {
          supported: true,
          usageBytes: typeof est.usage === 'number' ? est.usage : null,
          quotaBytes: typeof est.quota === 'number' ? est.quota : null,
        };
      }
    } catch {
      // Ignore unsupported estimate error
    }
    return { supported: false, usageBytes: null, quotaBytes: null };
  }

  /**
   * 8 Database Self-Checks:
   * Captures the user's live data first and restores it silently in finally
   * so running checks never alters user data.
   */
  public async runDatabaseSelfChecks(): Promise<SelfCheckResult[]> {
    const preCheckBackup = await this.exportBackup(false);
    const results: SelfCheckResult[] = [];

    try {
      // (1) Write a product, reload from repository, confirm it matches
      const testProduct: ProductDbRecord = {
        id: '__selfcheck-test-sku__',
        name: 'Self-Check Cardamom (100 g)',
        category: 'Spices',
        packSize: 100,
        unit: 'g',
        cost: 210,
        currentPrice: 295,
        stock: 40,
        baseSuggestedPrice: 280,
        salesTrendPct: 5,
        weeklyUnits: 12,
        createdAt: '2026-12-11T00:00:00.000Z',
        updatedAt: '2026-12-11T00:00:00.000Z',
        origin: 'sample',
      };
      await this.put('products', testProduct);
      const reloadedProduct = await this.get<ProductDbRecord>(
        'products',
        testProduct.id
      );
      const check1 =
        Boolean(reloadedProduct) &&
        reloadedProduct?.name === testProduct.name &&
        reloadedProduct?.cost === testProduct.cost &&
        reloadedProduct?.currentPrice === testProduct.currentPrice;
      await this.delete('products', testProduct.id);
      results.push({
        id: 'db-write-reload-product',
        title: 'Write product, reload from repository, and confirm exact match',
        category: 'new',
        passed: check1,
        detail: check1
          ? `Wrote "${testProduct.name}" to repository and reloaded matching cost ₹${reloadedProduct?.cost} and price ₹${reloadedProduct?.currentPrice}.`
          : 'Reloaded product did not match written record.',
      });

      // (2) Accept a recommendation, reload, confirm decision persists & KPIs reflect it
      await this.resetToSampleData();
      const seededSnap = await this.loadWorkspaceSnapshot();
      const seededComputed = computeCatalogue(
        seededSnap.settings,
        seededSnap.products
      );
      const targetSku = seededComputed[0];
      await this.recordDecisionWithSnapshot({
        productId: targetSku.raw.id,
        productName: targetSku.raw.name,
        action: 'accepted',
        oldPrice: targetSku.raw.currentPrice,
        suggestedPrice: targetSku.recommendedPrice,
        appliedPrice: targetSku.recommendedPrice,
        confidence: targetSku.isLowConfidence ? 'Low' : 'High',
        reason: targetSku.reason,
        calculation: `Self-check accept`,
        marketMedian: targetSku.marketMedian,
        hasExistingHistory: targetSku.raw.priceHistory.length >= 2,
      });
      const reloadedAfterAccept = await this.loadWorkspaceSnapshot();
      const kpisAfterAccept = computePortfolioSummary(
        computeCatalogue(
          reloadedAfterAccept.settings,
          reloadedAfterAccept.products
        ),
        reloadedAfterAccept.decisionsMap
      );
      const check2 =
        reloadedAfterAccept.decisionsMap[targetSku.raw.id] === 'accepted' &&
        kpisAfterAccept.acceptedCount >= 1;
      results.push({
        id: 'db-accept-persist-kpi',
        title: 'Accept recommendation, reload state, and confirm KPIs reflect it',
        category: 'new',
        passed: check2,
        detail: check2
          ? `Reloaded decision "${reloadedAfterAccept.decisionsMap[targetSku.raw.id]}" for ${targetSku.raw.name}; acceptedCount = ${kpisAfterAccept.acceptedCount}.`
          : 'Accepted decision did not persist into reloaded KPIs.',
      });

      // (3) Export backup, clear, restore, confirm counts and checksum are identical
      const beforeBackup = await this.exportBackup(false);
      const beforeCounts = await this.getStoreCounts();
      for (const s of ALL_STORE_NAMES) {
        await this.clear(s);
      }
      await this.restoreBackup(beforeBackup, false);
      const afterBackup = await this.exportBackup(false);
      const afterCounts = await this.getStoreCounts();
      const countsMatch = ALL_STORE_NAMES.every(
        (s) => beforeCounts[s] === afterCounts[s]
      );
      const checksumMatch = beforeBackup.checksum === afterBackup.checksum;
      const check3 = countsMatch && checksumMatch;
      results.push({
        id: 'db-backup-clear-restore',
        title: 'Export backup, clear stores, restore, and confirm counts + checksum match',
        category: 'new',
        passed: check3,
        detail: check3
          ? `Checksum ${beforeBackup.checksum} and all 10 store counts matched after full clear and restore.`
          : `Mismatch after restore (before checksum ${beforeBackup.checksum}, after ${afterBackup.checksum}).`,
      });

      // (4) Every listing used in a median has a source and a date
      const allListings =
        await this.getAll<CompetitorListingDbRecord>('competitorListings');
      const snapshotForMedian = await this.loadWorkspaceSnapshot();
      const computedForMedian = computeCatalogue(
        snapshotForMedian.settings,
        snapshotForMedian.products
      );
      const missingRuleWorks =
        normalizeListingRecord({
          id: 'test-missing',
          productId: 'coconut-oil-1l',
          seller: 'Test',
          listingName: 'Test',
          price: 400,
          packSize: 1,
          unit: 'L',
          listedAt: '',
          collectedAt: '2026-12-11',
          sourceId: '',
          origin: 'sample',
          excluded: false,
          reason: null,
        }).excluded === true;
      const includedHaveSourceAndDate = computedForMedian.every((p) =>
        p.scoredCompetitors
          .filter((c) => c.includedInMedian)
          .every((c) => Boolean(c.source?.trim()) && Boolean(c.date?.trim()))
      );
      const check4 =
        allListings.length > 0 && includedHaveSourceAndDate && missingRuleWorks;
      results.push({
        id: 'db-listings-source-date',
        title: 'Every listing used in a market median has a source and a date',
        category: 'new',
        passed: check4,
        detail: check4
          ? `Verified all ${allListings.length} stored listings and confirmed listings missing source or date are marked excluded.`
          : 'Found a median listing missing source or date.',
      });

      // (5) No stored record contains a personal-data column name
      const dump = await this.exportBackup(false);
      const storedKeys: string[] = [];
      const inspectObjectKeys = (obj: unknown) => {
        if (!obj || typeof obj !== 'object') return;
        if (Array.isArray(obj)) {
          for (const item of obj) inspectObjectKeys(item);
          return;
        }
        for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
          storedKeys.push(k);
          if (v && typeof v === 'object') inspectObjectKeys(v);
        }
      };
      inspectObjectKeys(dump.stores);
      const offendingKeys = storedKeys.filter((k) =>
        isPersonalDataColumnName(k)
      );
      const check5 = offendingKeys.length === 0;
      results.push({
        id: 'db-no-personal-columns',
        title: 'No stored database record contains a personal-data column name',
        category: 'new',
        passed: check5,
        detail: check5
          ? `Inspected ${storedKeys.length} stored field keys across all 10 stores; 0 personal-data fields found.`
          : `Found disallowed keys: ${offendingKeys.join(', ')}`,
      });

      // (6) schemaVersion equals 1
      const schemaMeta = await this.get<MetaRecord>('meta', 'schemaVersion');
      const check6 = schemaMeta?.value === 1;
      results.push({
        id: 'db-schema-version-1',
        title: 'Database schemaVersion in meta store equals 1',
        category: 'new',
        passed: check6,
        detail: `meta.schemaVersion = ${String(schemaMeta?.value)}.`,
      });

      // (7) Fallback mode: simulate a storage failure and confirm app still works and shows banner
      const simRepo = new PricePulseIndexedDbRepository();
      simRepo.setForceFailureMode(true);
      await simRepo.seedSampleData(false);
      const simSnap = await simRepo.loadWorkspaceSnapshot();
      const simStatus = simRepo.getStorageStatus();
      const check7 =
        simStatus.isFallback &&
        simStatus.bannerMessage ===
          'Saving is off in this browser. Your changes will be lost when you close the tab.' &&
        simSnap.products.length === CATALOGUE_PRODUCTS.length;
      results.push({
        id: 'db-fallback-mode-banner',
        title: 'Simulated storage failure keeps app working and shows fallback banner',
        category: 'new',
        passed: check7,
        detail: check7
          ? `In-memory fallback served ${simSnap.products.length} products and surfaced "${simStatus.bannerMessage}".`
          : 'Fallback mode simulation failed.',
      });

      // (8) After "Reset to sample data" the counts equal the seed counts
      await this.resetToSampleData();
      const resetCounts = await this.getStoreCounts();
      const seedExpected = this.buildSeedRecords();
      const check8 =
        resetCounts.products === seedExpected.products.length &&
        resetCounts.salesHistory === seedExpected.salesHistory.length &&
        resetCounts.priceHistory === seedExpected.priceHistory.length &&
        resetCounts.competitorListings ===
          seedExpected.competitorListings.length &&
        resetCounts.sources === seedExpected.sources.length &&
        resetCounts.decisions === 0;
      results.push({
        id: 'db-reset-seed-counts',
        title: 'After "Reset to sample data" store counts match exact seed counts',
        category: 'new',
        passed: check8,
        detail: `products=${resetCounts.products} (${seedExpected.products.length}), salesHistory=${resetCounts.salesHistory}, priceHistory=${resetCounts.priceHistory}, listings=${resetCounts.competitorListings}, sources=${resetCounts.sources}, decisions=${resetCounts.decisions}.`,
      });
    } finally {
      await this.restoreBackup(preCheckBackup, false);
    }

    return results;
  }
}

function structuredCloneSafe<T>(val: T): T {
  try {
    return typeof structuredClone === 'function'
      ? structuredClone(val)
      : (JSON.parse(JSON.stringify(val)) as T);
  } catch {
    return val;
  }
}

export const pricePulseRepo = new PricePulseIndexedDbRepository();
