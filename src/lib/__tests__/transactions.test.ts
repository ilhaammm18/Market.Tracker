import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  createTransactionRecord,
  appendTransaction,
  deleteTransaction,
  filterTransactionsByType,
  summarizeTransactions,
  exportTransactionsToCSV,
  loadTransactions,
} from "@/lib/transactions";
import { FX_RATES_TO_IDR } from "@/lib/portfolio";
import { PortfolioTransaction } from "@/types/stock";

function setupMockLocalStorage() {
  const store = new Map<string, string>();
  const storageMock = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", storageMock);
  return store;
}

describe("transactions.ts — Logging, Filtering, Summary & CSV Export", () => {
  beforeEach(() => {
    setupMockLocalStorage();
  });

  it("creates BUY, SELL, and DIVIDEND records with automatic IDR conversion", () => {
    const buyUsd = createTransactionRecord({
      ticker: "nvda",
      type: "BUY",
      quantity: 10,
      price: 100,
      currency: "usd",
      note: "Akumulasi awal",
    });

    expect(buyUsd.ticker).toBe("NVDA");
    expect(buyUsd.currency).toBe("USD");
    expect(buyUsd.totalIdr).toBe(Math.round(10 * 100 * FX_RATES_TO_IDR.USD));
    expect(buyUsd.note).toBe("Akumulasi awal");

    const dividendIdr = createTransactionRecord({
      ticker: "BBCA.JK",
      type: "DIVIDEND",
      quantity: 5000,
      price: 270,
      currency: "IDR",
    });

    expect(dividendIdr.type).toBe("DIVIDEND");
    expect(dividendIdr.totalIdr).toBe(1_350_000);
  });

  it("appends, deletes, and persists transactions in newest-first order", () => {
    let list: PortfolioTransaction[] = [];

    list = appendTransaction(list, {
      ticker: "BBCA.JK",
      type: "BUY",
      quantity: 1000,
      price: 9500,
      currency: "IDR",
      timestamp: "2026-12-01T10:00:00.000Z",
    });

    list = appendTransaction(list, {
      ticker: "BBCA.JK",
      type: "SELL",
      quantity: 500,
      price: 10200,
      currency: "IDR",
      timestamp: "2026-12-05T10:00:00.000Z",
    });

    expect(list).toHaveLength(2);
    expect(list[0].type).toBe("SELL"); // newest first
    expect(loadTransactions()).toHaveLength(2);

    const remaining = deleteTransaction(list, list[0].id);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].type).toBe("BUY");
    expect(loadTransactions()).toHaveLength(1);
  });

  it("filters transactions by type and summarizes totals per category", () => {
    const records: PortfolioTransaction[] = [
      createTransactionRecord({
        ticker: "BBCA.JK",
        type: "BUY",
        quantity: 1000,
        price: 10000,
        currency: "IDR",
      }),
      createTransactionRecord({
        ticker: "BBCA.JK",
        type: "SELL",
        quantity: 200,
        price: 11000,
        currency: "IDR",
      }),
      createTransactionRecord({
        ticker: "BBCA.JK",
        type: "DIVIDEND",
        quantity: 800,
        price: 250,
        currency: "IDR",
      }),
    ];

    expect(filterTransactionsByType(records, "ALL")).toHaveLength(3);
    expect(filterTransactionsByType(records, "BUY")).toHaveLength(1);
    expect(filterTransactionsByType(records, "SELL")).toHaveLength(1);
    expect(filterTransactionsByType(records, "DIVIDEND")).toHaveLength(1);

    const stats = summarizeTransactions(records);
    expect(stats.totalCount).toBe(3);
    expect(stats.totalBuyIdr).toBe(10_000_000);
    expect(stats.totalSellIdr).toBe(2_200_000);
    expect(stats.totalDividendIdr).toBe(200_000);
  });

  it("exports valid RFC-compliant CSV escaping commas and double quotes", () => {
    const tx = createTransactionRecord({
      ticker: "BBCA.JK",
      type: "DIVIDEND",
      quantity: 5000,
      price: 270,
      currency: "IDR",
      timestamp: "2026-12-09T08:00:00.000Z",
      note: 'Dividen final, "Q4" 2026',
    });

    const csv = exportTransactionsToCSV([tx]);
    const lines = csv.split("\n");

    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      "ID,Timestamp,Ticker,Type,Quantity,Price,Currency,Total_IDR,Note"
    );
    expect(lines[1]).toContain("BBCA.JK,DIVIDEND,5000,270,IDR,1350000");
    expect(lines[1]).toContain('"Dividen final, ""Q4"" 2026"');
  });
});
