"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { HeaderNav } from "@/components/HeaderNav";
import { GlobalTickerTape } from "@/components/GlobalTickerTape";
import { PortfolioSummaryCard } from "@/components/PortfolioSummaryCard";
import { LandingSection } from "@/components/LandingSection";
import { DcaSimulator } from "@/components/DcaSimulator";
import { WatchlistDrawer } from "@/components/WatchlistDrawer";
import { PortfolioDrawer } from "@/components/PortfolioDrawer";
import { ApiSettingsModal } from "@/components/ApiSettingsModal";
import { Footer } from "@/components/Footer";
import {
  StockData,
  TickerTapeItem,
  PortfolioItem,
  PortfolioTransaction,
  PriceAlertItem,
  RiskProfileType,
} from "@/types/stock";
import { MOCK_STOCKS, INITIAL_TICKER_TAPE } from "@/data/mockStocks";
import {
  loadPortfolio,
  savePortfolio,
  DEFAULT_PORTFOLIO_ITEMS,
} from "@/lib/portfolio";
import {
  loadPriceAlerts,
  savePriceAlerts,
  evaluatePriceAlerts,
  countTriggeredAlerts,
  DEFAULT_PRICE_ALERTS,
} from "@/lib/alerts";
import {
  loadTransactions,
  saveTransactions,
  DEFAULT_TRANSACTIONS,
} from "@/lib/transactions";
import { useAuth } from "@/components/AuthProvider";
import {
  CloudUserData,
  loadLocalRiskProfile,
  saveLocalRiskProfile,
  pullCloudUserData,
  pushPortfolioPositions,
  pushTransactions,
  pushWatchlist,
  pushPriceAlerts,
  pushUserPreferences,
} from "@/lib/cloudSync";

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [knownStocks, setKnownStocks] =
    useState<Record<string, StockData>>(MOCK_STOCKS);
  const [tapeItems, setTapeItems] =
    useState<TickerTapeItem[]>(INITIAL_TICKER_TAPE);
  const [watchlist, setWatchlist] = useState<string[]>([
    "BMRI",
    "BBCA",
    "BBRI",
    "AAPL",
    "NVDA",
    "BTC",
  ]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(
    DEFAULT_PORTFOLIO_ITEMS
  );
  const [transactions, setTransactions] = useState<PortfolioTransaction[]>(
    DEFAULT_TRANSACTIONS
  );
  const [priceAlerts, setPriceAlerts] = useState<PriceAlertItem[]>(
    DEFAULT_PRICE_ALERTS
  );
  const [riskProfile, setRiskProfile] = useState<RiskProfileType>("Moderate");
  const [watchlistOpen, setWatchlistOpen] = useState<boolean>(false);
  const [portfolioOpen, setPortfolioOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  // Load watchlist, portfolio, transactions, alerts & risk profile from LocalStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("gsi_watchlist");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setWatchlist(parsed);
          }
        }
      } catch {
        // Fallback
      }

      setPortfolio(loadPortfolio());
      setTransactions(loadTransactions());
      setPriceAlerts(loadPriceAlerts());
      setRiskProfile(loadLocalRiskProfile());
    }
  }, []);

  // Pull Cloud Sync data from Supabase when user signs in
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    let active = true;

    pullCloudUserData(user.id).then((cloudData) => {
      if (!active || !cloudData) return;
      if (cloudData.portfolio.length > 0) setPortfolio(cloudData.portfolio);
      if (cloudData.transactions.length > 0)
        setTransactions(cloudData.transactions);
      if (cloudData.watchlist.length > 0) setWatchlist(cloudData.watchlist);
      if (cloudData.priceAlerts.length > 0)
        setPriceAlerts(cloudData.priceAlerts);
      setRiskProfile(cloudData.riskProfile);
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id]);

  const evaluatedAlerts = useMemo(
    () => evaluatePriceAlerts(priceAlerts, knownStocks),
    [priceAlerts, knownStocks]
  );

  const triggeredAlertsCount = useMemo(
    () => countTriggeredAlerts(evaluatedAlerts),
    [evaluatedAlerts]
  );

  const handleUpdatePortfolio = (nextItems: PortfolioItem[]) => {
    setPortfolio(nextItems);
    savePortfolio(nextItems);
    if (isAuthenticated && user?.id) {
      void pushPortfolioPositions(user.id, nextItems);
    }
  };

  const handleUpdateTransactions = (nextTx: PortfolioTransaction[]) => {
    setTransactions(nextTx);
    saveTransactions(nextTx);
    if (isAuthenticated && user?.id) {
      void pushTransactions(user.id, nextTx);
    }
  };

  const handleRiskProfileChange = (nextProfile: RiskProfileType) => {
    setRiskProfile(nextProfile);
    saveLocalRiskProfile(nextProfile);
    if (isAuthenticated && user?.id) {
      void pushUserPreferences(user.id, nextProfile);
    }
  };

  const handleCloudDataMigrated = (merged: CloudUserData) => {
    setPortfolio(merged.portfolio);
    setTransactions(merged.transactions);
    setWatchlist(merged.watchlist);
    setPriceAlerts(merged.priceAlerts);
    setRiskProfile(merged.riskProfile);
  };

  const handleAddAlert = (alertInput: Omit<PriceAlertItem, "id" | "createdAt">) => {
    const newAlert: PriceAlertItem = {
      ...alertInput,
      id: `alert-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const nextAlerts = [newAlert, ...priceAlerts];
    setPriceAlerts(nextAlerts);
    savePriceAlerts(nextAlerts);
    if (isAuthenticated && user?.id) {
      void pushPriceAlerts(user.id, nextAlerts);
    }
  };

  const handleRemoveAlert = (id: string) => {
    const nextAlerts = priceAlerts.filter((a) => a.id !== id);
    setPriceAlerts(nextAlerts);
    savePriceAlerts(nextAlerts);
    if (isAuthenticated && user?.id) {
      void pushPriceAlerts(user.id, nextAlerts);
    }
  };

  // Fetch real-time ticker tape & hydrate snapshot cards + portfolio prices
  const fetchTape = useCallback(async () => {
    try {
      const res = await fetch("/api/stock?action=tape");
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const freshTape: TickerTapeItem[] = json.data;
          setTapeItems(freshTape);

          setKnownStocks((prev) => {
            const next = { ...prev };
            for (const item of freshTape) {
              if (next[item.ticker]) {
                next[item.ticker] = {
                  ...next[item.ticker],
                  price: item.price,
                  change: item.change,
                  changePercent: item.changePercent,
                  isMarketOpen:
                    item.isMarketOpen ?? next[item.ticker].isMarketOpen,
                  marketState:
                    item.marketState ?? next[item.ticker].marketState,
                };
              }
            }
            return next;
          });
        }
      }
    } catch {
      // Keep existing snapshot state
    }
  }, []);

  useEffect(() => {
    fetchTape();
  }, [fetchTape]);

  const handleNavigateToMarket = (tickerOrSymbol: string) => {
    const clean = tickerOrSymbol.trim().toUpperCase();
    router.push(`/market?ticker=${encodeURIComponent(clean)}`);
  };

  const handleRemoveFromWatchlist = (ticker: string) => {
    setWatchlist((prev) => {
      const nextList = prev.filter((t) => t !== ticker);
      if (typeof window !== "undefined") {
        localStorage.setItem("gsi_watchlist", JSON.stringify(nextList));
      }
      if (isAuthenticated && user?.id) {
        void pushWatchlist(user.id, nextList);
      }
      return nextList;
    });
  };

  const handleRestoreDefaultWatchlist = () => {
    const defaults = ["BMRI", "BBCA", "BBRI", "AAPL", "NVDA", "BTC"];
    setWatchlist(defaults);
    if (typeof window !== "undefined") {
      localStorage.setItem("gsi_watchlist", JSON.stringify(defaults));
    }
    if (isAuthenticated && user?.id) {
      void pushWatchlist(user.id, defaults);
    }
  };

  const featuredStock = knownStocks["BBCA"] || MOCK_STOCKS["BBCA"];

  return (
    <main className="min-h-screen bg-[#040914] text-slate-100 flex flex-col justify-between selection:bg-[#F5B700] selection:text-navy-950">
      {/* 1. Header Navigation with Route Links (Home vs Market Terminal), Portfolio, Alerts & Global Search */}
      <HeaderNav
        activeStock={featuredStock}
        onSelectStock={handleNavigateToMarket}
        watchlistCount={watchlist.length}
        triggeredAlertsCount={triggeredAlertsCount}
        onOpenWatchlist={() => setWatchlistOpen(true)}
        portfolioCount={portfolio.length}
        onOpenPortfolio={() => setPortfolioOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* 2. Global Ticker Tape at the Very Top */}
      <GlobalTickerTape
        tapeItems={tapeItems}
        onSelectStock={handleNavigateToMarket}
        activeTicker=""
      />

      {/* 3. Quick Portfolio Overview Widget on Home Page */}
      <PortfolioSummaryCard
        portfolio={portfolio}
        knownStocks={knownStocks}
        onOpenPortfolio={() => setPortfolioOpen(true)}
        onSelectStock={handleNavigateToMarket}
      />

      {/* 4. Modern Fintech Landing Section (Hero, Live Market Snapshot & Platform Capabilities) */}
      <LandingSection
        knownStocks={knownStocks}
        onSelectStock={handleNavigateToMarket}
      />

      {/* 5. Interactive Dollar-Cost Averaging (DCA) & Compounding Simulator */}
      <DcaSimulator />

      {/* Drawers & Modals */}
      <PortfolioDrawer
        isOpen={portfolioOpen}
        onClose={() => setPortfolioOpen(false)}
        portfolio={portfolio}
        knownStocks={knownStocks}
        onUpdatePortfolio={handleUpdatePortfolio}
        onSelectStock={handleNavigateToMarket}
        transactions={transactions}
        onUpdateTransactions={handleUpdateTransactions}
        riskProfile={riskProfile}
        onRiskProfileChange={handleRiskProfileChange}
        onCloudDataMigrated={handleCloudDataMigrated}
      />

      <WatchlistDrawer
        isOpen={watchlistOpen}
        onClose={() => setWatchlistOpen(false)}
        watchlist={watchlist}
        knownStocks={knownStocks}
        onSelectStock={handleNavigateToMarket}
        onRemoveFromWatchlist={handleRemoveFromWatchlist}
        onRestoreDefaultWatchlist={handleRestoreDefaultWatchlist}
        alerts={evaluatedAlerts}
        onAddAlert={handleAddAlert}
        onRemoveAlert={handleRemoveAlert}
      />

      <ApiSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onRefreshData={fetchTape}
      />

      {/* Footer */}
      <Footer />
    </main>
  );
}
