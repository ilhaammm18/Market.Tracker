import { describe, it, expect } from "vitest";
import {
  FX_RATES_TO_IDR,
  convertToIDR,
  calculatePortfolioSummary,
  matchesPortfolioCategory,
  filterAndSummarizeByCategory,
  calculatePortfolioRebalancing,
  parsePortfolioImportJSON,
  applyPortfolioImport,
  exportPortfolioToJSON,
} from "@/lib/portfolio";
import { MOCK_STOCKS } from "@/data/mockStocks";
import { PortfolioItem, StockData } from "@/types/stock";

const makeMockStocks = (): Record<string, StockData> => ({
  BBCA: { ...MOCK_STOCKS.BBCA, price: 10000, currency: "IDR" },
  NVDA: { ...MOCK_STOCKS.NVDA, price: 150, currency: "USD" },
  BTC: { ...MOCK_STOCKS.BTC, price: 100000, currency: "USD" },
});

const SAMPLE_POSITIONS: PortfolioItem[] = [
  {
    id: "p-idx",
    ticker: "BBCA.JK",
    name: "PT Bank Central Asia Tbk",
    exchange: "IDX",
    quantity: 5000,
    avgBuyPrice: 9000,
    currency: "IDR",
    assetType: "IDX",
  },
  {
    id: "p-us",
    ticker: "NVDA",
    name: "NVIDIA Corporation",
    exchange: "NASDAQ",
    quantity: 10,
    avgBuyPrice: 120,
    currency: "USD",
    assetType: "US",
  },
  {
    id: "p-crypto",
    ticker: "BTC-USD",
    name: "Bitcoin / US Dollar",
    exchange: "CRYPTO",
    quantity: 0.1,
    avgBuyPrice: 80000,
    currency: "USD",
    assetType: "CRYPTO",
  },
];

describe("portfolio.ts — Multi-Currency FX & Valuation", () => {
  it("converts IDR, USD, AUD, and KRW accurately to IDR", () => {
    expect(convertToIDR(100000, "IDR")).toBe(100000);
    expect(convertToIDR(10, "USD")).toBe(10 * FX_RATES_TO_IDR.USD);
    expect(convertToIDR(100, "AUD")).toBe(100 * FX_RATES_TO_IDR.AUD);
    expect(convertToIDR(1000, "KRW")).toBe(1000 * FX_RATES_TO_IDR.KRW);
    expect(convertToIDR(Number.NaN, "USD")).toBe(0);
  });

  it("returns zeroed summary when portfolio is empty", () => {
    const empty = calculatePortfolioSummary([], makeMockStocks());
    expect(empty.totalEquityIDR).toBe(0);
    expect(empty.totalCostIDR).toBe(0);
    expect(empty.totalPnLIDR).toBe(0);
    expect(empty.totalPnLPercent).toBe(0);
    expect(empty.allocation).toHaveLength(0);
  });

  it("calculates total equity, cost basis, floating PnL, and allocation weights", () => {
    const summary = calculatePortfolioSummary(
      SAMPLE_POSITIONS,
      makeMockStocks()
    );

    const expectedBbcaEquity = 5000 * 10000;
    const expectedBbcaCost = 5000 * 9000;
    const expectedNvdaEquity = 10 * 150 * FX_RATES_TO_IDR.USD;
    const expectedNvdaCost = 10 * 120 * FX_RATES_TO_IDR.USD;
    const expectedBtcEquity = 0.1 * 100000 * FX_RATES_TO_IDR.USD;
    const expectedBtcCost = 0.1 * 80000 * FX_RATES_TO_IDR.USD;

    const totalEquity = Math.round(
      expectedBbcaEquity + expectedNvdaEquity + expectedBtcEquity
    );
    const totalCost = Math.round(
      expectedBbcaCost + expectedNvdaCost + expectedBtcCost
    );
    const totalPnL = totalEquity - totalCost;

    expect(summary.totalEquityIDR).toBe(totalEquity);
    expect(summary.totalCostIDR).toBe(totalCost);
    expect(summary.totalPnLIDR).toBe(totalPnL);
    expect(summary.totalPnLPercent).toBeGreaterThan(0);

    const weightSum = summary.allocation.reduce(
      (acc, a) => acc + a.weightPercent,
      0
    );
    expect(weightSum).toBeCloseTo(100, 1);
  });
});

