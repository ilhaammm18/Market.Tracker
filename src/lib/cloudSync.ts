import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PortfolioItem,
  PortfolioTransaction,
  PriceAlertItem,
  RiskProfileType,
  TransactionType,
  PriceAlertCondition,
} from "@/types/stock";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  PORTFOLIO_STORAGE_KEY,
  loadPortfolio,
  getCurrencySymbolByCode,
} from "@/lib/portfolio";
import {
  TRANSACTIONS_STORAGE_KEY,
  loadTransactions,
  sortTransactionsNewestFirst,
} from "@/lib/transactions";
import { PRICE_ALERTS_STORAGE_KEY, loadPriceAlerts } from "@/lib/alerts";

export const WATCHLIST_STORAGE_KEY = "gsi_watchlist";
export const RISK_PROFILE_STORAGE_KEY = "gsi_risk_profile_v1";
export const CLOUD_MIGRATED_KEY_PREFIX = "gsi_cloud_migrated_v1_";

export interface DbPortfolioPositionRow {
  user_id: string;
  ticker: string;
  name: string;
  exchange: string;
  quantity: number;
  avg_price: number;
  currency: string;
  asset_class: string;
  updated_at?: string;
}

export interface DbTransactionRow {
  id: string;
  user_id: string;
  ticker: string;
  type: TransactionType;
  quantity: number;
  price: number;
  currency: string;
  total_idr: number;
  timestamp: string;
  note: string | null;
}

export interface DbWatchlistRow {
  user_id: string;
  ticker: string;
  created_at?: string;
}

export interface DbPriceAlertRow {
  id: string;
  user_id: string;
  ticker: string;
  name: string;
  target_price: number;
  condition: PriceAlertCondition;
  currency: string;
  currency_symbol: string;
  active: boolean;
  triggered_at: string | null;
  created_at?: string;
}

export interface DbUserPreferencesRow {
  user_id: string;
  risk_profile: RiskProfileType;
  updated_at?: string;
}

export interface CloudUserData {
  portfolio: PortfolioItem[];
  transactions: PortfolioTransaction[];
  watchlist: string[];
  priceAlerts: PriceAlertItem[];
  riskProfile: RiskProfileType;
}

export interface CloudMigrationResult {
  success: boolean;
  migratedCounts: {
    portfolio: number;
    transactions: number;
    watchlist: number;
    priceAlerts: number;
  };
  mergedData?: CloudUserData;
  error?: string;
}

const VALID_RISK_PROFILES = new Set<RiskProfileType>([
  "Moderate",
  "Volatile",
  "Aggressive",
]);

export function normalizeRiskProfile(val: unknown): RiskProfileType {
  if (typeof val === "string" && VALID_RISK_PROFILES.has(val as RiskProfileType)) {
    return val as RiskProfileType;
  }
  return "Moderate";
}

export function loadLocalRiskProfile(): RiskProfileType {
  if (typeof window === "undefined") return "Moderate";
  try {
    return normalizeRiskProfile(localStorage.getItem(RISK_PROFILE_STORAGE_KEY));
  } catch {
    return "Moderate";
  }
}

export function saveLocalRiskProfile(profile: RiskProfileType): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RISK_PROFILE_STORAGE_KEY, profile);
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// Pure Payload Mappers (App Domain <-> Supabase PostgreSQL Rows)
// ============================================================================

export function mapPortfolioItemToDbRow(
  item: PortfolioItem,
  userId: string
): DbPortfolioPositionRow {
  const ticker = item.ticker.trim().toUpperCase();
  const currency = (item.currency || "IDR").trim().toUpperCase();
  const assetClass = (item.assetType || item.exchange || "IDX")
    .trim()
    .toUpperCase();

  return {
    user_id: userId,
    ticker,
    name: item.name?.trim() || ticker,
    exchange: (item.exchange || assetClass).trim().toUpperCase(),
    quantity: Number(Number(item.quantity).toFixed(6)),
    avg_price: Number(Number(item.avgBuyPrice).toFixed(4)),
    currency,
    asset_class: assetClass,
  };
}

