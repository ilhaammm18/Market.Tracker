import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  PRICE_ALERTS_STORAGE_KEY,
  loadPriceAlerts,
  savePriceAlerts,
  evaluatePriceAlerts,
  countTriggeredAlerts,
} from "@/lib/alerts";
import { MOCK_STOCKS } from "@/data/mockStocks";
import { PriceAlertItem, StockData } from "@/types/stock";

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

const makeLiveStocks = (): Record<string, StockData> => ({
  BBCA: { ...MOCK_STOCKS.BBCA, price: 9400, currency: "IDR" },
  NVDA: { ...MOCK_STOCKS.NVDA, price: 142, currency: "USD" },
  AAPL: { ...MOCK_STOCKS.AAPL, price: 225, currency: "USD" },
});

describe("alerts.ts — Smart Price Alert Storage & Evaluation", () => {
  beforeEach(() => {
    setupMockLocalStorage();
  });

  it("persists newly created and deleted alerts via localStorage", () => {
    const initial = loadPriceAlerts();
    expect(initial.length).toBeGreaterThan(0);

    const customAlert: PriceAlertItem = {
      id: "alert-custom-aapl",
      ticker: "AAPL",
      name: "Apple Inc.",
      condition: "target_sell",
      targetPrice: 230,
      currency: "USD",
      currencySymbol: "$",
      createdAt: "2026-12-09T00:00:00.000Z",
    };

    const withAdded = [customAlert, ...initial];
    savePriceAlerts(withAdded);

    const reloaded = loadPriceAlerts();
    expect(reloaded.some((a) => a.id === "alert-custom-aapl")).toBe(true);

    const afterDelete = reloaded.filter((a) => a.id !== "alert-custom-aapl");
    savePriceAlerts(afterDelete);

    const finalSaved = JSON.parse(
      localStorage.getItem(PRICE_ALERTS_STORAGE_KEY) || "[]"
    );
    expect(finalSaved.some((a: PriceAlertItem) => a.id === "alert-custom-aapl")).toBe(
      false
    );
  });

  it("triggers target_buy when live price <= targetPrice and target_sell when live price >= targetPrice", () => {
    const alerts: PriceAlertItem[] = [
      {
        id: "a-buy-hit",
        ticker: "BBCA",
        name: "PT Bank Central Asia Tbk",
        condition: "target_buy",
        targetPrice: 9500, // live 9400 <= 9500 -> TRIGGERED
        currency: "IDR",
        currencySymbol: "Rp",
        createdAt: "2026-12-09T00:00:00.000Z",
      },
      {
        id: "a-sell-hit",
        ticker: "NVDA",
        name: "NVIDIA Corporation",
        condition: "target_sell",
        targetPrice: 140, // live 142 >= 140 -> TRIGGERED
        currency: "USD",
        currencySymbol: "$",
        createdAt: "2026-12-09T00:00:00.000Z",
      },
      {
        id: "a-sell-wait",
        ticker: "AAPL",
        name: "Apple Inc.",
        condition: "target_sell",
        targetPrice: 250, // live 225 < 250 -> NOT TRIGGERED
        currency: "USD",
        currencySymbol: "$",
        createdAt: "2026-12-09T00:00:00.000Z",
      },
      {
        id: "a-unknown",
        ticker: "ZZZZ",
        name: "Unknown Ticker",
        condition: "target_buy",
        targetPrice: 100,
        currency: "USD",
        currencySymbol: "$",
        createdAt: "2026-12-09T00:00:00.000Z",
      },
    ];

    const evaluated = evaluatePriceAlerts(alerts, makeLiveStocks());
    expect(evaluated).toHaveLength(4);

    expect(evaluated[0].isTriggered).toBe(true);
    expect(evaluated[0].currentPrice).toBe(9400);

    expect(evaluated[1].isTriggered).toBe(true);
    expect(evaluated[1].currentPrice).toBe(142);

    expect(evaluated[2].isTriggered).toBe(false);
    expect(evaluated[2].distancePercent).toBeGreaterThan(0);

    expect(evaluated[3].currentPrice).toBe(0);
    expect(evaluated[3].isTriggered).toBe(false);

    expect(countTriggeredAlerts(evaluated)).toBe(2);
  });

  it("handles empty alert list gracefully", () => {
    expect(evaluatePriceAlerts([], makeLiveStocks())).toEqual([]);
    expect(countTriggeredAlerts([])).toBe(0);
  });
});
