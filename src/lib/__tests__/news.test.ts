import { describe, it, expect } from "vitest";
import {
  NEWS_CATEGORY_TABS,
  classifyNewsItemCategory,
  filterNewsByCategory,
  filterNewsByQuery,
  buildFallbackNewsForCategory,
} from "@/lib/news";
import { getSiteUrl } from "@/lib/site";
import { MOCK_STOCKS } from "@/data/mockStocks";
import { StockNewsItem } from "@/types/stock";

describe("news.ts — Topic Classification, Filtering & Resilient Fallbacks", () => {
  it("exposes ALL, IDX, GLOBAL, and CRYPTO category tabs", () => {
    expect(NEWS_CATEGORY_TABS.map((t) => t.id)).toEqual([
      "ALL",
      "IDX",
      "GLOBAL",
      "CRYPTO",
    ]);
  });

  it("classifies IDX, CRYPTO, and GLOBAL news items accurately", () => {
    const idxNews: StockNewsItem = {
      uuid: "1",
      title: "Bank Central Asia (BBCA) mencatat pertumbuhan kredit solid di BEI",
      publisher: "IDX Wire",
      link: "https://example.com/1",
      providerPublishTime: 1700000000,
      publishedAtText: "1 jam lalu",
      type: "STORY",
      relatedTickers: ["BBCA.JK"],
    };

    const cryptoNews: StockNewsItem = {
      uuid: "2",
      title: "Bitcoin ETF inflows surge as BTC volatility expands",
      publisher: "Crypto Desk",
      link: "https://example.com/2",
      providerPublishTime: 1700000000,
      publishedAtText: "1 jam lalu",
      type: "STORY",
      relatedTickers: ["BTC-USD"],
    };

    const globalNews: StockNewsItem = {
      uuid: "3",
      title: "NVIDIA unveils next-gen data center roadmap on NASDAQ",
      publisher: "Global Wire",
      link: "https://example.com/3",
      providerPublishTime: 1700000000,
      publishedAtText: "1 jam lalu",
      type: "STORY",
      relatedTickers: ["NVDA"],
    };

    expect(classifyNewsItemCategory(idxNews)).toBe("IDX");
    expect(classifyNewsItemCategory(cryptoNews)).toBe("CRYPTO");
    expect(classifyNewsItemCategory(globalNews)).toBe("GLOBAL");

    const all = [idxNews, cryptoNews, globalNews];
    expect(filterNewsByCategory(all, "ALL")).toHaveLength(3);
    expect(filterNewsByCategory(all, "IDX")).toHaveLength(1);
    expect(filterNewsByCategory(all, "CRYPTO")).toHaveLength(1);
    expect(filterNewsByCategory(all, "GLOBAL")).toHaveLength(1);
  });

  it("generates non-empty fallback news items for every category", () => {
    const bbca = MOCK_STOCKS.BBCA;
    expect(buildFallbackNewsForCategory(bbca, "ALL").length).toBeGreaterThan(0);
    expect(buildFallbackNewsForCategory(bbca, "IDX").length).toBeGreaterThan(0);
    expect(buildFallbackNewsForCategory(bbca, "GLOBAL").length).toBeGreaterThan(
      0
    );
    expect(buildFallbackNewsForCategory(bbca, "CRYPTO").length).toBeGreaterThan(
      0
    );
  });

  it("filters news items by free-text query across title, publisher, and tickers", () => {
    const items = buildFallbackNewsForCategory(MOCK_STOCKS.BBCA, "GLOBAL");
    expect(filterNewsByQuery(items, "")).toHaveLength(items.length);
    expect(filterNewsByQuery(items, "NVDA")).toHaveLength(1);
    expect(filterNewsByQuery(items, "yahoo finance")).toHaveLength(1);
    expect(filterNewsByQuery(items, "nonexistent-keyword")).toHaveLength(0);
  });

  it("resolves production site URL cleanly across Vercel and local environments", () => {
    expect(
      getSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://market-tracker.vercel.app/" })
    ).toBe("https://market-tracker.vercel.app");
    expect(
      getSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "market-tracker.id" })
    ).toBe("https://market-tracker.id");
    expect(getSiteUrl({ VERCEL_URL: "preview-123.vercel.app" })).toBe(
      "https://preview-123.vercel.app"
    );
    expect(getSiteUrl({})).toBe("http://localhost:3000");
  });
});
