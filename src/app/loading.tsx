import React from "react";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[#040914] text-slate-100 flex flex-col">
      {/* 1. Header Navigation Skeleton */}
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#040914]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#F5B700]/20 border border-[#F5B700]/30 animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-28 rounded bg-white/10 animate-pulse" />
              <div className="h-2.5 w-20 rounded bg-white/[0.06] animate-pulse" />
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <div className="h-9 w-24 rounded-xl bg-white/[0.06] animate-pulse" />
            <div className="h-9 w-32 rounded-xl bg-white/[0.06] animate-pulse" />
          </div>

          <div className="flex items-center gap-2">
            <div className="h-9 w-24 sm:w-44 rounded-xl bg-white/[0.06] border border-white/10 animate-pulse" />
            <div className="h-9 w-9 rounded-xl bg-white/[0.06] animate-pulse" />
            <div className="h-9 w-9 rounded-xl bg-white/[0.06] animate-pulse" />
          </div>
        </div>
      </header>

      {/* 2. Ticker Tape Skeleton */}
      <div className="w-full border-b border-white/[0.06] bg-[#061024]/90 py-2.5 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-4">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-5 w-28 sm:w-36 rounded-lg bg-white/[0.06] animate-pulse shrink-0"
            />
          ))}
        </div>
      </div>

      {/* 3. Main Content Skeleton */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Portfolio Summary Card Skeleton */}
        <div className="rounded-3xl p-5 bg-[#0A192F]/80 border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3 w-40 rounded bg-[#F5B700]/20 animate-pulse" />
            <div className="h-7 w-52 rounded-lg bg-white/10 animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-32 rounded-xl bg-white/[0.06] animate-pulse" />
            <div className="h-10 w-36 rounded-xl bg-[#F5B700]/20 animate-pulse" />
          </div>
        </div>

        {/* Hero / Terminal Primary Split Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-3xl p-6 bg-[#0A192F]/70 border border-white/[0.08] space-y-4">
            <div className="h-5 w-36 rounded-full bg-cyan-500/15 animate-pulse" />
            <div className="h-9 w-3/4 rounded-xl bg-white/10 animate-pulse" />
            <div className="h-4 w-full rounded bg-white/[0.06] animate-pulse" />
            <div className="h-4 w-5/6 rounded bg-white/[0.06] animate-pulse" />
            <div className="grid grid-cols-2 gap-3 pt-3">
              <div className="h-16 rounded-2xl bg-white/[0.04] animate-pulse" />
              <div className="h-16 rounded-2xl bg-white/[0.04] animate-pulse" />
            </div>
          </div>

          <div className="lg:col-span-7 rounded-3xl p-6 bg-[#0A192F]/70 border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between">
              <div className="h-6 w-40 rounded-lg bg-white/10 animate-pulse" />
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-7 w-10 rounded-lg bg-white/[0.06] animate-pulse"
                  />
                ))}
              </div>
            </div>
            <div className="h-52 sm:h-60 w-full rounded-2xl bg-[#040914]/70 border border-white/[0.06] animate-pulse" />
          </div>
        </div>

        {/* 4-Card Market Snapshot Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((card) => (
            <div
              key={card}
              className="rounded-2xl p-5 bg-[#0A192F]/70 border border-white/[0.08] space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-20 rounded bg-white/10 animate-pulse" />
                <div className="h-5 w-14 rounded-lg bg-emerald-500/15 animate-pulse" />
              </div>
              <div className="h-3 w-32 rounded bg-white/[0.05] animate-pulse" />
              <div className="h-7 w-28 rounded bg-white/10 animate-pulse" />
              <div className="h-10 w-full rounded-xl bg-white/[0.04] animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
