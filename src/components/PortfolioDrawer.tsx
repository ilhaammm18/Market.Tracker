"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Briefcase,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  PieChart,
  Edit3,
  RotateCcw,
  ArrowUpRight,
  Coins,
  Check,
  Download,
  Upload,
  FileJson,
  FileSpreadsheet,
  AlertCircle,
  History,
  Banknote,
  ArrowDownLeft,
  Sparkles,
  CloudUpload,
  Cloud,
  CloudOff,
  Loader2,
} from "lucide-react";
import {
  PortfolioItem,
  PortfolioCurrency,
  PortfolioImportMode,
  PortfolioTransaction,
  TransactionType,
  TransactionFilterType,
  RiskProfileType,
  StockData,
} from "@/types/stock";
import { useAuth } from "@/components/AuthProvider";
import {
  CloudUserData,
  hasMigratableLocalData,
  markLocalDataMigrated,
  migrateLocalDataToCloud,
  pushTransactions,
} from "@/lib/cloudSync";
import {
  calculatePortfolioSummary,
  FX_RATES_TO_IDR,
  resolveStockForPortfolio,
  DEFAULT_PORTFOLIO_ITEMS,
  PortfolioFilterCategory,
  filterAndSummarizeByCategory,
  matchesPortfolioCategory,
  triggerPortfolioDownload,
  parsePortfolioImportJSON,
  applyPortfolioImport,
  getCurrencySymbolByCode,
} from "@/lib/portfolio";
import {
  loadTransactions,
  saveTransactions,
  appendTransaction,
  deleteTransaction,
  filterTransactionsByType,
  summarizeTransactions,
  triggerTransactionsCsvDownload,
  formatTransactionDate,
  DEFAULT_TRANSACTIONS,
} from "@/lib/transactions";
import { PortfolioAllocationPanel } from "@/components/PortfolioAllocationPanel";
import { formatCurrency } from "@/lib/utils";

interface PortfolioDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  portfolio: PortfolioItem[];
  knownStocks: Record<string, StockData>;
  onUpdatePortfolio: (nextItems: PortfolioItem[]) => void;
  onSelectStock?: (ticker: string) => void;
  transactions?: PortfolioTransaction[];
  onUpdateTransactions?: (nextTx: PortfolioTransaction[]) => void;
  riskProfile?: RiskProfileType;
  onRiskProfileChange?: (profile: RiskProfileType) => void;
  onCloudDataMigrated?: (merged: CloudUserData) => void;
}

