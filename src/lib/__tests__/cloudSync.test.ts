import { describe, it, expect, beforeEach, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseConfig,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  mapPortfolioItemToDbRow,
  mapDbRowToPortfolioItem,
  mapTransactionToDbRow,
  mapDbRowToTransaction,
  mapWatchlistToDbRows,
  mapDbRowsToWatchlist,
  mapPriceAlertToDbRow,
  mapDbRowToPriceAlert,
  normalizeRiskProfile,
  deduplicatePortfolioPositions,
  deduplicateTransactions,
  deduplicateWatchlist,
  deduplicatePriceAlerts,
  pullCloudUserData,
  migrateLocalDataToCloud,
  hasMigratableLocalData,
  WATCHLIST_STORAGE_KEY,
} from "@/lib/cloudSync";
import { PORTFOLIO_STORAGE_KEY } from "@/lib/portfolio";
import { TRANSACTIONS_STORAGE_KEY } from "@/lib/transactions";
import { PRICE_ALERTS_STORAGE_KEY } from "@/lib/alerts";
import {
  PortfolioItem,
  PortfolioTransaction,
  PriceAlertItem,
} from "@/types/stock";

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

/**
 * Offline mocked SupabaseClient builder for deterministic cloudSync tests
 */
function createMockSupabaseClient(tableData: Record<string, unknown[]> = {}) {
  const upserts: Record<string, unknown[]> = {};

  const mockClient = {
    from: (table: string) => {
      const rows = tableData[table] || [];
      return {
        select: () => ({
          eq: () => ({
            order: async () => ({ data: rows, error: null }),
            eq: () => ({
              order: async () => ({ data: rows, error: null }),
            }),
            maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
            then: (resolve: (val: { data: unknown[]; error: null }) => void) =>
              resolve({ data: rows, error: null }),
          }),
        }),
        upsert: async (payload: unknown) => {
          upserts[table] = Array.isArray(payload) ? payload : [payload];
          return { data: payload, error: null };
        },
        delete: () => ({
          eq: () => ({
            in: async () => ({ error: null }),
          }),
        }),
      };
    },
  } as unknown as SupabaseClient;

  return { mockClient, upserts };
}

describe("supabase/client.ts — Environment Guard & Guest Mode Safety", () => {
  it("returns false when env vars are missing, placeholders, or invalid URLs", () => {
    expect(isSupabaseConfigured({})).toBe(false);
    expect(
      isSupabaseConfigured({
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      })
    ).toBe(false);
    expect(
      isSupabaseConfigured({
        NEXT_PUBLIC_SUPABASE_URL: "https://your-project-ref.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "your-supabase-anon-public-key",
      })
    ).toBe(false);
    expect(
      isSupabaseConfigured({
        NEXT_PUBLIC_SUPABASE_URL: "not-a-valid-url",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
      })
    ).toBe(false);
  });

  it("returns true and normalized config when valid Supabase env vars are provided", () => {
    const env = {
      NEXT_PUBLIC_SUPABASE_URL: "https://abcd1234.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test",
    };
    expect(isSupabaseConfigured(env)).toBe(true);
    expect(getSupabaseConfig(env)).toEqual({
      url: "https://abcd1234.supabase.co",
      anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test",
    });
  });
});