export function mapDbRowToPortfolioItem(
  row: DbPortfolioPositionRow
): PortfolioItem {
  const ticker = row.ticker.trim().toUpperCase();
  return {
    id: `cloud-${ticker}`,
    ticker,
    name: row.name || ticker,
    exchange: row.exchange || row.asset_class || "GLOBAL",
    quantity: Number(row.quantity),
    avgBuyPrice: Number(row.avg_price),
    currency: (row.currency || "IDR").toUpperCase(),
    assetType: row.asset_class || row.exchange || "IDX",
  };
}

export function mapTransactionToDbRow(
  tx: PortfolioTransaction,
  userId: string
): DbTransactionRow {
  return {
    id: tx.id,
    user_id: userId,
    ticker: tx.ticker.trim().toUpperCase(),
    type: tx.type,
    quantity: Number(Number(tx.quantity).toFixed(6)),
    price: Number(Number(tx.price).toFixed(4)),
    currency: (tx.currency || "IDR").trim().toUpperCase(),
    total_idr: Math.round(Number(tx.totalIdr) || 0),
    timestamp: tx.timestamp || new Date().toISOString(),
    note: tx.note?.trim() || null,
  };
}

export function mapDbRowToTransaction(
  row: DbTransactionRow
): PortfolioTransaction {
  return {
    id: row.id,
    ticker: row.ticker.trim().toUpperCase(),
    type: row.type,
    quantity: Number(row.quantity),
    price: Number(row.price),
    currency: (row.currency || "IDR").toUpperCase(),
    totalIdr: Math.round(Number(row.total_idr) || 0),
    timestamp: row.timestamp,
    note: row.note || undefined,
  };
}

export function mapWatchlistToDbRows(
  tickers: string[],
  userId: string
): DbWatchlistRow[] {
  const unique = Array.from(
    new Set(
      tickers
        .map((t) => t.trim().toUpperCase())
        .filter((t) => t.length > 0)
    )
  );
  return unique.map((ticker) => ({
    user_id: userId,
    ticker,
  }));
}

export function mapDbRowsToWatchlist(rows: DbWatchlistRow[]): string[] {
  return Array.from(
    new Set(
      rows
        .map((r) => r.ticker.trim().toUpperCase())
        .filter((t) => t.length > 0)
    )
  );
}

export function mapPriceAlertToDbRow(
  alert: PriceAlertItem,
  userId: string
): DbPriceAlertRow {
  const currency = (alert.currency || "USD").trim().toUpperCase();
  return {
    id: alert.id,
    user_id: userId,
    ticker: alert.ticker.trim().toUpperCase(),
    name: alert.name?.trim() || alert.ticker.trim().toUpperCase(),
    target_price: Number(Number(alert.targetPrice).toFixed(4)),
    condition: alert.condition,
    currency,
    currency_symbol: alert.currencySymbol || getCurrencySymbolByCode(currency),
    active: true,
    triggered_at: null,
    created_at: alert.createdAt || new Date().toISOString(),
  };
}