describe("portfolio.ts — Category Filter & Rebalancing", () => {
  it("filters assets by ALL, IDX, GLOBAL, and CRYPTO with accurate subtotals", () => {
    const summary = calculatePortfolioSummary(
      SAMPLE_POSITIONS,
      makeMockStocks()
    );

    const allSub = filterAndSummarizeByCategory(summary.allocation, "ALL");
    const idxSub = filterAndSummarizeByCategory(summary.allocation, "IDX");
    const globalSub = filterAndSummarizeByCategory(
      summary.allocation,
      "GLOBAL"
    );
    const cryptoSub = filterAndSummarizeByCategory(
      summary.allocation,
      "CRYPTO"
    );

    expect(allSub.count).toBe(3);
    expect(idxSub.count).toBe(1);
    expect(idxSub.items[0].ticker).toBe("BBCA.JK");
    expect(idxSub.subtotalEquityIDR).toBe(50_000_000);
    expect(idxSub.subtotalPnLIDR).toBe(5_000_000);

    expect(globalSub.count).toBe(1);
    expect(globalSub.items[0].ticker).toBe("NVDA");
    expect(matchesPortfolioCategory(globalSub.items[0], "GLOBAL")).toBe(true);

    expect(cryptoSub.count).toBe(1);
    expect(cryptoSub.items[0].ticker).toBe("BTC-USD");
  });

  it("computes overweight/underweight status and nominal IDR rebalancing recommendations", () => {
    const summary = calculatePortfolioSummary(
      SAMPLE_POSITIONS,
      makeMockStocks()
    );

    const report = calculatePortfolioRebalancing(summary, "Moderate");
    expect(report.profile.id).toBe("Moderate");
    expect(report.buckets).toHaveLength(3);
    expect(report.healthScore).toBeGreaterThanOrEqual(0);
    expect(report.healthScore).toBeLessThanOrEqual(100);

    // CRYPTO makes up ~68% of SAMPLE_POSITIONS while Moderate target is 10% -> Overweight
    const cryptoBucket = report.buckets.find((b) => b.bucket === "CRYPTO");
    expect(cryptoBucket).toBeDefined();
    expect(cryptoBucket?.status).toBe("Overweight");
    expect(cryptoBucket?.actionLabel).toBe("Kurangi Posisi");
    expect(cryptoBucket?.suggestedActionIDR).toBeLessThan(0);

    // IDX makes up ~21.5% while Moderate target is 55% -> Underweight
    const idxBucket = report.buckets.find((b) => b.bucket === "IDX");
    expect(idxBucket).toBeDefined();
    expect(idxBucket?.status).toBe("Underweight");
    expect(idxBucket?.actionLabel).toBe("Tambah Posisi");
    expect(idxBucket?.suggestedActionIDR).toBeGreaterThan(0);
  });
});

describe("portfolio.ts — JSON Import Validation & Merge/Replace", () => {
  it("parses valid exported JSON backup payload cleanly", () => {
    const summary = calculatePortfolioSummary(
      SAMPLE_POSITIONS,
      makeMockStocks()
    );
    const jsonStr = exportPortfolioToJSON(summary, SAMPLE_POSITIONS);
    const parsed = parsePortfolioImportJSON(jsonStr);

    expect(parsed.success).toBe(true);
    expect(parsed.importedCount).toBe(3);
    expect(parsed.items[0].ticker).toBe("BBCA.JK");
  });

  it("rejects corrupt JSON, missing schema, invalid quantity, and unsupported currency", () => {
    expect(parsePortfolioImportJSON("").success).toBe(false);
    expect(parsePortfolioImportJSON("{invalid json").success).toBe(false);
    expect(parsePortfolioImportJSON(JSON.stringify({ foo: "bar" })).success).toBe(
      false
    );
    expect(parsePortfolioImportJSON(JSON.stringify({ positions: [] })).success).toBe(
      false
    );

    const badQty = parsePortfolioImportJSON(
      JSON.stringify([
        { ticker: "BBCA.JK", quantity: -10, avgBuyPrice: 9500, currency: "IDR" },
      ])
    );
    expect(badQty.success).toBe(false);
    expect(badQty.error).toContain("quantity");

    const badCurrency = parsePortfolioImportJSON(
      JSON.stringify([
        { ticker: "TEST", quantity: 10, avgBuyPrice: 100, currency: "EUR" },
      ])
    );
    expect(badCurrency.success).toBe(false);
    expect(badCurrency.error).toContain("EUR");
  });

  it("supports replace mode and weighted-average merge mode", () => {
    const incoming: PortfolioItem[] = [
      {
        id: "imp-1",
        ticker: "BBCA.JK",
        name: "PT Bank Central Asia Tbk",
        exchange: "IDX",
        quantity: 5000,
        avgBuyPrice: 10000,
        currency: "IDR",
        assetType: "IDX",
      },
      {
        id: "imp-2",
        ticker: "AAPL",
        name: "Apple Inc.",
        exchange: "NASDAQ",
        quantity: 5,
        avgBuyPrice: 220,
        currency: "USD",
        assetType: "US",
      },
    ];

    const replaced = applyPortfolioImport(SAMPLE_POSITIONS, incoming, "replace");
    expect(replaced).toHaveLength(2);
    expect(replaced.map((i) => i.ticker)).toEqual(["BBCA.JK", "AAPL"]);

    const merged = applyPortfolioImport(SAMPLE_POSITIONS, incoming, "merge");
    expect(merged).toHaveLength(4);
    const mergedBbca = merged.find((i) => i.ticker === "BBCA.JK");
    expect(mergedBbca?.quantity).toBe(10000);
    // Weighted avg of (5000 * 9000 + 5000 * 10000) / 10000 = 9500
    expect(mergedBbca?.avgBuyPrice).toBe(9500);
  });
});
