"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Newspaper,
  ExternalLink,
  Clock,
  Building,
  RefreshCw,
  Sparkles,
  AlertCircle,
  WifiOff,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { StockData, StockNewsItem } from "@/types/stock";
import {
  NewsCategory,
  NEWS_CATEGORY_TABS,
  classifyNewsItemCategory,
  filterNewsByQuery,
  buildFallbackNewsForCategory,
} from "@/lib/news";

interface MarketNewsSectionProps {
  stock: StockData;
  onSelectStock?: (ticker: string) => void;
}

export const MarketNewsSection: React.FC<MarketNewsSectionProps> = ({
  stock,
  onSelectStock,
}) => {
  const [activeCategory, setActiveCategory] = useState<NewsCategory>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [newsList, setNewsList] = useState<StockNewsItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedNotice, setFeedNotice] = useState<string | null>(null);

  const fetchNewsForCategory = useCallback(
    async (category: NewsCategory, currentStock: StockData) => {
      setIsLoading(true);
      setFeedNotice(null);

      const categoryTab = NEWS_CATEGORY_TABS.find((t) => t.id === category);
      const querySymbol =
        category === "ALL"
          ? currentStock.yahooSymbol || currentStock.ticker
          : categoryTab?.query || currentStock.yahooSymbol;

      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(querySymbol)}`
        );
        if (res.ok) {
          const json = await res.json();
          if (
            json.success &&
            Array.isArray(json.news) &&
            json.news.length > 0
          ) {
            setNewsList(json.news);
            setIsLoading(false);
            return;
          }
          // Upstream returned ok but empty news list -> safe fallback with clear notice
          setNewsList(buildFallbackNewsForCategory(currentStock, category));
          setFeedNotice(
            `Feed berita live untuk topik ${categoryTab?.label || category} sedang kosong. Menampilkan ringkasan referensi pasar.`
          );
          setIsLoading(false);
          return;
        }

        throw new Error(`HTTP ${res.status}`);
      } catch {
        setNewsList(buildFallbackNewsForCategory(currentStock, category));
        setFeedNotice(
          "Koneksi feed berita live tidak terjangkau sementara. Menampilkan ringkasan cadangan aman."
        );
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchNewsForCategory(activeCategory, stock);
  }, [activeCategory, stock, fetchNewsForCategory]);

  const activeCategoryLabel = useMemo(() => {
    return (
      NEWS_CATEGORY_TABS.find((t) => t.id === activeCategory)?.label || "All"
    );
  }, [activeCategory]);

  const displayedNews = useMemo(
    () => filterNewsByQuery(newsList, searchQuery),
    [newsList, searchQuery]
  );

  const categoryBadgeColor = (cat: "IDX" | "GLOBAL" | "CRYPTO") => {
    if (cat === "IDX") {
      return "bg-[#F5B700]/15 text-[#F5B700] border-[#F5B700]/30";
    }
    if (cat === "CRYPTO") {
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    }
    return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
  };

  return (
    <section
      id="section-news"
      aria-label="Market News Feed"
      className="w-full py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 pb-3 border-b border-white/[0.08] gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[#F5B700] uppercase">
            <Newspaper className="w-4 h-4 text-[#F5B700] shrink-0" />
            <span>04 / 04 — MARKET NEWS & RILIS MEDIA TERKINI</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold text-white mt-1 leading-snug">
            {activeCategory === "ALL"
              ? `Berita & Sentimen Terkini ${stock.name} (${stock.ticker})`
              : `Sorotan Berita Pasar: ${activeCategoryLabel}`}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void fetchNewsForCategory(activeCategory, stock)}
            aria-label="Segarkan daftar berita pasar"
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-white/75 hover:text-[#F5B700] flex items-center gap-1.5 transition-all"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isLoading ? "animate-spin text-[#F5B700]" : ""
              }`}
            />
            <span>Segarkan Berita</span>
          </button>

          <a
            href={`https://finance.yahoo.com/quote/${encodeURIComponent(
              stock.yahooSymbol
            )}/news`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#F5B700]/15 hover:bg-[#F5B700] text-[#F5B700] hover:text-navy-950 border border-[#F5B700]/30 text-xs font-mono font-bold flex items-center gap-1.5 transition-all"
          >
            <span>Yahoo Newsroom</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Category / Topic Filter Tabs + Compact News Search Input */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div
          role="tablist"
          aria-label="Filter topik berita pasar"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {NEWS_CATEGORY_TABS.map((tab) => {
            const isActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(tab.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold whitespace-nowrap shrink-0 border transition-all ${
                  isActive
                    ? "bg-[#F5B700] text-navy-950 border-[#F5B700] shadow-gold"
                    : "bg-white/[0.04] text-white/65 hover:text-white hover:bg-white/[0.08] border-white/[0.08]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari berita berdasarkan judul, penerbit, atau ticker"
              placeholder="Cari berita, penerbit, atau ticker..."
              className="w-full min-h-[36px] pl-8 pr-8 py-1.5 rounded-xl bg-[#0A192F]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/35 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Bersihkan pencarian berita"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-white/45 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <span className="text-[11px] font-mono text-white/45 shrink-0">
            {displayedNews.length} artikel ·{" "}
            <b className="text-white/80">{activeCategoryLabel}</b>
          </span>
        </div>
      </div>

      {/* Fallback / Degraded Network Status Banner */}
      {feedNotice && !isLoading && (
        <div
          role="status"
          className="mb-5 px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-mono text-amber-200"
        >
          <div className="flex items-start sm:items-center gap-2">
            <WifiOff className="w-4 h-4 text-[#F5B700] shrink-0 mt-0.5 sm:mt-0" />
            <span>{feedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchNewsForCategory(activeCategory, stock)}
            className="min-h-[32px] px-3 py-1 rounded-lg bg-[#F5B700]/20 hover:bg-[#F5B700] text-[#F5B700] hover:text-navy-950 font-bold text-[11px] inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 transition-all"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Coba Muat Ulang</span>
          </button>
        </div>
      )}

      {/* News Grid / Loading Skeleton / Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-52 rounded-2xl bg-[#0A192F]/50 border border-white/[0.06] p-5 flex flex-col justify-between animate-pulse"
            >
              <div className="space-y-3">
                <div className="w-1/3 h-4 bg-white/10 rounded" />
                <div className="w-full h-5 bg-white/10 rounded" />
                <div className="w-4/5 h-5 bg-white/10 rounded" />
              </div>
              <div className="w-1/2 h-4 bg-white/10 rounded" />
            </div>
          ))}
        </div>
      ) : displayedNews.length === 0 ? (
        <div className="rounded-3xl p-8 sm:p-10 bg-[#0A192F]/70 border border-dashed border-white/15 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F5B700]/10 border border-[#F5B700]/25 text-[#F5B700] flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-white">
            {searchQuery.trim()
              ? `Tidak Ada Berita Cocok untuk "${searchQuery.trim()}"`
              : `Belum Ada Berita untuk Kategori ${activeCategoryLabel}`}
          </h4>
          <p className="text-xs text-white/55 max-w-md mx-auto">
            {searchQuery.trim()
              ? "Ubah kata kunci pencarian atau tampilkan kembali seluruh artikel di kategori ini."
              : "Coba segarkan feed berita atau kembali ke tab All untuk melihat seluruh rilis pasar terbaru."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs shadow-gold transition-all"
              >
                Reset Pencarian
              </button>
            )}
            {activeCategory !== "ALL" && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory("ALL");
                  setSearchQuery("");
                }}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono font-bold text-xs transition-all"
              >
                Tampilkan Semua Berita
              </button>
            )}
            <button
              type="button"
              onClick={() => void fetchNewsForCategory(activeCategory, stock)}
              className="min-h-[38px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono font-bold text-xs transition-all"
            >
              Segarkan Feed
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedNews.map((item, idx) => {
            const itemCat =
              activeCategory === "ALL"
                ? classifyNewsItemCategory(item, stock)
                : activeCategory;
            const catLabel = itemCat === "GLOBAL" ? "US / Global" : itemCat;

            return (
              <motion.a
                key={item.uuid || idx}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="group relative rounded-2xl bg-[#0A192F]/75 border border-white/[0.08] hover:border-[#F5B700]/40 shadow-glass backdrop-blur-xl overflow-hidden flex flex-col justify-between transition-all"
              >
                <div>
                  {/* Thumbnail or Decorative Header Bar */}
                  {item.thumbnailUrl ? (
                    <div className="relative h-40 w-full overflow-hidden bg-navy-950 border-b border-white/[0.06]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover opacity-85 group-hover:scale-105 group-hover:opacity-100 transition-all duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A192F] via-transparent to-transparent" />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#040914]/85 border border-white/15 text-[10px] font-mono font-bold text-[#F5B700] backdrop-blur-md truncate">
                          {item.publisher}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border backdrop-blur-md shrink-0 ${categoryBadgeColor(
                            itemCat
                          )}`}
                        >
                          {catLabel}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 pb-0 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5B700]/10 border border-[#F5B700]/25 text-[11px] font-mono font-bold text-[#F5B700] truncate">
                        <Building className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.publisher}</span>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${categoryBadgeColor(
                            itemCat
                          )}`}
                        >
                          {catLabel}
                        </span>
                        <Sparkles className="w-4 h-4 text-white/20 group-hover:text-[#F5B700] transition-colors" />
                      </div>
                    </div>
                  )}

                  {/* Article Title & Related Tickers */}
                  <div className="p-5">
                    <h4 className="font-bold text-white group-hover:text-[#F5B700] transition-colors text-sm sm:text-base leading-snug line-clamp-3">
                      {item.title}
                    </h4>

                    {item.relatedTickers && item.relatedTickers.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        {item.relatedTickers.slice(0, 4).map((rt) => (
                          <span
                            key={rt}
                            onClick={(e) => {
                              if (onSelectStock) {
                                e.preventDefault();
                                e.stopPropagation();
                                onSelectStock(rt);
                              }
                            }}
                            className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] hover:bg-[#F5B700] text-cyan-300 hover:text-navy-950 border border-white/10 transition-colors cursor-pointer"
                          >
                            {rt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer: Release Time & External Link */}
                <div className="px-5 py-3.5 bg-[#061024]/70 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-white/50">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#06B6D4]" />
                    {item.publishedAtText}
                  </span>

                  <span className="inline-flex items-center gap-1 text-[#F5B700] font-bold group-hover:translate-x-0.5 transition-transform">
                    <span>Baca Artikel</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.a>
            );
          })}
        </div>
      )}
    </section>
  );
};