export const PortfolioDrawer: React.FC<PortfolioDrawerProps> = ({
  isOpen,
  onClose,
  portfolio,
  knownStocks,
  onUpdatePortfolio,
  onSelectStock,
  transactions: externalTransactions,
  onUpdateTransactions,
  riskProfile,
  onRiskProfileChange,
  onCloudDataMigrated,
}) => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [drawerTab, setDrawerTab] = useState<"portfolio" | "history">(
    "portfolio"
  );
  const [showMigrationBanner, setShowMigrationBanner] =
    useState<boolean>(false);
  const [isMigrating, setIsMigrating] = useState<boolean>(false);

  // Portfolio form state
  const [tickerInput, setTickerInput] = useState<string>("");
  const [quantityInput, setQuantityInput] = useState<string>("");
  const [avgPriceInput, setAvgPriceInput] = useState<string>("");
  const [currencyInput, setCurrencyInput] =
    useState<PortfolioCurrency>("IDR");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] =
    useState<PortfolioFilterCategory>("ALL");
  const [importMode, setImportMode] = useState<PortfolioImportMode>("merge");
  const [ioFeedback, setIoFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Transaction History state (uses controlled prop when synced from parent, else localStorage)
  const [internalTransactions, setInternalTransactions] = useState<
    PortfolioTransaction[]
  >(DEFAULT_TRANSACTIONS);
  const transactions = externalTransactions ?? internalTransactions;
  const updateTransactionsState = useCallback(
    (
      updater:
        | PortfolioTransaction[]
        | ((prev: PortfolioTransaction[]) => PortfolioTransaction[])
    ) => {
      const next =
        typeof updater === "function" ? updater(transactions) : updater;
      setInternalTransactions(next);
      if (onUpdateTransactions) {
        onUpdateTransactions(next);
      } else if (isAuthenticated && user?.id) {
        void pushTransactions(user.id, next);
      }
    },
    [transactions, onUpdateTransactions, isAuthenticated, user?.id]
  );

  const [txFilter, setTxFilter] = useState<TransactionFilterType>("ALL");
  const [txTypeInput, setTxTypeInput] = useState<TransactionType>("DIVIDEND");
  const [txTickerInput, setTxTickerInput] = useState<string>("");
  const [txQtyInput, setTxQtyInput] = useState<string>("");
  const [txPriceInput, setTxPriceInput] = useState<string>("");
  const [txCurrencyInput, setTxCurrencyInput] =
    useState<PortfolioCurrency>("IDR");
  const [txNoteInput, setTxNoteInput] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tickerInputRef = useRef<HTMLInputElement | null>(null);
  const txTickerInputRef = useRef<HTMLInputElement | null>(null);

  // Sync transactions from localStorage on mount and whenever drawer opens (when uncontrolled)
  useEffect(() => {
    if (typeof window !== "undefined" && !externalTransactions) {
      setInternalTransactions(loadTransactions());
    }
  }, [isOpen, externalTransactions]);

  // Detect migratable localStorage data when user signs in
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      setShowMigrationBanner(hasMigratableLocalData(user.id));
    } else {
      setShowMigrationBanner(false);
    }
  }, [isAuthenticated, user?.id, isOpen]);

  // Support closing drawer with Escape key for keyboard accessibility
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const summary = useMemo(
    () => calculatePortfolioSummary(portfolio, knownStocks),
    [portfolio, knownStocks]
  );

  const categorySubtotal = useMemo(
    () => filterAndSummarizeByCategory(summary.allocation, activeCategory),
    [summary.allocation, activeCategory]
  );

  const categoryCounts = useMemo<Record<PortfolioFilterCategory, number>>(() => {
    const counts: Record<PortfolioFilterCategory, number> = {
      ALL: summary.allocation.length,
      IDX: 0,
      GLOBAL: 0,
      CRYPTO: 0,
    };
    for (const item of summary.allocation) {
      if (matchesPortfolioCategory(item, "CRYPTO")) counts.CRYPTO += 1;
      else if (matchesPortfolioCategory(item, "IDX")) counts.IDX += 1;
      else counts.GLOBAL += 1;
    }
    return counts;
  }, [summary.allocation]);

  const filteredTransactions = useMemo(
    () => filterTransactionsByType(transactions, txFilter),
    [transactions, txFilter]
  );

  const txStats = useMemo(
    () => summarizeTransactions(transactions),
    [transactions]
  );

  const categoryTabs: { id: PortfolioFilterCategory; label: string }[] = [
    { id: "ALL", label: "ALL" },
    { id: "IDX", label: "IDX" },
    { id: "GLOBAL", label: "US / Global" },
    { id: "CRYPTO", label: "CRYPTO" },
  ];

  const txFilterTabs: { id: TransactionFilterType; label: string }[] = [
    { id: "ALL", label: "Semua" },
    { id: "BUY", label: "BUY" },
    { id: "SELL", label: "SELL" },
    { id: "DIVIDEND", label: "DIVIDEN" },
  ];

  const isTotalPositive = summary.totalPnLIDR >= 0;

  const showTemporaryFeedback = useCallback(
    (type: "success" | "error", message: string) => {
      setIoFeedback({ type, message });
      setTimeout(() => {
        setIoFeedback(null);
      }, 3800);
    },
    []
  );

  // Auto-fill currency and suggested buy price when user types a known ticker
  const handleTickerChange = (val: string) => {
    const upper = val.toUpperCase();
    setTickerInput(upper);

    if (!editingId && upper.trim().length >= 2) {
      const matched = resolveStockForPortfolio(upper, knownStocks);
      if (matched) {
        const curr = matched.currency.toUpperCase();
        if (
          curr === "IDR" ||
          curr === "USD" ||
          curr === "KRW" ||
          curr === "AUD"
        ) {
          setCurrencyInput(curr as PortfolioCurrency);
        }
        if (!avgPriceInput) {
          setAvgPriceInput(String(matched.price));
        }
      } else if (upper.endsWith(".JK")) {
        setCurrencyInput("IDR");
      }
    }
  };

  const handleTxTickerChange = (val: string) => {
    const upper = val.toUpperCase();
    setTxTickerInput(upper);
    if (upper.trim().length >= 2) {
      const matched = resolveStockForPortfolio(upper, knownStocks);
      if (matched) {
        const curr = matched.currency.toUpperCase();
        if (
          curr === "IDR" ||
          curr === "USD" ||
          curr === "KRW" ||
          curr === "AUD"
        ) {
          setTxCurrencyInput(curr as PortfolioCurrency);
        }
      } else if (upper.endsWith(".JK")) {
        setTxCurrencyInput("IDR");
      }
    }
  };

  const resetForm = () => {
    setTickerInput("");
    setQuantityInput("");
    setAvgPriceInput("");
    setCurrencyInput("IDR");
    setEditingId(null);
  };

  const resetTxForm = () => {
    setTxTickerInput("");
    setTxQtyInput("");
    setTxPriceInput("");
    setTxNoteInput("");
  };

  const handleSubmitPosition = (e: React.FormEvent) => {
    e.preventDefault();
    const rawTicker = tickerInput.trim().toUpperCase();
    const qty = parseFloat(quantityInput);
    const avgPrice = parseFloat(avgPriceInput);

    if (
      !rawTicker ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      !Number.isFinite(avgPrice) ||
      avgPrice <= 0
    ) {
      return;
    }

    const matched = resolveStockForPortfolio(rawTicker, knownStocks);
    const inferredExchange =
      matched?.exchange ||
      (rawTicker.endsWith(".JK") || currencyInput === "IDR"
        ? "IDX"
        : rawTicker.endsWith("-USD")
        ? "CRYPTO"
        : currencyInput === "KRW"
        ? "KRX"
        : currencyInput === "AUD"
        ? "ASX"
        : "NASDAQ");

    const inferredName = matched?.name || `${rawTicker} (${inferredExchange})`;

    if (editingId) {
      const prevItem = portfolio.find((p) => p.id === editingId);
      const next = portfolio.map((item) =>
        item.id === editingId
          ? {
              ...item,
              ticker: rawTicker,
              name: inferredName,
              exchange: inferredExchange,
              quantity: qty,
              avgBuyPrice: avgPrice,
              currency: currencyInput,
              assetType: inferredExchange,
            }
          : item
      );
      onUpdatePortfolio(next);

      // Automatically record transaction delta on edit
      if (prevItem) {
        const qtyDelta = Number((qty - prevItem.quantity).toFixed(6));
        if (qtyDelta > 0) {
          updateTransactionsState((prev) =>
            appendTransaction(prev, {
              ticker: rawTicker,
              type: "BUY",
              quantity: qtyDelta,
              price: avgPrice,
              currency: currencyInput,
              note: "Penambahan unit saat edit posisi",
            })
          );
        } else if (qtyDelta < 0) {
          const sellPrice =
            matched && matched.currency.toUpperCase() === currencyInput
              ? matched.price
              : avgPrice;
          updateTransactionsState((prev) =>
            appendTransaction(prev, {
              ticker: rawTicker,
              type: "SELL",
              quantity: Math.abs(qtyDelta),
              price: sellPrice,
              currency: currencyInput,
              note: "Pengurangan unit saat edit posisi",
            })
          );
        } else if (avgPrice !== prevItem.avgBuyPrice) {
          updateTransactionsState((prev) =>
            appendTransaction(prev, {
              ticker: rawTicker,
              type: "BUY",
              quantity: qty,
              price: avgPrice,
              currency: currencyInput,
              note: "Penyesuaian harga rata-rata posisi",
            })
          );
        }
      }

      showTemporaryFeedback(
        "success",
        `✓ Posisi ${rawTicker} diperbarui & tercatat di riwayat`
      );
      resetForm();
      return;
    }

    // Check if ticker already exists in portfolio — if so, compute weighted average buy price
    const existingIndex = portfolio.findIndex(
      (item) => item.ticker.toUpperCase() === rawTicker
    );

    if (existingIndex >= 0) {
      const existing = portfolio[existingIndex];
      const totalQty = existing.quantity + qty;
      const weightedAvg =
        (existing.quantity * existing.avgBuyPrice + qty * avgPrice) / totalQty;

      const next = [...portfolio];
      next[existingIndex] = {
        ...existing,
        quantity: Number(totalQty.toFixed(6)),
        avgBuyPrice: Number(weightedAvg.toFixed(4)),
        currency: currencyInput,
      };
      onUpdatePortfolio(next);

      updateTransactionsState((prev) =>
        appendTransaction(prev, {
          ticker: rawTicker,
          type: "BUY",
          quantity: qty,
          price: avgPrice,
          currency: currencyInput,
          note: "Average posisi portofolio",
        })
      );
      showTemporaryFeedback(
        "success",
        `✓ Average ${rawTicker} tersimpan & tercatat di riwayat BUY`
      );
    } else {
      const newItem: PortfolioItem = {
        id: `pos-${Date.now()}`,
        ticker: rawTicker,
        name: inferredName,
        exchange: inferredExchange,
        quantity: qty,
        avgBuyPrice: avgPrice,
        currency: currencyInput,
        assetType: inferredExchange,
      };
      onUpdatePortfolio([newItem, ...portfolio]);

      updateTransactionsState((prev) =>
        appendTransaction(prev, {
          ticker: rawTicker,
          type: "BUY",
          quantity: qty,
          price: avgPrice,
          currency: currencyInput,
          note: "Pembelian posisi aset baru",
        })
      );
      showTemporaryFeedback(
        "success",
        `✓ ${rawTicker} ditambahkan & tercatat di riwayat BUY`
      );
    }

    resetForm();
  };

  const handleSubmitManualTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const rawTicker = txTickerInput.trim().toUpperCase();
    const qty = parseFloat(txQtyInput);
    const price = parseFloat(txPriceInput);

    if (
      !rawTicker ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return;
    }

    updateTransactionsState((prev) =>
      appendTransaction(prev, {
        ticker: rawTicker,
        type: txTypeInput,
        quantity: qty,
        price,
        currency: txCurrencyInput,
        note:
          txNoteInput.trim() ||
          (txTypeInput === "DIVIDEND"
            ? `Pencatatan dividen ${rawTicker}`
            : txTypeInput === "SELL"
            ? `Penjualan manual ${rawTicker}`
            : `Pembelian manual ${rawTicker}`),
      })
    );

    showTemporaryFeedback(
      "success",
      `✓ Transaksi ${txTypeInput} ${rawTicker} dicatat`
    );
    resetTxForm();
  };

  const handleQuickRecordDividend = (
    ticker: string,
    quantity: number,
    currency: string
  ) => {
    setDrawerTab("history");
    setTxTypeInput("DIVIDEND");
    setTxTickerInput(ticker.toUpperCase());
    setTxQtyInput(String(quantity));
    const upperCurr = currency.toUpperCase();
    if (
      upperCurr === "IDR" ||
      upperCurr === "USD" ||
      upperCurr === "AUD" ||
      upperCurr === "KRW"
    ) {
      setTxCurrencyInput(upperCurr as PortfolioCurrency);
    }
    setTxNoteInput(`Dividen tunai ${ticker.toUpperCase()}`);
    setTimeout(() => {
      txTickerInputRef.current?.focus();
    }, 120);
  };

  const handleDeleteTransaction = (id: string) => {
    updateTransactionsState((prev) => deleteTransaction(prev, id));
    showTemporaryFeedback("success", "✓ Entri riwayat transaksi dihapus");
  };

  const handleRestoreDemoTransactions = () => {
    saveTransactions(DEFAULT_TRANSACTIONS);
    updateTransactionsState(DEFAULT_TRANSACTIONS);
    setTxFilter("ALL");
    showTemporaryFeedback("success", "✓ Riwayat transaksi contoh dimuat");
  };

  const handleMigrateLocalToCloud = async () => {
    if (!user?.id) return;
    setIsMigrating(true);
    const result = await migrateLocalDataToCloud(user.id);
    setIsMigrating(false);

    if (result.success) {
      setShowMigrationBanner(false);
      if (result.mergedData) {
        onUpdatePortfolio(result.mergedData.portfolio);
        updateTransactionsState(result.mergedData.transactions);
        if (onCloudDataMigrated) {
          onCloudDataMigrated(result.mergedData);
        }
      }
      showTemporaryFeedback(
        "success",
        `✓ Migrasi sukses (${result.migratedCounts.portfolio} aset, ${result.migratedCounts.transactions} log)`
      );
    } else {
      showTemporaryFeedback(
        "error",
        `✗ ${result.error || "Gagal memigrasikan data lokal ke cloud."}`
      );
    }
  };

  const handleDismissMigration = () => {
    if (user?.id) {
      markLocalDataMigrated(user.id);
    }
    setShowMigrationBanner(false);
  };

  const handleStartEdit = (itemId: string) => {
    const target = portfolio.find((p) => p.id === itemId);
    if (!target) return;
    setEditingId(target.id);
    setTickerInput(target.ticker);
    setQuantityInput(String(target.quantity));
    setAvgPriceInput(String(target.avgBuyPrice));
    setCurrencyInput((target.currency as PortfolioCurrency) || "IDR");
    setTimeout(() => {
      tickerInputRef.current?.focus();
    }, 80);
  };

  const handleRemovePosition = (id: string) => {
    const target = portfolio.find((item) => item.id === id);
    const next = portfolio.filter((item) => item.id !== id);
    onUpdatePortfolio(next);

    if (target) {
      const matched = resolveStockForPortfolio(target.ticker, knownStocks);
      const sellPrice =
        matched &&
        matched.currency.toUpperCase() === target.currency.toUpperCase() &&
        matched.price > 0
          ? matched.price
          : target.avgBuyPrice;

      updateTransactionsState((prev) =>
        appendTransaction(prev, {
          ticker: target.ticker,
          type: "SELL",
          quantity: target.quantity,
          price: sellPrice,
          currency: target.currency,
          note: "Penutupan / hapus posisi portofolio",
        })
      );
      showTemporaryFeedback(
        "success",
        `✓ ${target.ticker} dihapus & dicatat sebagai SELL`
      );
    }

    if (editingId === id) {
      resetForm();
    }
  };

  const handleResetDemo = () => {
    onUpdatePortfolio(DEFAULT_PORTFOLIO_ITEMS);
    resetForm();
    showTemporaryFeedback("success", "✓ 3 Aset seed contoh berhasil dimuat");
  };

  const handleExport = (format: "json" | "csv") => {
    const ok = triggerPortfolioDownload(format, summary, portfolio);
    if (ok) {
      showTemporaryFeedback(
        "success",
        format === "json"
          ? "✓ File JSON berhasil diunduh"
          : "✓ File CSV berhasil diunduh"
      );
    } else {
      showTemporaryFeedback("error", "✗ Gagal mengunduh file portofolio.");
    }
  };

  const handleExportTransactionsCsv = () => {
    if (filteredTransactions.length === 0) return;
    const ok = triggerTransactionsCsvDownload(filteredTransactions);
    if (ok) {
      showTemporaryFeedback(
        "success",
        `✓ CSV riwayat (${filteredTransactions.length} log) berhasil diunduh`
      );
    } else {
      showTemporaryFeedback("error", "✗ Gagal mengekspor CSV riwayat transaksi.");
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json")) {
      showTemporaryFeedback(
        "error",
        "✗ File harus berformat .json (backup portofolio)."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      const parsed = parsePortfolioImportJSON(content);

      if (!parsed.success) {
        showTemporaryFeedback(
          "error",
          `✗ ${parsed.error || "Format file JSON tidak valid."}`
        );
        return;
      }

      const nextPortfolio = applyPortfolioImport(
        portfolio,
        parsed.items,
        importMode
      );
      onUpdatePortfolio(nextPortfolio);
      resetForm();
      showTemporaryFeedback(
        "success",
        `✓ Berhasil mengimpor ${parsed.importedCount} aset (Mode ${
          importMode === "replace" ? "Replace" : "Merge"
        })`
      );
    };
    reader.onerror = () => {
      showTemporaryFeedback("error", "✗ Gagal membaca file yang dipilih.");
    };
    reader.readAsText(file);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
          />

          {/* Slide-over Drawer Panel (Full-width on mobile, max-w-lg on tablet/desktop) */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Multi-Asset Portfolio dan Riwayat Transaksi"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 240 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full sm:max-w-lg bg-[#071326]/95 border-l border-white/10 shadow-2xl backdrop-blur-2xl flex flex-col justify-between overflow-hidden"
          >
            {/* 1. Drawer Header */}
            <div className="px-4 py-3.5 sm:p-5 border-b border-white/10 flex items-center justify-between bg-[#040914]/60">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="p-2 sm:p-2.5 rounded-xl bg-[#F5B700]/15 text-[#F5B700] border border-[#F5B700]/30 shadow-gold shrink-0">
                  {drawerTab === "history" ? (
                    <History className="w-4 h-4 sm:w-5 sm:h-5" />
                  ) : (
                    <Briefcase className="w-4 h-4 sm:w-5 sm:h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-white text-sm sm:text-base tracking-tight truncate">
                      Multi-Asset Portfolio & PnL
                    </h3>
                    <span className="text-[9px] sm:text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      AUTO-IDR FX
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-white/50 font-mono truncate">
                    {portfolio.length} posisi aktif · {transactions.length}{" "}
                    riwayat transaksi
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  aria-label="Reset ke 3 aset portofolio contoh"
                  className="min-h-[38px] min-w-[38px] p-2 rounded-xl text-white/40 hover:text-[#F5B700] hover:bg-white/10 flex items-center justify-center transition-colors"
                  title="Reset ke 3 Aset Seed Default (BBCA.JK, NVDA, BTC-USD)"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup drawer portofolio"
                  className="min-h-[38px] min-w-[38px] p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 1B. Mobile-First Primary Tab Switcher: Portofolio vs Riwayat Transaksi */}
            <div className="px-3.5 sm:px-5 pt-3 pb-2 border-b border-white/[0.06] bg-[#040914]/45">
              <div
                role="tablist"
                aria-label="Tab drawer portofolio"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#040914]/90 border border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === "portfolio"}
                  onClick={() => setDrawerTab("portfolio")}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg font-mono text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    drawerTab === "portfolio"
                      ? "bg-[#F5B700] text-navy-950 shadow-gold"
                      : "text-white/60 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Portofolio ({portfolio.length})</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === "history"}
                  onClick={() => setDrawerTab("history")}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg font-mono text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    drawerTab === "history"
                      ? "bg-[#F5B700] text-navy-950 shadow-gold"
                      : "text-white/60 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Riwayat Transaksi ({transactions.length})</span>
                </button>
              </div>
            </div>

            {/* 2. Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-4 sm:space-y-5">
              {/* Local-to-Cloud Migration Banner (Shown when logged in & local data detected) */}
              {isAuthenticated && showMigrationBanner && (
                <div className="rounded-2xl p-3.5 sm:p-4 bg-gradient-to-r from-cyan-500/15 via-emerald-500/10 to-[#0A192F] border border-cyan-400/35 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 shrink-0">
                      <CloudUpload className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-mono text-xs font-extrabold text-white">
                        Migrasi Data Lokal ke Cloud
                      </h4>
                      <p className="text-[11px] text-white/65 leading-relaxed mt-0.5">
                        Terdeteksi data portofolio, transaksi, watchlist, atau
                        price alerts di penyimpanan lokal browser. Unggah aman
                        ke akun Supabase Anda dengan deduplikasi otomatis.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isMigrating}
                      onClick={handleDismissMigration}
                      className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[11px] font-mono font-bold text-white/65 hover:text-white transition-all disabled:opacity-50"
                    >
                      Lewati
                    </button>
                    <button
                      type="button"
                      disabled={isMigrating}
                      onClick={handleMigrateLocalToCloud}
                      className="min-h-[34px] px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-mono font-extrabold text-[11px] flex items-center gap-1.5 shadow-lg transition-all disabled:opacity-60"
                    >
                      {isMigrating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isMigrating ? "Mengunggah..." : "Migrasi ke Cloud"}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {drawerTab === "portfolio" ? (
                <>
                  {/* A. Portfolio Valuation & Floating PnL Summary Card (IDR) */}
                  <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#0A192F] via-[#0F264A]/90 to-[#0A192F] border border-[#F5B700]/30 shadow-glass relative overflow-hidden">
                    <div className="flex items-center justify-between text-[11px] font-mono text-white/60 mb-1">
                      <span className="uppercase tracking-wider flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-[#F5B700]" />
                        TOTAL PORTFOLIO EQUITY (IDR)
                      </span>
                      <span className="text-[10px] text-cyan-300">
                        1 USD ≈ Rp {FX_RATES_TO_IDR.USD.toLocaleString("id-ID")}
                      </span>
                    </div>

                    <div className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight my-1">
                      {formatCurrency(summary.totalEquityIDR, "IDR", "Rp")}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-2 border-t border-white/10">
                      <div>
                        <span className="text-[10px] font-mono text-white/45 block">
                          Modal Beli Gabungan (Cost Basis)
                        </span>
                        <span className="text-xs font-mono font-bold text-white/80">
                          {formatCurrency(summary.totalCostIDR, "IDR", "Rp")}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] font-mono text-white/45 block">
                          Total Floating PnL
                        </span>
                        <div
                          className={`inline-flex items-center gap-1.5 font-mono text-xs font-extrabold ${
                            isTotalPositive
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }`}
                        >
                          {isTotalPositive ? (
                            <TrendingUp className="w-3.5 h-3.5" />
                          ) : (
                            <TrendingDown className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isTotalPositive ? "+" : ""}
                            {formatCurrency(summary.totalPnLIDR, "IDR", "Rp")} (
                            {isTotalPositive ? "+" : ""}
                            {summary.totalPnLPercent.toFixed(2)}%)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Multi-Asset Allocation Progress Bar */}
                    {summary.allocation.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-mono text-white/60">
                          <span className="flex items-center gap-1">
                            <PieChart className="w-3 h-3 text-[#F5B700]" />
                            ALOKASI ASET PORTOFOLIO
                          </span>
                          <span>100% EQUIVALENT IDR</span>
                        </div>

                        {/* Segmented Progress Bar */}
                        <div className="w-full h-2.5 rounded-full bg-navy-950 overflow-hidden flex gap-[2px] p-[1px] border border-white/10">
                          {summary.allocation.map((item) => (
                            <div
                              key={item.id}
                              style={{
                                width: `${Math.max(item.weightPercent, 3)}%`,
                                backgroundColor: item.color,
                              }}
                              className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-500"
                              title={`${item.ticker}: ${item.weightPercent.toFixed(
                                1
                              )}%`}
                            />
                          ))}
                        </div>

                        {/* Allocation Legend Chips */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                          {summary.allocation.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-1.5 text-[10px] font-mono text-white/75"
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="font-bold text-white">
                                {item.ticker}
                              </span>
                              <span className="text-white/50">
                                {item.weightPercent.toFixed(1)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* A2. Risk Allocation & Rebalancing Analytics Panel */}
                  <PortfolioAllocationPanel
                    summary={summary}
                    riskProfile={riskProfile}
                    onRiskProfileChange={onRiskProfileChange}
                  />

                  {/* B. Form Tambah / Edit Posisi Aset */}
                  <form
                    onSubmit={handleSubmitPosition}
                    className="rounded-2xl p-4 bg-[#0A192F]/80 border border-white/10 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#F5B700] uppercase tracking-wider flex items-center gap-1.5">
                        {editingId ? (
                          <>
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Posisi Aset</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah / Average Posisi Aset</span>
                          </>
                        )}
                      </span>

                      {editingId && (
                        <button
                          type="button"
                          onClick={resetForm}
                          className="text-[11px] font-mono text-white/50 hover:text-white underline"
                        >
                          Batal Edit
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-12 gap-2.5">
                      {/* Ticker Symbol Input */}
                      <div className="col-span-12 sm:col-span-7">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Kode Ticker (mis. BBCA.JK, NVDA, BTC-USD)
                        </label>
                        <input
                          ref={tickerInputRef}
                          type="text"
                          required
                          value={tickerInput}
                          onChange={(e) => handleTickerChange(e.target.value)}
                          placeholder="BBCA.JK / AAPL / BTC-USD"
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>

                      {/* Currency Select */}
                      <div className="col-span-12 sm:col-span-5">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Mata Uang
                        </label>
                        <select
                          value={currencyInput}
                          onChange={(e) =>
                            setCurrencyInput(
                              e.target.value as PortfolioCurrency
                            )
                          }
                          className="w-full min-h-[40px] px-2.5 py-2 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white focus:outline-none"
                        >
                          <option value="IDR">IDR (Rp)</option>
                          <option value="USD">USD ($)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="KRW">KRW (₩)</option>
                        </select>
                      </div>

                      {/* Quantity (Lembar / Unit) */}
                      <div className="col-span-6">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Jumlah Lembar / Unit
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.000001"
                          required
                          value={quantityInput}
                          onChange={(e) => setQuantityInput(e.target.value)}
                          placeholder={
                            currencyInput === "IDR" ? "1000 (10 Lot)" : "10"
                          }
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>

                      {/* Average Buy Price */}
                      <div className="col-span-6">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Harga Beli Rata-Rata ({currencyInput})
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.000001"
                          required
                          value={avgPriceInput}
                          onChange={(e) => setAvgPriceInput(e.target.value)}
                          placeholder={
                            currencyInput === "IDR" ? "9750" : "135.50"
                          }
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[42px] py-2.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs tracking-wide shadow-gold flex items-center justify-center gap-1.5 transition-all"
                    >
                      {editingId ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Simpan Perubahan Posisi</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Tambah ke Portofolio (Auto-Log BUY)</span>
                        </>
                      )}
                    </button>
                  </form>

                  {/* C. Daftar Aset yang Dimiliki + Filter Kategori Aset */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-mono font-bold text-white/70 uppercase tracking-wider">
                        Daftar Kepemilikan Aset ({categorySubtotal.count})
                      </span>
                      <span className="text-[10px] font-mono text-white/40">
                        Klik ticker untuk analisis grafik
                      </span>
                    </div>

                    {/* Asset Category Filter Tabs (ALL, IDX, US / Global, CRYPTO) */}
                    <div
                      role="tablist"
                      aria-label="Filter kategori kelas aset"
                      className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#040914]/90 border border-white/10"
                    >
                      {categoryTabs.map((tab) => {
                        const countInTab = categoryCounts[tab.id];
                        const isActive = activeCategory === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setActiveCategory(tab.id)}
                            className={`px-2 py-1.5 rounded-lg font-mono text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                              isActive
                                ? "bg-[#F5B700] text-navy-950 shadow-gold"
                                : "text-white/55 hover:text-white hover:bg-white/[0.06]"
                            }`}
                          >
                            <span className="truncate">{tab.label}</span>
                            <span
                              className={`px-1 rounded text-[9px] ${
                                isActive
                                  ? "bg-navy-950/20 text-navy-950"
                                  : "bg-white/10 text-white/60"
                              }`}
                            >
                              {countInTab}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Category Subtotal Banner */}
                    {activeCategory !== "ALL" && categorySubtotal.count > 0 && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs font-mono">
                        <div>
                          <span className="text-[10px] text-white/45 block">
                            Subtotal Kategori ({activeCategory})
                          </span>
                          <span className="font-bold text-white">
                            {formatCurrency(
                              categorySubtotal.subtotalEquityIDR,
                              "IDR",
                              "Rp"
                            )}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-white/45 block">
                            Subtotal PnL
                          </span>
                          <span
                            className={`font-bold ${
                              categorySubtotal.subtotalPnLIDR >= 0
                                ? "text-emerald-400"
                                : "text-rose-400"
                            }`}
                          >
                            {categorySubtotal.subtotalPnLIDR >= 0 ? "+" : ""}
                            {formatCurrency(
                              categorySubtotal.subtotalPnLIDR,
                              "IDR",
                              "Rp"
                            )}{" "}
                            ({categorySubtotal.subtotalPnLIDR >= 0 ? "+" : ""}
                            {categorySubtotal.subtotalPnLPercent.toFixed(2)}%)
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Actionable Empty State for Portfolio Assets */}
                    {categorySubtotal.items.length === 0 ? (
                      <div className="rounded-2xl p-6 sm:p-8 bg-gradient-to-b from-white/[0.03] to-transparent border border-dashed border-white/15 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-[#F5B700]/10 border border-[#F5B700]/25 text-[#F5B700] flex items-center justify-center mx-auto">
                          <Briefcase className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-white">
                            {activeCategory === "ALL"
                              ? "Portofolio Anda Masih Kosong"
                              : `Belum Ada Aset di Kategori ${activeCategory}`}
                          </p>
                          <p className="text-xs text-white/50 max-w-xs mx-auto leading-relaxed">
                            {activeCategory === "ALL"
                              ? "Mulai lacak nilai ekuitas & floating PnL lintas mata uang dengan menambahkan aset pertama atau memuat contoh portofolio."
                              : "Tampilkan seluruh kategori aset atau tambahkan emiten baru di kategori ini."}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          {activeCategory !== "ALL" ? (
                            <button
                              type="button"
                              onClick={() => setActiveCategory("ALL")}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs shadow-gold transition-all"
                            >
                              Tampilkan Semua Aset
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => tickerInputRef.current?.focus()}
                                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs flex items-center gap-1.5 shadow-gold transition-all"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Tambah Aset Pertama</span>
                              </button>
                              <button
                                type="button"
                                onClick={handleResetDemo}
                                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono font-bold text-xs flex items-center gap-1.5 transition-all"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                                <span>Muat 3 Aset Contoh</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      categorySubtotal.items.map((item) => {
                        const isProfit = item.pnlIDR >= 0;
                        const isIdxLot =
                          item.currency === "IDR" ||
                          item.ticker.endsWith(".JK") ||
                          item.exchange === "IDX";
                        const lotText = isIdxLot
                          ? ` (${(item.quantity / 100).toLocaleString("id-ID", {
                              maximumFractionDigits: 2,
                            })} Lot)`
                          : "";

                        return (
                          <div
                            key={item.id}
                            className="p-4 rounded-2xl bg-[#0A192F]/85 border border-white/[0.08] hover:border-[#F5B700]/35 transition-all group space-y-2.5"
                          >
                            {/* Top Row: Asset Identity & Actions */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="w-2.5 h-8 rounded-full shrink-0"
                                  style={{ backgroundColor: item.color }}
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (onSelectStock) {
                                          onSelectStock(item.ticker);
                                          onClose();
                                        }
                                      }}
                                      className="font-mono font-black text-sm text-white hover:text-[#F5B700] flex items-center gap-1 transition-colors"
                                    >
                                      <span>{item.ticker}</span>
                                      <ArrowUpRight className="w-3.5 h-3.5 text-[#F5B700]" />
                                    </button>
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-white/70 border border-white/10">
                                      {item.exchange}
                                    </span>
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F5B700]/15 text-[#F5B700]">
                                      {item.weightPercent.toFixed(1)}%
                                    </span>
                                  </div>
                                  <p className="text-xs text-white/50 truncate">
                                    {item.name}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickRecordDividend(
                                      item.ticker,
                                      item.quantity,
                                      item.currency
                                    )
                                  }
                                  aria-label={`Catat dividen untuk ${item.ticker}`}
                                  className="p-1.5 rounded-lg text-white/40 hover:text-[#F5B700] hover:bg-[#F5B700]/10 transition-colors"
                                  title={`Catat dividen untuk ${item.ticker}`}
                                >
                                  <Banknote className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(item.id)}
                                  aria-label={`Edit posisi ${item.ticker}`}
                                  className="p-1.5 rounded-lg text-white/40 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
                                  title="Edit posisi"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemovePosition(item.id)}
                                  aria-label={`Hapus ${item.ticker} dari portofolio`}
                                  className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                  title="Hapus aset dari portofolio (catat SELL)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Middle Grid: Quantity, Avg Buy, Current Market Price */}
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-[11px] font-mono">
                              <div>
                                <span className="text-[10px] text-white/40 block">
                                  Jumlah Unit
                                </span>
                                <span className="text-white/90 font-semibold">
                                  {item.quantity.toLocaleString("id-ID")}
                                  <span className="text-[#F5B700] text-[10px]">
                                    {lotText}
                                  </span>
                                </span>
                              </div>

                              <div>
                                <span className="text-[10px] text-white/40 block">
                                  Avg Buy Price
                                </span>
                                <span className="text-white/80 font-semibold">
                                  {formatCurrency(
                                    item.avgBuyPrice,
                                    item.currency,
                                    item.currencySymbol
                                  )}
                                </span>
                              </div>

                              <div className="text-right">
                                <span className="text-[10px] text-white/40 block">
                                  Harga Terkini
                                </span>
                                <span className="text-cyan-300 font-bold">
                                  {formatCurrency(
                                    item.currentPrice,
                                    item.currency,
                                    item.currencySymbol
                                  )}
                                </span>
                              </div>
                            </div>

                            {/* Bottom Row: Market Value (IDR) & Floating PnL Badge */}
                            <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] font-mono text-xs">
                              <div>
                                <span className="text-[10px] text-white/40 block">
                                  Nilai Aset (Equiv. IDR)
                                </span>
                                <span className="font-bold text-white">
                                  {formatCurrency(
                                    item.marketValueIDR,
                                    "IDR",
                                    "Rp"
                                  )}
                                </span>
                                {item.currency !== "IDR" && (
                                  <span className="text-[10px] text-white/45 ml-1.5">
                                    (
                                    {formatCurrency(
                                      item.marketValueOriginal,
                                      item.currency,
                                      item.currencySymbol
                                    )}
                                    )
                                  </span>
                                )}
                              </div>

                              <div
                                className={`px-2.5 py-1 rounded-xl border text-right ${
                                  isProfit
                                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                    : "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                }`}
                              >
                                <div className="font-bold flex items-center justify-end gap-1">
                                  {isProfit ? (
                                    <TrendingUp className="w-3 h-3" />
                                  ) : (
                                    <TrendingDown className="w-3 h-3" />
                                  )}
                                  <span>
                                    {isProfit ? "+" : ""}
                                    {item.pnlPercent.toFixed(2)}%
                                  </span>
                                </div>
                                <div className="text-[10px] opacity-90">
                                  {isProfit ? "+" : ""}
                                  {formatCurrency(item.pnlIDR, "IDR", "Rp")}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                /* ================= RIWAYAT TRANSAKSI (TRANSACTION LOG TAB) ================= */
                <div className="space-y-4">
                  {/* 1. Compact Transaction Cashflow Summary */}
                  <div className="grid grid-cols-3 gap-2 font-mono">
                    <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
                      <span className="text-[9px] uppercase text-emerald-300/80 block">
                        Total BUY
                      </span>
                      <span className="text-xs font-extrabold text-emerald-400 block truncate mt-0.5">
                        {formatCurrency(txStats.totalBuyIdr, "IDR", "Rp")}
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/25">
                      <span className="text-[9px] uppercase text-rose-300/80 block">
                        Total SELL
                      </span>
                      <span className="text-xs font-extrabold text-rose-400 block truncate mt-0.5">
                        {formatCurrency(txStats.totalSellIdr, "IDR", "Rp")}
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#F5B700]/10 border border-[#F5B700]/25">
                      <span className="text-[9px] uppercase text-[#F5B700]/90 block">
                        Total DIVIDEN
                      </span>
                      <span className="text-xs font-extrabold text-[#F5B700] block truncate mt-0.5">
                        {formatCurrency(txStats.totalDividendIdr, "IDR", "Rp")}
                      </span>
                    </div>
                  </div>

                  {/* 2. Quick Record Transaction Form (BUY / SELL / DIVIDEND) */}
                  <form
                    onSubmit={handleSubmitManualTransaction}
                    className="rounded-2xl p-4 bg-[#0A192F]/80 border border-white/10 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-[#F5B700] uppercase tracking-wider flex items-center gap-1.5">
                        <Banknote className="w-3.5 h-3.5" />
                        <span>Catat Transaksi / Dividen</span>
                      </span>
                      <span className="text-[10px] font-mono text-white/40">
                        Auto konversi ke IDR
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-2.5">
                      {/* Transaction Type */}
                      <div className="col-span-5">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Jenis
                        </label>
                        <select
                          value={txTypeInput}
                          onChange={(e) =>
                            setTxTypeInput(e.target.value as TransactionType)
                          }
                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white focus:outline-none"
                        >
                          <option value="DIVIDEND">DIVIDEND</option>
                          <option value="BUY">BUY</option>
                          <option value="SELL">SELL</option>
                        </select>
                      </div>

                      {/* Ticker */}
                      <div className="col-span-7">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Kode Ticker
                        </label>
                        <input
                          ref={txTickerInputRef}
                          type="text"
                          required
                          value={txTickerInput}
                          onChange={(e) => handleTxTickerChange(e.target.value)}
                          placeholder="BBCA.JK / NVDA"
                          className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>

                      {/* Quantity */}
                      <div className="col-span-4">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Unit / Lbr
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.000001"
                          required
                          value={txQtyInput}
                          onChange={(e) => setTxQtyInput(e.target.value)}
                          placeholder="5000"
                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>

                      {/* Price or Dividend per unit */}
                      <div className="col-span-5">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          {txTypeInput === "DIVIDEND"
                            ? "Dividen / Unit"
                            : "Harga Eksekusi"}
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.000001"
                          required
                          value={txPriceInput}
                          onChange={(e) => setTxPriceInput(e.target.value)}
                          placeholder={
                            txTypeInput === "DIVIDEND" ? "270" : "9750"
                          }
                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>

                      {/* Currency */}
                      <div className="col-span-3">
                        <label className="text-[10px] font-mono text-white/50 block mb-1">
                          Kurs
                        </label>
                        <select
                          value={txCurrencyInput}
                          onChange={(e) =>
                            setTxCurrencyInput(
                              e.target.value as PortfolioCurrency
                            )
                          }
                          className="w-full min-h-[38px] px-2 py-1.5 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white focus:outline-none"
                        >
                          <option value="IDR">IDR</option>
                          <option value="USD">USD</option>
                          <option value="AUD">AUD</option>
                          <option value="KRW">KRW</option>
                        </select>
                      </div>

                      {/* Optional Note */}
                      <div className="col-span-12">
                        <input
                          type="text"
                          value={txNoteInput}
                          onChange={(e) => setTxNoteInput(e.target.value)}
                          placeholder="Catatan opsional (mis. Dividen final Q4 / Rebalancing)"
                          className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-[#040914]/90 border border-white/10 focus:border-[#F5B700] text-xs font-mono text-white placeholder-white/30 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[40px] py-2 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs tracking-wide shadow-gold flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan ke Riwayat Transaksi</span>
                    </button>
                  </form>

                  {/* 3. Filter Pills & Export CSV Action */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <span className="text-xs font-mono font-bold text-white/70 uppercase tracking-wider">
                        Log Aktivitas ({filteredTransactions.length})
                      </span>
                      <button
                        type="button"
                        disabled={filteredTransactions.length === 0}
                        onClick={handleExportTransactionsCsv}
                        className="min-h-[30px] px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-40 border border-cyan-500/35 text-[11px] font-mono font-bold text-cyan-300 flex items-center gap-1.5 transition-all"
                        title="Ekspor riwayat transaksi ke file CSV"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#040914]/90 border border-white/10">
                      {txFilterTabs.map((tab) => {
                        const isActive = txFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTxFilter(tab.id)}
                            className={`px-2 py-1.5 rounded-lg font-mono text-[10px] font-bold transition-all ${
                              isActive
                                ? "bg-[#F5B700] text-navy-950 shadow-gold"
                                : "text-white/55 hover:text-white hover:bg-white/[0.06]"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* 4. Transaction List or Actionable Empty State */}
                    {filteredTransactions.length === 0 ? (
                      <div className="rounded-2xl p-6 sm:p-8 bg-gradient-to-b from-white/[0.03] to-transparent border border-dashed border-white/15 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 flex items-center justify-center mx-auto">
                          <History className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-white">
                            {txFilter === "ALL"
                              ? "Belum Ada Riwayat Transaksi"
                              : `Tidak Ada Transaksi Bertipe ${txFilter}`}
                          </p>
                          <p className="text-xs text-white/50 max-w-xs mx-auto leading-relaxed">
                            {txFilter === "ALL"
                              ? "Setiap penambahan/pengurangan posisi atau pencatatan dividen akan tersimpan rapi di sini."
                              : "Pilih filter Semua untuk melihat seluruh aktivitas atau catat transaksi baru."}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          {txFilter !== "ALL" ? (
                            <button
                              type="button"
                              onClick={() => setTxFilter("ALL")}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs shadow-gold transition-all"
                            >
                              Tampilkan Semua Log
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  txTickerInputRef.current?.focus()
                                }
                                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs flex items-center gap-1.5 shadow-gold transition-all"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Catat Transaksi</span>
                              </button>
                              <button
                                type="button"
                                onClick={handleRestoreDemoTransactions}
                                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono font-bold text-xs flex items-center gap-1.5 transition-all"
                              >
                                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                                <span>Muat Contoh Riwayat</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredTransactions.map((tx) => {
                          const badgeStyle =
                            tx.type === "BUY"
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/35"
                              : tx.type === "SELL"
                              ? "bg-rose-500/15 text-rose-400 border-rose-500/35"
                              : "bg-[#F5B700]/15 text-[#F5B700] border-[#F5B700]/35";
                          const currSymbol = getCurrencySymbolByCode(
                            tx.currency
                          );

                          return (
                            <div
                              key={tx.id}
                              className="p-3.5 rounded-2xl bg-[#0A192F]/85 border border-white/[0.08] hover:border-white/20 transition-all space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold border inline-flex items-center gap-1 ${badgeStyle}`}
                                  >
                                    {tx.type === "BUY" ? (
                                      <ArrowDownLeft className="w-3 h-3" />
                                    ) : tx.type === "SELL" ? (
                                      <ArrowUpRight className="w-3 h-3" />
                                    ) : (
                                      <Banknote className="w-3 h-3" />
                                    )}
                                    {tx.type}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onSelectStock) {
                                        onSelectStock(tx.ticker);
                                        onClose();
                                      }
                                    }}
                                    className="font-mono font-black text-sm text-white hover:text-[#F5B700] transition-colors"
                                  >
                                    {tx.ticker}
                                  </button>
                                  <span className="text-[10px] font-mono text-white/40">
                                    {formatTransactionDate(tx.timestamp)}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteTransaction(tx.id)
                                  }
                                  aria-label={`Hapus riwayat transaksi ${tx.type} ${tx.ticker}`}
                                  className="min-h-[30px] min-w-[30px] p-1.5 rounded-lg text-white/35 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors shrink-0"
                                  title="Hapus riwayat transaksi"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06] font-mono text-xs">
                                <div className="text-white/65">
                                  <span>
                                    {tx.quantity.toLocaleString("id-ID")} ×{" "}
                                    {formatCurrency(
                                      tx.price,
                                      tx.currency,
                                      currSymbol
                                    )}
                                  </span>
                                </div>
                                <div className="font-bold text-white shrink-0">
                                  {formatCurrency(tx.totalIdr, "IDR", "Rp")}
                                </div>
                              </div>

                              {tx.note && (
                                <p className="text-[11px] text-white/45 leading-snug">
                                  {tx.note}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Drawer Footer with Backup Export (JSON/CSV) & Restore Import (JSON Replace/Merge) */}
            <div className="p-3.5 sm:p-4 border-t border-white/10 bg-[#040914]/95 space-y-2.5">
              {/* Row 1: Export Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-white/55 flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-[#F5B700]" />
                  <span>Ekspor:</span>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={portfolio.length === 0}
                    onClick={() => handleExport("json")}
                    className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-[#F5B700]/20 disabled:opacity-40 border border-white/10 hover:border-[#F5B700]/40 text-[11px] font-mono font-bold text-white hover:text-[#F5B700] flex items-center gap-1.5 transition-all"
                    title="Unduh backup portofolio dalam format JSON"
                  >
                    <FileJson className="w-3.5 h-3.5 text-[#F5B700]" />
                    <span>Export JSON</span>
                  </button>

                  <button
                    type="button"
                    disabled={portfolio.length === 0}
                    onClick={() => handleExport("csv")}
                    className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-cyan-500/20 disabled:opacity-40 border border-white/10 hover:border-cyan-500/40 text-[11px] font-mono font-bold text-white hover:text-cyan-300 flex items-center gap-1.5 transition-all"
                    title="Unduh laporan portofolio dalam format CSV (Excel/Sheets)"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Import / Restore JSON with Replace or Merge Mode */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-mono text-white/55 flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Restore:</span>
                  </span>
                  <div className="flex items-center p-0.5 rounded-lg bg-white/[0.04] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setImportMode("merge")}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all ${
                        importMode === "merge"
                          ? "bg-emerald-500 text-navy-950"
                          : "text-white/55 hover:text-white"
                      }`}
                      title="Gabungkan data impor dengan posisi yang sudah ada"
                    >
                      Merge
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode("replace")}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all ${
                        importMode === "replace"
                          ? "bg-rose-500 text-white"
                          : "text-white/55 hover:text-white"
                      }`}
                      title="Timpa seluruh portofolio saat ini dengan isi file backup"
                    >
                      Replace
                    </button>
                  </div>
                </div>

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[34px] px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-1.5 transition-all"
                    title="Unggah file backup portofolio (.json)"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON</span>
                  </button>
                </div>
              </div>

              {/* Row 3: Feedback Status / Version Info */}
              <div className="text-[11px] font-mono text-white/40 flex items-center justify-between gap-2">
                {ioFeedback ? (
                  <span
                    className={`font-bold flex items-center gap-1 truncate ${
                      ioFeedback.type === "success"
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {ioFeedback.type === "error" && (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{ioFeedback.message}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="truncate flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    {isAuthenticated ? (
                      <>
                        <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate text-emerald-300">
                          Cloud Synced ({user?.email || "Supabase"})
                        </span>
                      </>
                    ) : (
                      <>
                        <CloudOff className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="truncate">
                          Guest Mode (Lokal) · Klik untuk Cloud Sync
                        </span>
                      </>
                    )}
                  </button>
                )}
                <span className="text-[#F5B700] shrink-0">
                  Portfolio Suite v2.0
                </span>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
