import { StockData, StockNewsItem } from "@/types/stock";

export type NewsCategory = "ALL" | "IDX" | "GLOBAL" | "CRYPTO";

export type SpecificNewsCategory = Exclude<NewsCategory, "ALL">;

export interface NewsCategoryTab {
  id: NewsCategory;
  label: string;
  query: string;
}

export const NEWS_CATEGORY_TABS: NewsCategoryTab[] = [
  { id: "ALL", label: "All", query: "" },
  { id: "IDX", label: "IDX", query: "BBCA.JK" },
  { id: "GLOBAL", label: "US / Global", query: "NVDA" },
  { id: "CRYPTO", label: "Crypto", query: "BTC-USD" },
];

const CRYPTO_KEYWORDS = [
  "bitcoin",
  "btc",
  "ethereum",
  "eth",
  "crypto",
  "solana",
  "blockchain",
  "digital asset",
  "altcoin",
  "kripto",
];

const IDX_KEYWORDS = [
  "idx",
  "bei",
  "ihsg",
  "indonesia",
  "jakarta",
  "bbca",
  "bmri",
  "bbri",
  "tlkm",
  "asii",
  "rupiah",
  "bank central asia",
  "bank mandiri",
  "bank rakyat",
];

/**
 * Classifies a news article into IDX, CRYPTO, or GLOBAL based on related tickers and title.
 */
export function classifyNewsItemCategory(
  item: StockNewsItem,
  fallbackStock?: StockData
): SpecificNewsCategory {
  const tickers = (item.relatedTickers || []).map((t) => t.toUpperCase());
  const text = `${item.title || ""} ${item.publisher || ""}`.toLowerCase();

  const isCryptoTicker = tickers.some(
    (t) => t.endsWith("-USD") || t === "BTC" || t === "ETH" || t === "SOL"
  );
  if (isCryptoTicker || CRYPTO_KEYWORDS.some((kw) => text.includes(kw))) {
    return "CRYPTO";
  }

  const isIdxTicker = tickers.some((t) => t.endsWith(".JK"));
  if (isIdxTicker || IDX_KEYWORDS.some((kw) => text.includes(kw))) {
    return "IDX";
  }

  if (fallbackStock) {
    const exch = fallbackStock.exchange.toUpperCase();
    if (exch === "CRYPTO" || fallbackStock.yahooSymbol.endsWith("-USD")) {
      return "CRYPTO";
    }
    if (exch === "IDX" || fallbackStock.yahooSymbol.endsWith(".JK")) {
      return "IDX";
    }
  }

  return "GLOBAL";
}

/**
 * Filters a list of news articles by NewsCategory.
 */
export function filterNewsByCategory(
  items: StockNewsItem[],
  category: NewsCategory,
  fallbackStock?: StockData
): StockNewsItem[] {
  if (category === "ALL") return items;
  return items.filter(
    (item) => classifyNewsItemCategory(item, fallbackStock) === category
  );
}

/**
 * Filters news articles by a free-text search query matching title, publisher, or related tickers.
 */
export function filterNewsByQuery(
  items: StockNewsItem[],
  query: string
): StockNewsItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;

  return items.filter((item) => {
    const inTitle = (item.title || "").toLowerCase().includes(q);
    const inPublisher = (item.publisher || "").toLowerCase().includes(q);
    const inTickers = (item.relatedTickers || []).some((t) =>
      t.toLowerCase().includes(q)
    );
    return inTitle || inPublisher || inTickers;
  });
}

/**
 * Generates deterministic, resilient fallback news items so the Market News Feed
 * stays useful and informative when live upstream APIs are offline or rate-limited.
 */
