"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Globe2, TrendingUp, TrendingDown, Star, ArrowRight } from "lucide-react";
import { StockData, MarketRegion } from "@/types/stock";
import { MOCK_STOCKS } from "@/data/mockStocks";
import { formatCurrency } from "@/lib/utils";

interface MarketExplorerProps {
  activeTicker: string;
  knownStocks?: Record<string, StockData>;
  onSelectStock: (ticker: string) => void;
  watchlist: string[];
  onToggleWatchlist: (ticker: string) => void;
}

const MARKET_REGIONS: { key: MarketRegion; label: string; badge: string }[] = [
  { key: "ALL", label: "SEMUA BURSA", badge: "Global" },
  { key: "IDX", label: "BEI / IDX", badge: "Indonesia" },
  { key: "US", label: "WALL STREET", badge: "US Markets" },
  { key: "KRX", label: "KRX KOREA", badge: "Korea" },
  { key: "ASX", label: "ASX AUSTRALIA", badge: "Australia" },
  { key: "ETF", label: "ETF GLOBAL", badge: "Indeks S&P" },
  { key: "CRYPTO", label: "KRIPTO", badge: "Digital Gold" },
];

export const MarketExplorer: React.FC<MarketExplorerProps> = ({
  activeTicker,
  knownStocks = MOCK_STOCKS,
  onSelectStock,
  watchlist,
  onToggleWatchlist,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<MarketRegion>("ALL");

  const watchlistSet = useMemo(() => new Set(watchlist), [watchlist]);

  const stocks = useMemo(() => {
    return Object.values(knownStocks).filter((s) => {
      if (selectedRegion === "ALL") return true;
      if (selectedRegion === "IDX") return s.exchange === "IDX";
      if (selectedRegion === "US")
        return s.exchange === "NASDAQ" || s.exchange === "NYSE";
      if (selectedRegion === "KRX") return s.exchange === "KRX";
      if (selectedRegion === "ASX") return s.exchange === "ASX";
      if (selectedRegion === "ETF") return s.category.includes("ETF");
      if (selectedRegion === "CRYPTO") return s.exchange === "CRYPTO";
      return true;
    });
  }, [knownStocks, selectedRegion]);

  return (
    <section
      aria-label="Multi-Market Explorer"
      className="w-full py-6 sm:py-8 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 overflow-x-hidden"
    >
      {/* Header and Filter Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 sm:mb-6 pb-3 border-b border-white/[0.08] gap-3 sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono font-bold tracking-widest text-[#F5B700] uppercase">
            <Globe2 className="w-4 h-4 text-[#F5B700] shrink-0" />
            <span className="truncate">MULTI-MARKET EXPLORER & GLOBAL WATCH</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-bold text-white mt-1 leading-snug">
            Jelajahi Emiten Unggulan Multi-Bursa Internasional
          </h3>
        </div>

        {/* Region Filter Buttons (Touch-scrollable horizontal strip on mobile without page overflow) */}
        <div
          role="tablist"
          aria-label="Filter bursa internasional"
          className="w-full md:w-auto -mx-1 px-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1.5"
        >
          {MARKET_REGIONS.map((reg) => (
            <button
              key={reg.key}
              type="button"
              role="tab"
              aria-selected={selectedRegion === reg.key}
              aria-label={`Filter bursa ${reg.label} (${reg.badge})`}
              onClick={() => setSelectedRegion(reg.key)}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-all duration-200 ${
                selectedRegion === reg.key
                  ? "bg-[#F5B700] text-navy-950 shadow-gold scale-[1.02]"
                  : "bg-white/[0.04] text-white/60 hover:text-white hover:bg-white/[0.08] border border-white/[0.06]"
              }`}
            >
              {reg.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {stocks.map((s) => {
          const isPositive = s.changePercent >= 0;
          const isActive =
            s.ticker.toUpperCase() === activeTicker.toUpperCase() ||
            s.yahooSymbol.toUpperCase() === activeTicker.toUpperCase();
          const isWatched = watchlistSet.has(s.ticker);

          return (
            <motion.div
              key={s.id}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className={`relative rounded-2xl p-3.5 sm:p-4 transition-all duration-300 border flex flex-col justify-between min-w-0 overflow-hidden ${
                isActive
                  ? "bg-[#0A192F] border-[#F5B700] ring-1 ring-[#F5B700]/40 shadow-gold"
                  : "bg-[#0A192F]/60 border-white/[0.08] hover:border-white/20 hover:bg-[#0A192F]/90"
              }`}
            >
              <div className="min-w-0">
                {/* Top Row: Ticker & Star */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-black text-base sm:text-lg text-white truncate">
                      {s.ticker}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/60 shrink-0">
                      {s.exchange}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWatchlist(s.ticker);
                    }}
                    aria-label={
                      isWatched
                        ? `Hapus ${s.ticker} dari Watchlist`
                        : `Tambah ${s.ticker} ke Watchlist`
                    }
                    aria-pressed={isWatched}
                    className={`min-h-[34px] min-w-[34px] p-1.5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      isWatched
                        ? "text-[#F5B700] bg-[#F5B700]/10 border-[#F5B700]/30"
                        : "text-white/30 hover:text-white/80 border-transparent hover:border-white/10"
                    }`}
                    title={isWatched ? "Hapus dari Watchlist" : "Tambah ke Watchlist"}
                  >
                    <Star className={`w-4 h-4 ${isWatched ? "fill-current" : ""}`} />
                  </button>
                </div>

                {/* Company Name & Sector */}
                <div className="text-xs text-white/80 font-medium truncate mb-1">
                  {s.name}
                </div>
                <div className="text-[10px] text-white/40 truncate mb-2.5 sm:mb-3">
                  {s.category}
                </div>

                {/* Price & Change */}
                <div className="my-1.5 sm:my-2 flex sm:block items-baseline justify-between gap-2">
                  <div className="text-base sm:text-lg font-mono font-bold text-white truncate">
                    {formatCurrency(s.price, s.currency, s.currencySymbol)}
                  </div>
                  <div
                    className={`text-xs font-mono font-semibold flex items-center gap-1 mt-0.5 shrink-0 ${
                      isPositive ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {isPositive ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isPositive ? "+" : ""}
                      {s.changePercent.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Action Button */}
              <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-white/40 truncate">
                  Vol: {s.volumeDisplay}
                </span>

                <button
                  onClick={() => onSelectStock(s.yahooSymbol || s.ticker)}
                  className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 shrink-0 transition-all ${
                    isActive
                      ? "bg-[#F5B700] text-navy-950"
                      : "bg-white/[0.06] hover:bg-[#F5B700] text-white/80 hover:text-navy-950"
                  }`}
                >
                  <span>{isActive ? "Aktif" : "Analisis"}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};