export function mapDbRowToPriceAlert(row: DbPriceAlertRow): PriceAlertItem {
  const currency = (row.currency || "USD").toUpperCase();
  return {
    id: row.id,
    ticker: row.ticker.trim().toUpperCase(),
    name: row.name || row.ticker.trim().toUpperCase(),
    condition: row.condition,
    targetPrice: Number(row.target_price),
    currency,
    currencySymbol: row.currency_symbol || getCurrencySymbolByCode(currency),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

// ============================================================================
// Pure Deduplication Helpers for Safe Local-to-Cloud Migration
// ============================================================================

export function deduplicatePortfolioPositions(
  localItems: PortfolioItem[],
  cloudItems: PortfolioItem[]
): PortfolioItem[] {
  const byTicker = new Map<string, PortfolioItem>();

  for (const c of cloudItems) {
    byTicker.set(c.ticker.trim().toUpperCase(), c);
  }
  for (const l of localItems) {
    const key = l.ticker.trim().toUpperCase();
    if (!byTicker.has(key)) {
      byTicker.set(key, { ...l, ticker: key });
    }
  }

  return Array.from(byTicker.values());
}

export function deduplicateTransactions(
  localTx: PortfolioTransaction[],
  cloudTx: PortfolioTransaction[]
): PortfolioTransaction[] {
  const seenIds = new Set<string>();
  const seenFingerprints = new Set<string>();
  const merged: PortfolioTransaction[] = [];

  const fingerprint = (tx: PortfolioTransaction) =>
    `${tx.ticker.trim().toUpperCase()}|${tx.type}|${tx.quantity}|${tx.price}|${tx.timestamp}`;

  for (const tx of [...cloudTx, ...localTx]) {
    const fp = fingerprint(tx);
    if (seenIds.has(tx.id) || seenFingerprints.has(fp)) continue;
    seenIds.add(tx.id);
    seenFingerprints.add(fp);
    merged.push(tx);
  }

  return sortTransactionsNewestFirst(merged);
}

export function deduplicateWatchlist(
  localTickers: string[],
  cloudTickers: string[]
): string[] {
  return Array.from(
    new Set(
      [...cloudTickers, ...localTickers]
        .map((t) => t.trim().toUpperCase())
        .filter((t) => t.length > 0)
    )
  );
}

export function deduplicatePriceAlerts(
  localAlerts: PriceAlertItem[],
  cloudAlerts: PriceAlertItem[]
): PriceAlertItem[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const merged: PriceAlertItem[] = [];

  for (const alert of [...cloudAlerts, ...localAlerts]) {
    const key = `${alert.ticker.trim().toUpperCase()}|${alert.condition}|${alert.targetPrice}`;
    if (seenIds.has(alert.id) || seenKeys.has(key)) continue;
    seenIds.add(alert.id);
    seenKeys.add(key);
    merged.push(alert);
  }

  return merged;
}

/**
 * Checks whether the current browser has localStorage data that can be migrated
 * to the authenticated user's Supabase account.
 */
export function hasMigratableLocalData(userId: string): boolean {
  if (typeof window === "undefined" || !userId) return false;
  try {
    const alreadyMigrated = localStorage.getItem(
      `${CLOUD_MIGRATED_KEY_PREFIX}${userId}`
    );
    if (alreadyMigrated === "true") return false;

    const hasPortfolio = Boolean(localStorage.getItem(PORTFOLIO_STORAGE_KEY));
    const hasTx = Boolean(localStorage.getItem(TRANSACTIONS_STORAGE_KEY));
    const hasWatchlist = Boolean(localStorage.getItem(WATCHLIST_STORAGE_KEY));
    const hasAlerts = Boolean(localStorage.getItem(PRICE_ALERTS_STORAGE_KEY));

    return hasPortfolio || hasTx || hasWatchlist || hasAlerts;
  } catch {
    return false;
  }
}

export function markLocalDataMigrated(userId: string): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    localStorage.setItem(`${CLOUD_MIGRATED_KEY_PREFIX}${userId}`, "true");
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// Supabase Pull / Push Operations (No-op safely in Guest Mode)
// ============================================================================

function resolveClient(
  injected?: SupabaseClient | null
): SupabaseClient | null {
  if (injected !== undefined) return injected;
  if (!isSupabaseConfigured()) return null;
  return createSupabaseBrowserClient();
}

export async function pullCloudUserData(
  userId: string,
  injectedClient?: SupabaseClient | null
): Promise<CloudUserData | null> {
  const supabase = resolveClient(injectedClient);
  if (!supabase || !userId) return null;

  try {
    const [posRes, txRes, wlRes, alertRes, prefRes] = await Promise.all([
      supabase
        .from("portfolio_positions")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", userId)
        .order("timestamp", { ascending: false }),
      supabase
        .from("watchlists")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("price_alerts")
        .select("*")
        .eq("user_id", userId)
        .eq("active", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("user_preferences")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    const portfolio = Array.isArray(posRes.data)
      ? (posRes.data as DbPortfolioPositionRow[]).map(mapDbRowToPortfolioItem)
      : [];
    const transactions = Array.isArray(txRes.data)
      ? sortTransactionsNewestFirst(
          (txRes.data as DbTransactionRow[]).map(mapDbRowToTransaction)
        )
      : [];
    const watchlist = Array.isArray(wlRes.data)
      ? mapDbRowsToWatchlist(wlRes.data as DbWatchlistRow[])
      : [];
    const priceAlerts = Array.isArray(alertRes.data)
      ? (alertRes.data as DbPriceAlertRow[]).map(mapDbRowToPriceAlert)
      : [];
    const riskProfile = normalizeRiskProfile(
      (prefRes.data as DbUserPreferencesRow | null)?.risk_profile
    );

    return {
      portfolio,
      transactions,
      watchlist,
      priceAlerts,
      riskProfile,
    };
  } catch {
    return null;
  }
}

export async function pushPortfolioPositions(
  userId: string,
  items: PortfolioItem[],
  injectedClient?: SupabaseClient | null
): Promise<boolean> {
  const supabase = resolveClient(injectedClient);
  if (!supabase || !userId) return false;

  try {
    const rows = items.map((item) => mapPortfolioItemToDbRow(item, userId));
    const currentTickers = new Set(rows.map((r) => r.ticker));

    const { data: existingRows } = await supabase
      .from("portfolio_positions")
      .select("ticker")
      .eq("user_id", userId);

    const toDelete = Array.isArray(existingRows)
      ? existingRows
          .map((r: { ticker: string }) => r.ticker)
          .filter((t) => !currentTickers.has(t.toUpperCase()))
      : [];

    if (toDelete.length > 0) {
      await supabase
        .from("portfolio_positions")
        .delete()
        .eq("user_id", userId)
        .in("ticker", toDelete);
    }

    if (rows.length > 0) {
      const { error } = await supabase
        .from("portfolio_positions")
        .upsert(rows, { onConflict: "user_id,ticker" });
      if (error) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function pushTransactions(
  userId: string,
  transactions: PortfolioTransaction[],
  injectedClient?: SupabaseClient | null
): Promise<boolean> {
  const supabase = resolveClient(injectedClient);
  if (!supabase || !userId) return false;

  try {
    const rows = transactions.map((tx) => mapTransactionToDbRow(tx, userId));
    const currentIds = new Set(rows.map((r) => r.id));

    const { data: existingRows } = await supabase
      .from("transactions")
      .select("id")
      .eq("user_id", userId);

    const toDelete = Array.isArray(existingRows)
      ? existingRows
          .map((r: { id: string }) => r.id)
          .filter((id) => !currentIds.has(id))
      : [];

    if (toDelete.length > 0) {
      await supabase
        .from("transactions")
        .delete()
        .eq("user_id", userId)
        .in("id", toDelete);
    }

    if (rows.length > 0) {
      const { error } = await supabase
        .from("transactions")
        .upsert(rows, { onConflict: "id" });
      if (error) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function pushWatchlist(
  userId: string,
  tickers: string[],
  injectedClient?: SupabaseClient | null
): Promise<boolean> {
  const supabase = resolveClient(injectedClient);
  if (!supabase || !userId) return false;

  try {
    const rows = mapWatchlistToDbRows(tickers, userId);
    const currentTickers = new Set(rows.map((r) => r.ticker));

    const { data: existingRows } = await supabase
      .from("watchlists")
      .select("ticker")
      .eq("user_id", userId);

    const toDelete = Array.isArray(existingRows)
      ? existingRows
          .map((r: { ticker: string }) => r.ticker)
          .filter((t) => !currentTickers.has(t.toUpperCase()))
      : [];

    if (toDelete.length > 0) {
      await supabase
        .from("watchlists")
        .delete()
        .eq("user_id", userId)
        .in("ticker", toDelete);
    }

    if (rows.length > 0) {
      const { error } = await supabase
        .from("watchlists")
        .upsert(rows, { onConflict: "user_id,ticker" });
      if (error) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function pushPriceAlerts(
  userId: string,
  alerts: PriceAlertItem[],
  injectedClient?: SupabaseClient | null
): Promise<boolean> {
  const supabase = resolveClient(injectedClient);
  if (!supabase || !userId) return false;

  try {
    const rows = alerts.map((a) => mapPriceAlertToDbRow(a, userId));
    const currentIds = new Set(rows.map((r) => r.id));

    const { data: existingRows } = await supabase
      .from("price_alerts")
      .select("id")
      .eq("user_id", userId);

    const toDelete = Array.isArray(existingRows)
      ? existingRows
          .map((r: { id: string }) => r.id)
          .filter((id) => !currentIds.has(id))
      : [];

    if (toDelete.length > 0) {
      await supabase
        .from("price_alerts")
        .delete()
        .eq("user_id", userId)
        .in("id", toDelete);
    }

    if (rows.length > 0) {
      const { error } = await supabase
        .from("price_alerts")
        .upsert(rows, { onConflict: "id" });
      if (error) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function pushUserPreferences(
  userId: string,
  riskProfile: RiskProfileType,
  injectedClient?: SupabaseClient | null
): Promise<boolean> {
  const supabase = resolveClient(injectedClient);
  if (!supabase || !userId) return false;

  try {
    const { error } = await supabase.from("user_preferences").upsert(
      {
        user_id: userId,
        risk_profile: normalizeRiskProfile(riskProfile),
      },
      { onConflict: "user_id" }
    );
    return !error;
  } catch {
    return false;
  }
}

/**
 * Migrates localStorage data (portfolio, transactions, watchlist, price alerts, risk profile)
 * safely into Supabase for the authenticated user with basic deduplication.
 */
export async function migrateLocalDataToCloud(
  userId: string,
  injectedClient?: SupabaseClient | null
): Promise<CloudMigrationResult> {
  const supabase = resolveClient(injectedClient);
  if (!supabase || !userId) {
    return {
      success: false,
      migratedCounts: { portfolio: 0, transactions: 0, watchlist: 0, priceAlerts: 0 },
      error: "Koneksi Supabase tidak tersedia atau pengguna belum login.",
    };
  }

  try {
    const localPortfolio = loadPortfolio();
    const localTransactions = loadTransactions();
    const localAlerts = loadPriceAlerts();
    const localRiskProfile = loadLocalRiskProfile();

    let localWatchlist: string[] = [];
    if (typeof window !== "undefined") {
      try {
        const rawWl = localStorage.getItem(WATCHLIST_STORAGE_KEY);
        if (rawWl) {
          const parsed = JSON.parse(rawWl);
          if (Array.isArray(parsed)) localWatchlist = parsed;
        }
      } catch {
        localWatchlist = [];
      }
    }

    const existingCloud = (await pullCloudUserData(userId, supabase)) || {
      portfolio: [],
      transactions: [],
      watchlist: [],
      priceAlerts: [],
      riskProfile: localRiskProfile,
    };

    const mergedPortfolio = deduplicatePortfolioPositions(
      localPortfolio,
      existingCloud.portfolio
    );
    const mergedTransactions = deduplicateTransactions(
      localTransactions,
      existingCloud.transactions
    );
    const mergedWatchlist = deduplicateWatchlist(
      localWatchlist,
      existingCloud.watchlist
    );
    const mergedAlerts = deduplicatePriceAlerts(
      localAlerts,
      existingCloud.priceAlerts
    );

    const [okPos, okTx, okWl, okAlerts, okPref] = await Promise.all([
      pushPortfolioPositions(userId, mergedPortfolio, supabase),
      pushTransactions(userId, mergedTransactions, supabase),
      pushWatchlist(userId, mergedWatchlist, supabase),
      pushPriceAlerts(userId, mergedAlerts, supabase),
      pushUserPreferences(userId, localRiskProfile, supabase),
    ]);

    if (!okPos || !okTx || !okWl || !okAlerts || !okPref) {
      return {
        success: false,
        migratedCounts: {
          portfolio: 0,
          transactions: 0,
          watchlist: 0,
          priceAlerts: 0,
        },
        error:
          "Sebagian data gagal diunggah ke Supabase. Pastikan tabel & kebijakan RLS di supabase/schema.sql telah dijalankan.",
      };
    }

    markLocalDataMigrated(userId);

    return {
      success: true,
      migratedCounts: {
        portfolio: mergedPortfolio.length,
        transactions: mergedTransactions.length,
        watchlist: mergedWatchlist.length,
        priceAlerts: mergedAlerts.length,
      },
      mergedData: {
        portfolio: mergedPortfolio,
        transactions: mergedTransactions,
        watchlist: mergedWatchlist,
        priceAlerts: mergedAlerts,
        riskProfile: localRiskProfile,
      },
    };
  } catch {
    return {
      success: false,
      migratedCounts: { portfolio: 0, transactions: 0, watchlist: 0, priceAlerts: 0 },
      error: "Terjadi kesalahan saat memigrasikan data lokal ke cloud.",
    };
  }
}