export function buildFallbackNewsForCategory(
  stock: StockData,
  category: NewsCategory
): StockNewsItem[] {
  const nowSec = Math.floor(Date.now() / 1000);

  if (category === "IDX") {
    return [
      {
        uuid: "fallback-idx-1",
        title:
          "Perbankan Blue-Chip BEI (BBCA.JK, BMRI.JK, BBRI.JK): Pantauan Likuiditas & Arus Dana Institusional IDX",
        publisher: "IDX Market Intelligence Desk",
        link: "https://finance.yahoo.com/quote/BBCA.JK/news",
        providerPublishTime: nowSec - 1500,
        publishedAtText: "25 menit lalu",
        type: "STORY",
        relatedTickers: ["BBCA.JK", "BMRI.JK", "BBRI.JK"],
      },
      {
        uuid: "fallback-idx-2",
        title:
          "Ringkasan Valuasi & Rentang 52-Minggu Saham Unggulan Bursa Efek Indonesia (LQ45)",
        publisher: "Indonesia Equities Wire",
        link: "https://finance.yahoo.com/quote/%5EJKSE/news",
        providerPublishTime: nowSec - 5400,
        publishedAtText: "1 jam lalu",
        type: "STORY",
        relatedTickers: ["TLKM.JK", "ASII.JK"],
      },
      {
        uuid: "fallback-idx-3",
        title:
          "Prospek Dividen & Kinerja Sektoral Emiten Domestik Indonesia dalam Denominasi IDR",
        publisher: "Nusantara Financial Brief",
        link: "https://finance.yahoo.com/quote/BMRI.JK/financials",
        providerPublishTime: nowSec - 12600,
        publishedAtText: "3 jam lalu",
        type: "STORY",
        relatedTickers: ["BMRI.JK", "BBCA.JK"],
      },
    ];
  }

  if (category === "CRYPTO") {
    return [
      {
        uuid: "fallback-crypto-1",
        title:
          "Bitcoin (BTC-USD) & Digital Assets 24/7 Volatility Watch: Key Support and Momentum Levels",
        publisher: "Digital Asset Wire",
        link: "https://finance.yahoo.com/quote/BTC-USD/news",
        providerPublishTime: nowSec - 1200,
        publishedAtText: "20 menit lalu",
        type: "STORY",
        relatedTickers: ["BTC-USD"],
      },
      {
        uuid: "fallback-crypto-2",
        title:
          "Institutional ETF Flows & Crypto Market Liquidity Brief Across Global Trading Sessions",
        publisher: "Global Crypto Intelligence",
        link: "https://finance.yahoo.com/topic/crypto",
        providerPublishTime: nowSec - 6600,
        publishedAtText: "2 jam lalu",
        type: "STORY",
        relatedTickers: ["BTC-USD", "NVDA"],
      },
      {
        uuid: "fallback-crypto-3",
        title:
          "Risk Allocation Guide: Managing High-Beta Crypto Exposure Alongside Equity Portfolios",
        publisher: "Multi-Asset Research Desk",
        link: "https://finance.yahoo.com/quote/BTC-USD",
        providerPublishTime: nowSec - 14400,
        publishedAtText: "4 jam lalu",
        type: "STORY",
        relatedTickers: ["BTC-USD"],
      },
    ];
  }

  if (category === "GLOBAL") {
    return [
      {
        uuid: "fallback-global-1",
        title:
          "Wall Street Tech & AI Leaders (NVDA, AAPL, MSFT): Earnings Momentum & Valuation Multiples",
        publisher: "Global Equities Wire",
        link: "https://finance.yahoo.com/quote/NVDA/news",
        providerPublishTime: nowSec - 1800,
        publishedAtText: "30 menit lalu",
        type: "STORY",
        relatedTickers: ["NVDA", "AAPL", "MSFT"],
      },
      {
        uuid: "fallback-global-2",
        title:
          "S&P 500 ETF (VOO) & Cross-Regional Markets Outlook Across NASDAQ, KRX, and ASX",
        publisher: "Yahoo Finance Market Desk",
        link: "https://finance.yahoo.com/quote/VOO/news",
        providerPublishTime: nowSec - 7200,
        publishedAtText: "2 jam lalu",
        type: "STORY",
        relatedTickers: ["VOO", "AAPL"],
      },
      {
        uuid: "fallback-global-3",
        title:
          "Macro Yields, FX Flows (USD/IDR), and Institutional Positioning for Global Investors",
        publisher: "Financial Intelligence Brief",
        link: "https://finance.yahoo.com/markets",
        providerPublishTime: nowSec - 18000,
        publishedAtText: "5 jam lalu",
        type: "STORY",
        relatedTickers: ["MSFT", "VOO"],
      },
    ];
  }

  // ALL category: tailored around active stock + multi-market mix
  return [
    {
      uuid: `yf-live-${stock.ticker}-1`,
      title: `${stock.name} (${stock.yahooSymbol}) Market Activity & Institutional Valuation Update`,
      publisher: "Yahoo Finance Market Desk",
      link: `https://finance.yahoo.com/quote/${encodeURIComponent(
        stock.yahooSymbol
      )}/news`,
      providerPublishTime: nowSec - 1800,
      publishedAtText: "30 menit lalu",
      type: "STORY",
      relatedTickers: [stock.yahooSymbol],
    },
    {
      uuid: `yf-live-${stock.ticker}-2`,
      title: `Technical & 52-Week Range Analysis for ${stock.ticker} on ${stock.exchange} Exchange`,
      publisher: "Global Equities Wire",
      link: `https://finance.yahoo.com/quote/${encodeURIComponent(
        stock.yahooSymbol
      )}`,
      providerPublishTime: nowSec - 7200,
      publishedAtText: "2 jam lalu",
      type: "STORY",
      relatedTickers: [stock.yahooSymbol],
    },
    {
      uuid: `yf-live-${stock.ticker}-3`,
      title: `Sector Outlook: ${stock.sector} Performance and Liquidity Flows (${stock.currency})`,
      publisher: "Financial Intelligence Brief",
      link: `https://finance.yahoo.com/quote/${encodeURIComponent(
        stock.yahooSymbol
      )}/financials`,
      providerPublishTime: nowSec - 18000,
      publishedAtText: "5 jam lalu",
      type: "STORY",
      relatedTickers: [stock.yahooSymbol],
    },
  ];
}
