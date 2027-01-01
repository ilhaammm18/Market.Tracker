import {
  PortfolioTransaction,
  TransactionType,
  TransactionFilterType,
} from "@/types/stock";
import { convertToIDR } from "@/lib/portfolio";

export const TRANSACTIONS_STORAGE_KEY = "gsi_portfolio_transactions_v1";

export interface NewTransactionInput {
  ticker: string;
  type: TransactionType;
  quantity: number;
  price: number;
  currency: string;
  totalIdr?: number;
  timestamp?: string;
  note?: string;
}

export interface TransactionSummaryStats {
  totalCount: number;
  totalBuyIdr: number;
  totalSellIdr: number;
  totalDividendIdr: number;
}

/**
 * Default seed transaction history aligned with the default seed portfolio
 * (BBCA.JK, NVDA, BTC-USD) so the log is informative on first launch.
 */
export const DEFAULT_TRANSACTIONS: PortfolioTransaction[] = [
  {
    id: "tx-seed-div-bbca",
    ticker: "BBCA.JK",
    type: "DIVIDEND",
    quantity: 5000,
    price: 270,
    currency: "IDR",
    totalIdr: 1350000,
    timestamp: "2026-11-28T09:15:00.000Z",
    note: "Dividen tunai tahunan BBCA (Rp 270/lembar)",
  },
  {
    id: "tx-seed-buy-btc",
    ticker: "BTC-USD",
    type: "BUY",
    quantity: 0.035,
    price: 82500,
    currency: "USD",
    totalIdr: Math.round(convertToIDR(0.035 * 82500, "USD")),
    timestamp: "2026-11-20T14:30:00.000Z",
    note: "Akumulasi awal aset kripto BTC",
  },
  {
    id: "tx-seed-buy-nvda",
    ticker: "NVDA",
    type: "BUY",
    quantity: 15,
    price: 124.5,
    currency: "USD",
    totalIdr: Math.round(convertToIDR(15 * 124.5, "USD")),
    timestamp: "2026-11-12T16:00:00.000Z",
    note: "Pembelian saham AI global NASDAQ",
  },
  {
    id: "tx-seed-buy-bbca",
    ticker: "BBCA.JK",
    type: "BUY",
    quantity: 5000,
    price: 9750,
    currency: "IDR",
    totalIdr: 48750000,
    timestamp: "2026-11-05T03:00:00.000Z",
    note: "Posisi awal 50 Lot saham blue-chip IDX",
  },
];

/**
 * Sorts transactions in reverse chronological order (newest first)
 */
export function sortTransactionsNewestFirst(
  items: PortfolioTransaction[]
): PortfolioTransaction[] {
  return [...items].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

/**
 * Loads transaction history from localStorage (seeds default logs only on first run)
 */
export function loadTransactions(): PortfolioTransaction[] {
  if (typeof window === "undefined") {
    return DEFAULT_TRANSACTIONS;
  }

  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        TRANSACTIONS_STORAGE_KEY,
        JSON.stringify(DEFAULT_TRANSACTIONS)
      );
      return DEFAULT_TRANSACTIONS;
    }

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return sortTransactionsNewestFirst(parsed);
    }
  } catch {
    // Fallback to default seed
  }

  return DEFAULT_TRANSACTIONS;
}

/**
 * Persists transaction logs to localStorage
 */
export function saveTransactions(items: PortfolioTransaction[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Creates a normalized PortfolioTransaction record with auto-calculated IDR total
 */
export function createTransactionRecord(
  input: NewTransactionInput
): PortfolioTransaction {
  const safeQty =
    Number.isFinite(input.quantity) && input.quantity > 0 ? input.quantity : 0;
  const safePrice =
    Number.isFinite(input.price) && input.price > 0 ? input.price : 0;
  const currency = (input.currency || "IDR").trim().toUpperCase();
  const computedIdr = Math.round(convertToIDR(safeQty * safePrice, currency));

  return {
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ticker: input.ticker.trim().toUpperCase(),
    type: input.type,
    quantity: Number(safeQty.toFixed(6)),
    price: Number(safePrice.toFixed(4)),
    currency,
    totalIdr:
      typeof input.totalIdr === "number" && Number.isFinite(input.totalIdr)
        ? Math.round(input.totalIdr)
        : computedIdr,
    timestamp: input.timestamp || new Date().toISOString(),
    note: input.note?.trim() || undefined,
  };
}

/**
 * Prepends a new transaction record and persists to localStorage
 */
export function appendTransaction(
  existing: PortfolioTransaction[],
  input: NewTransactionInput
): PortfolioTransaction[] {
  const record = createTransactionRecord(input);
  const next = sortTransactionsNewestFirst([record, ...existing]);
  saveTransactions(next);
  return next;
}

/**
 * Removes a transaction by ID and persists to localStorage
 */
export function deleteTransaction(
  existing: PortfolioTransaction[],
  id: string
): PortfolioTransaction[] {
  const next = existing.filter((tx) => tx.id !== id);
  saveTransactions(next);
  return next;
}

/**
 * Filters transaction logs by type (ALL | BUY | SELL | DIVIDEND)
 */
export function filterTransactionsByType(
  transactions: PortfolioTransaction[],
  filterType: TransactionFilterType
): PortfolioTransaction[] {
  if (filterType === "ALL") return transactions;
  return transactions.filter((tx) => tx.type === filterType);
}

/**
 * Summarizes transaction totals in IDR grouped by type
 */
export function summarizeTransactions(
  transactions: PortfolioTransaction[]
): TransactionSummaryStats {
  let totalBuyIdr = 0;
  let totalSellIdr = 0;
  let totalDividendIdr = 0;

  for (const tx of transactions) {
    const val = Number.isFinite(tx.totalIdr) ? tx.totalIdr : 0;
    if (tx.type === "BUY") totalBuyIdr += val;
    else if (tx.type === "SELL") totalSellIdr += val;
    else if (tx.type === "DIVIDEND") totalDividendIdr += val;
  }

  return {
    totalCount: transactions.length,
    totalBuyIdr: Math.round(totalBuyIdr),
    totalSellIdr: Math.round(totalSellIdr),
    totalDividendIdr: Math.round(totalDividendIdr),
  };
}

/**
 * Generates an RFC-compliant CSV string of the transaction history
 */
export function exportTransactionsToCSV(
  transactions: PortfolioTransaction[]
): string {
  const headers = [
    "ID",
    "Timestamp",
    "Ticker",
    "Type",
    "Quantity",
    "Price",
    "Currency",
    "Total_IDR",
    "Note",
  ];

  const escapeCsvCell = (val: string | number | undefined): string => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) =>
    [
      tx.id,
      tx.timestamp,
      tx.ticker,
      tx.type,
      tx.quantity,
      tx.price,
      tx.currency,
      Math.round(tx.totalIdr),
      tx.note || "",
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

/**
 * Triggers a browser CSV file download for transaction history
 */
export function triggerTransactionsCsvDownload(
  transactions: PortfolioTransaction[]
): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const content = exportTransactionsToCSV(transactions);
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `market-tracker-transactions-${dateStamp}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Formats an ISO timestamp into a compact Indonesian date/time display
 */
export function formatTransactionDate(isoTimestamp: string): string {
  try {
    const d = new Date(isoTimestamp);
    if (Number.isNaN(d.getTime())) return isoTimestamp;
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoTimestamp;
  }
}
