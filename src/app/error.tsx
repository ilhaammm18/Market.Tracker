"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home, ShieldAlert } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // Log runtime error to console for diagnostics without crashing the UI
    console.error("[Market.Tracker Runtime Error]:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-[#040914] text-slate-100 flex items-center justify-center px-4 py-12 relative overflow-hidden selection:bg-[#F5B700] selection:text-navy-950">
      {/* Subtle Ambient Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[240px] bg-gradient-to-tr from-rose-500/10 via-[#F5B700]/10 to-transparent blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-lg rounded-3xl p-6 sm:p-8 bg-[#0A192F]/90 border border-white/10 shadow-2xl backdrop-blur-2xl text-center space-y-5">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-400 mx-auto shadow-lg">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[10px] font-mono font-bold text-[#F5B700] uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Production Resilience Guard</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Terjadi Gangguan Sementara
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
            Sistem mendeteksi kendala tak terduga saat memuat data atau merender
            tampilan. Data portofolio, riwayat transaksi, dan watchlist lokal
            Anda tetap aman di browser.
          </p>
        </div>

        {/* Safe Diagnostic Snippet */}
        <div className="rounded-2xl p-3.5 bg-[#040914]/90 border border-white/[0.08] text-left font-mono text-[11px] space-y-1">
          <span className="text-[10px] uppercase tracking-wider text-white/40 block">
            Ringkasan Diagnostik
          </span>
          <p className="text-rose-300/90 break-words">
            {error?.message || "Unexpected client runtime exception."}
          </p>
          {error?.digest && (
            <p className="text-[10px] text-white/35">
              Digest ID: {error.digest}
            </p>
          )}
        </div>

        {/* Recovery Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#F5B700] hover:bg-[#E5A700] text-navy-950 font-mono font-extrabold text-xs sm:text-sm tracking-wide shadow-gold flex items-center justify-center gap-2 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white font-mono font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
          >
            <Home className="w-4 h-4 text-[#06B6D4]" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