describe("cloudSync.ts — Payload Mappers & Deduplication", () => {
  const userId = "user-uuid-1234";

  it("maps PortfolioItem <-> DbPortfolioPositionRow cleanly", () => {
    const item: PortfolioItem = {
      id: "pos-1",
      ticker: "bbca.jk",
      name: "PT Bank Central Asia Tbk",
      exchange: "idx",
      quantity: 5000,
      avgBuyPrice: 9750,
      currency: "idr",
      assetType: "idx",
    };

    const row = mapPortfolioItemToDbRow(item, userId);
    expect(row.user_id).toBe(userId);
    expect(row.ticker).toBe("BBCA.JK");
    expect(row.avg_price).toBe(9750);
    expect(row.currency).toBe("IDR");
    expect(row.asset_class).toBe("IDX");

    const back = mapDbRowToPortfolioItem(row);
    expect(back.ticker).toBe("BBCA.JK");
    expect(back.avgBuyPrice).toBe(9750);
    expect(back.quantity).toBe(5000);
  });

  it("maps Transaction, Watchlist, PriceAlert, and RiskProfile payloads", () => {
    const tx: PortfolioTransaction = {
      id: "tx-1",
      ticker: "nvda",
      type: "BUY",
      quantity: 10,
      price: 130.5,
      currency: "usd",
      totalIdr: 20684250,
      timestamp: "2026-12-09T09:00:00.000Z",
      note: "Entry awal",
    };
    const txRow = mapTransactionToDbRow(tx, userId);
    expect(txRow.ticker).toBe("NVDA");
    expect(txRow.total_idr).toBe(20684250);
    expect(mapDbRowToTransaction(txRow)).toEqual({
      ...tx,
      ticker: "NVDA",
      currency: "USD",
    });

    const wlRows = mapWatchlistToDbRows(["bbca", "BBCA", "nvda", " "], userId);
    expect(wlRows).toHaveLength(2);
    expect(mapDbRowsToWatchlist(wlRows)).toEqual(["BBCA", "NVDA"]);

    const alert: PriceAlertItem = {
      id: "al-1",
      ticker: "bbca",
      name: "BBCA",
      condition: "target_buy",
      targetPrice: 9500,
      currency: "idr",
      currencySymbol: "Rp",
      createdAt: "2026-12-09T09:00:00.000Z",
    };
    const alertRow = mapPriceAlertToDbRow(alert, userId);
    expect(alertRow.target_price).toBe(9500);
    expect(mapDbRowToPriceAlert(alertRow).ticker).toBe("BBCA");

    expect(normalizeRiskProfile("Aggressive")).toBe("Aggressive");
    expect(normalizeRiskProfile("invalid")).toBe("Moderate");
  });

  it("deduplicates portfolio, transactions, watchlist, and price alerts during migration", () => {
    const cloudPos: PortfolioItem[] = [
      {
        id: "cloud-BBCA.JK",
        ticker: "BBCA.JK",
        name: "BBCA",
        exchange: "IDX",
        quantity: 6000,
        avgBuyPrice: 9800,
        currency: "IDR",
        assetType: "IDX",
      },
    ];
    const localPos: PortfolioItem[] = [
      {
        id: "seed-bbca",
        ticker: "bbca.jk",
        name: "BBCA",
        exchange: "IDX",
        quantity: 5000,
        avgBuyPrice: 9750,
        currency: "IDR",
        assetType: "IDX",
      },
      {
        id: "seed-nvda",
        ticker: "NVDA",
        name: "NVIDIA",
        exchange: "NASDAQ",
        quantity: 10,
        avgBuyPrice: 120,
        currency: "USD",
        assetType: "US",
      },
    ];

    const mergedPos = deduplicatePortfolioPositions(localPos, cloudPos);
    expect(mergedPos).toHaveLength(2);
    expect(mergedPos.find((p) => p.ticker === "BBCA.JK")?.quantity).toBe(6000);

    const txA: PortfolioTransaction = {
      id: "tx-a",
      ticker: "BBCA.JK",
      type: "BUY",
      quantity: 1000,
      price: 9750,
      currency: "IDR",
      totalIdr: 9750000,
      timestamp: "2026-12-01T10:00:00.000Z",
    };
    const txDuplicateFingerprint: PortfolioTransaction = {
      ...txA,
      id: "tx-other-id",
    };
    expect(
      deduplicateTransactions([txDuplicateFingerprint], [txA])
    ).toHaveLength(1);

    expect(deduplicateWatchlist(["bbca", "btc"], ["BBCA", "NVDA"])).toEqual([
      "BBCA",
      "NVDA",
      "BTC",
    ]);

    const al1: PriceAlertItem = {
      id: "a1",
      ticker: "BBCA",
      name: "BBCA",
      condition: "target_buy",
      targetPrice: 9500,
      currency: "IDR",
      currencySymbol: "Rp",
      createdAt: "2026-12-01T00:00:00.000Z",
    };
    expect(
      deduplicatePriceAlerts([{ ...al1, id: "a2" }], [al1])
    ).toHaveLength(1);
  });
});

describe("cloudSync.ts — Offline Mocked Pull & Local-to-Cloud Migration", () => {
  beforeEach(() => {
    setupMockLocalStorage();
  });

  it("pulls normalized cloud data from mocked Supabase client", async () => {
    const { mockClient } = createMockSupabaseClient({
      portfolio_positions: [
        {
          user_id: "u1",
          ticker: "NVDA",
          name: "NVIDIA",
          exchange: "NASDAQ",
          quantity: 15,
          avg_price: 125,
          currency: "USD",
          asset_class: "US",
        },
      ],
      transactions: [],
      watchlists: [{ user_id: "u1", ticker: "NVDA" }],
      price_alerts: [],
      user_preferences: [{ user_id: "u1", risk_profile: "Volatile" }],
    });

    const pulled = await pullCloudUserData("u1", mockClient);
    expect(pulled).not.toBeNull();
    expect(pulled?.portfolio).toHaveLength(1);
    expect(pulled?.portfolio[0].ticker).toBe("NVDA");
    expect(pulled?.watchlist).toEqual(["NVDA"]);
    expect(pulled?.riskProfile).toBe("Volatile");
  });

  it("migrates localStorage records to mocked Supabase and marks migration done", async () => {
    localStorage.setItem(
      PORTFOLIO_STORAGE_KEY,
      JSON.stringify([
        {
          id: "local-1",
          ticker: "BBCA.JK",
          name: "BBCA",
          exchange: "IDX",
          quantity: 1000,
          avgBuyPrice: 9700,
          currency: "IDR",
          assetType: "IDX",
        },
      ])
    );
    localStorage.setItem(
      TRANSACTIONS_STORAGE_KEY,
      JSON.stringify([
        {
          id: "tx-local-1",
          ticker: "BBCA.JK",
          type: "BUY",
          quantity: 1000,
          price: 9700,
          currency: "IDR",
          totalIdr: 9700000,
          timestamp: "2026-12-08T10:00:00.000Z",
        },
      ])
    );
    localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(["BBCA", "NVDA"]));
    localStorage.setItem(PRICE_ALERTS_STORAGE_KEY, JSON.stringify([]));

    expect(hasMigratableLocalData("u-mig")).toBe(true);

    const { mockClient, upserts } = createMockSupabaseClient({});
    const result = await migrateLocalDataToCloud("u-mig", mockClient);

    expect(result.success).toBe(true);
    expect(result.migratedCounts.portfolio).toBe(1);
    expect(result.migratedCounts.transactions).toBe(1);
    expect(result.migratedCounts.watchlist).toBe(2);
    expect(upserts.portfolio_positions).toHaveLength(1);
    expect(upserts.transactions).toHaveLength(1);
    expect(upserts.watchlists).toHaveLength(2);
    expect(hasMigratableLocalData("u-mig")).toBe(false);
  });
});
