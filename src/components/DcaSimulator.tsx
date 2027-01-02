"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  PiggyBank,
  TrendingUp,
  Sparkles,
  Calendar,
  Percent,
  Coins,
  BarChart3,
  Info,
} from "lucide-react";
import { DcaPresetId } from "@/types/stock";
import { formatCurrency } from "@/lib/utils";
import {
  DCA_PRESETS,
  calculateDcaProjection,
  formatCompactIDR,
} from "@/lib/dca";

const INITIAL_CAPITAL_PRESETS = [
  { label: "Rp 0", value: 0 },
  { label: "Rp 5 Jt", value: 5_000_000 },
  { label: "Rp 10 Jt", value: 10_000_000 },
  { label: "Rp 50 Jt", value: 50_000_000 },
  { label: "Rp 100 Jt", value: 100_000_000 },
];

const MONTHLY_CONTRIBUTION_PRESETS = [
  { label: "Rp 500 Rb", value: 500_000 },
  { label: "Rp 1 Jt", value: 1_000_000 },
  { label: "Rp 2,5 Jt", value: 2_500_000 },
  { label: "Rp 5 Jt", value: 5_000_000 },
  { label: "Rp 10 Jt", value: 10_000_000 },
];

const YEAR_PRESETS = [3, 5, 10, 15, 20, 30];

export { calculateDcaProjection };

interface DcaSimulatorProps {
  compactHeader?: boolean;
}

export const DcaSimulator: React.FC<DcaSimulatorProps> = ({
  compactHeader = false,
}) => {
  const [initialCapital, setInitialCapital] = useState<number>(10_000_000);
  const [monthlyContribution, setMonthlyContribution] =
    useState<number>(2_000_000);
  const [years, setYears] = useState<number>(10);
  const [selectedPreset, setSelectedPreset] = useState<DcaPresetId>("moderate");
  const [customAnnualReturn, setCustomAnnualReturn] = useState<number>(12);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const activePresetMeta =
    DCA_PRESETS.find((p) => p.id === selectedPreset) || DCA_PRESETS[1];

  const effectiveAnnualReturn =
    selectedPreset === "custom" ? customAnnualReturn : activePresetMeta.rate;

  const simulation = useMemo(
    () =>
      calculateDcaProjection(
        initialCapital,
        monthlyContribution,
        years,
        effectiveAnnualReturn
      ),
    [initialCapital, monthlyContribution, years, effectiveAnnualReturn]
  );

  const activeInspectPoint = useMemo(() => {
    if (hoveredYear !== null) {
      const found = simulation.yearlyData.find((d) => d.year === hoveredYear);
      if (found) return found;
    }
    return simulation.yearlyData[simulation.yearlyData.length - 1];
  }, [hoveredYear, simulation.yearlyData]);

  const handleSelectYears = useCallback((yr: number) => {
    setYears(yr);
    setHoveredYear(null);
  }, []);

  const handleSelectPreset = useCallback((presetId: DcaPresetId) => {
    setSelectedPreset(presetId);
  }, []);

  const maxChartValue = Math.max(simulation.finalValue, 1);
  const contributedSharePercent = Math.max(
    0,
    Number((100 - simulation.gainSharePercent).toFixed(1))
  );
  const growthMultiple =
    simulation.totalContributed > 0
      ? (simulation.finalValue / simulation.totalContributed).toFixed(2)
      : "1.00";

  // Pick key milestone rows for concise summary table
  const milestoneRows = useMemo(() => {
    const data = simulation.yearlyData;
    if (data.length <= 5) return data;
    const targetYears = new Set<number>([1, data.length]);
    const step = data.length <= 12 ? 3 : 5;
    for (let y = step; y < data.length; y += step) {
      targetYears.add(y);
    }
    return data.filter((d) => targetYears.has(d.year));
  }, [simulation.yearlyData]);

  // SVG Chart dimensions (responsive via viewBox)
  const svgWidth = 640;
  const svgHeight = 230;
  const padLeft = 64;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 28;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const barCount = simulation.yearlyData.length;
  const slotWidth = plotWidth / Math.max(barCount, 1);
  const barWidth = Math.max(4, Math.min(28, slotWidth * 0.68));
  const labelInterval = barCount <= 10 ? 1 : barCount <= 20 ? 2 : 5;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <section
      id="dca-simulator"
      className="w-full py-10 sm:py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 pb-3.5 border-b border-white/[0.08] gap-2.5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-widest text-[#F5B700] uppercase">
            <PiggyBank className="w-4 h-4 text-[#F5B700]" />
            <span>
              {compactHeader
                ? "DCA COMPOUNDING ENGINE"
                : "DOLLAR-COST AVERAGING & COMPOUNDING SIMULATOR"}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white mt-1">
            Simulasi Nabung Rutin (DCA) & Proyeksi Return
          </h2>
          <p className="text-xs sm:text-sm text-white/55 mt-1 max-w-2xl">
            Hitung efek bunga majemuk (compounding bulanan) dari disiplin
            investasi rutin hingga 30 tahun ke depan.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0A192F]/90 border border-[#F5B700]/25 text-[11px] font-mono text-white/75 self-start sm:self-auto shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-[#F5B700]" />
          <span>
            Asumsi Return:{" "}
            <b className="text-[#F5B700]">{effectiveAnnualReturn}% / thn</b>
          </span>
        </div>
      </div>

      {/* Responsive Split Layout: Left Inputs (5 cols) + Right Results & Chart (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* ================= LEFT COLUMN: INTERACTIVE DCA INPUTS ================= */}
        <div className="lg:col-span-5 rounded-3xl p-4 sm:p-6 bg-[#0A192F]/85 border border-white/10 shadow-glass backdrop-blur-xl space-y-5">
          {/* 1. Initial Capital Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <label
                htmlFor="dca-initial"
                className="text-white/75 font-semibold flex items-center gap-1.5"
              >
                <Coins className="w-3.5 h-3.5 text-[#F5B700]" />
                <span>Modal Awal (IDR)</span>
              </label>
              <span className="text-[#F5B700] font-bold">
                {formatCurrency(initialCapital, "IDR", "Rp")}
              </span>
            </div>

            <input
              id="dca-initial"
              type="number"
              min={0}
              step={1_000_000}
              value={initialCapital}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setInitialCapital(Number.isFinite(v) && v >= 0 ? v : 0);
              }}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#040914]/90 border border-white/15 focus:border-[#F5B700] text-white font-mono font-bold text-sm sm:text-base focus:outline-none"
            />

            <div className="flex items-center gap-1.5 flex-wrap">
              {INITIAL_CAPITAL_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setInitialCapital(p.value)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                    initialCapital === p.value
                      ? "bg-[#F5B700]/20 border-[#F5B700] text-[#F5B700]"
                      : "bg-white/[0.03] border-white/[0.08] text-white/60 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Monthly Contribution Input */}
          <div className="space-y-2 pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <label
                htmlFor="dca-monthly"
                className="text-white/75 font-semibold flex items-center gap-1.5"
              >
                <PiggyBank className="w-3.5 h-3.5 text-cyan-400" />
                <span>Setoran Rutin Bulanan (IDR)</span>
              </label>
              <span className="text-cyan-300 font-bold">
                {formatCurrency(monthlyContribution, "IDR", "Rp")} / bln
              </span>
            </div>

            <input
              id="dca-monthly"
              type="number"
              min={0}
              step={250_000}
              value={monthlyContribution}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setMonthlyContribution(Number.isFinite(v) && v >= 0 ? v : 0);
              }}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#040914]/90 border border-white/15 focus:border-cyan-400 text-white font-mono font-bold text-sm sm:text-base focus:outline-none"
            />

            <div className="flex items-center gap-1.5 flex-wrap">
              {MONTHLY_CONTRIBUTION_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setMonthlyContribution(p.value)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                    monthlyContribution === p.value
                      ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                      : "bg-white/[0.03] border-white/[0.08] text-white/60 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Investment Duration (1–30 Years) */}
          <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between text-xs font-mono">
              <label
                htmlFor="dca-years"
                className="text-white/75 font-semibold flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                <span>Durasi Investasi</span>
              </label>
              <span className="text-emerald-400 font-extrabold">
                {years} Tahun ({years * 12} Bulan)
              </span>
            </div>

            <input
              id="dca-years"
              type="range"
              min={1}
              max={30}
              step={1}
              value={years}
              onChange={(e) => {
                setYears(Number(e.target.value));
                setHoveredYear(null);
              }}
              className="w-full accent-[#F5B700] cursor-pointer h-2 rounded-lg bg-white/10"
            />

            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Pilih preset durasi investasi">
              {YEAR_PRESETS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  aria-pressed={years === yr}
                  aria-label={`Durasi investasi ${yr} tahun`}
                  onClick={() => handleSelectYears(yr)}
                  className={`min-h-[32px] py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                    years === yr
                      ? "bg-[#F5B700] text-navy-950 border-[#F5B700] shadow-gold"
                      : "bg-white/[0.03] border-white/[0.08] text-white/60 hover:text-white"
                  }`}
                >
                  {yr} Thn
                </button>
              ))}
            </div>
          </div>

          {/* 4. Annual Return Rate Preset / Custom */}
          <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-white/75 font-semibold flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-[#F5B700]" />
                <span>Profil Estimasi Return Tahunan</span>
              </span>
              <span className="text-[#F5B700] font-extrabold">
                {effectiveAnnualReturn}% / thn
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="group" aria-label="Pilih profil estimasi return tahunan">
              {DCA_PRESETS.map((preset) => {
                const isActive = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`min-h-[44px] px-2 py-1.5 rounded-xl font-mono text-left border transition-all flex flex-col justify-center ${
                      isActive
                        ? "bg-[#F5B700]/15 border-[#F5B700] text-[#F5B700]"
                        : "bg-[#040914]/70 border-white/10 text-white/65 hover:text-white hover:border-white/25"
                    }`}
                  >
                    <span className="text-[11px] font-extrabold leading-tight">
                      {preset.label}
                    </span>
                    <span className="text-[9px] opacity-80">{preset.tag}</span>
                  </button>
                );
              })}
            </div>

            {selectedPreset === "custom" && (
              <div className="p-3 rounded-xl bg-[#040914]/80 border border-[#F5B700]/30 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <label
                    htmlFor="dca-custom-rate"
                    className="text-white/70 text-[11px]"
                  >
                    Return Tahunan Kustom (%):
                  </label>
                  <input
                    id="dca-custom-rate"
                    type="number"
                    min={1}
                    max={35}
                    step={0.5}
                    value={customAnnualReturn}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setCustomAnnualReturn(
                        Number.isFinite(val)
                          ? Math.min(35, Math.max(0, val))
                          : 0
                      );
                    }}
                    className="w-20 px-2 py-1 rounded-lg bg-[#0A192F] border border-white/15 text-right font-mono font-bold text-[#F5B700] text-xs focus:outline-none focus:border-[#F5B700]"
                  />
                </div>
                <input
                  type="range"
                  min={1}
                  max={35}
                  step={0.5}
                  value={customAnnualReturn}
                  onChange={(e) =>
                    setCustomAnnualReturn(Number(e.target.value))
                  }
                  className="w-full accent-[#F5B700] cursor-pointer h-1.5 rounded-lg bg-white/10"
                />
              </div>
            )}

            <p className="text-[11px] text-white/50 flex items-start gap-1.5 leading-relaxed">
              <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>{activePresetMeta.description}</span>
            </p>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: KPI SUMMARY & YEARLY GROWTH CHART ================= */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Three KPI Result Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
            {/* Total Contributed */}
            <div className="rounded-2xl p-4 bg-[#0A192F]/85 border border-cyan-500/25 shadow-glass">
              <span className="text-[10px] uppercase tracking-wider text-cyan-300/80 block">
                Total Modal Disetor
              </span>
              <div className="text-base sm:text-lg font-black text-white mt-1 break-words">
                {formatCurrency(simulation.totalContributed, "IDR", "Rp")}
              </div>
              <span className="text-[10px] text-white/45 block mt-1">
                {contributedSharePercent}% dari nilai akhir
              </span>
            </div>

            {/* Compounding Gain */}
            <div className="rounded-2xl p-4 bg-[#0A192F]/85 border border-emerald-500/30 shadow-glass">
              <span className="text-[10px] uppercase tracking-wider text-emerald-300/85 block">
                Estimasi Compounding
              </span>
              <div className="text-base sm:text-lg font-black text-emerald-400 mt-1 break-words">
                +{formatCurrency(simulation.compoundingGain, "IDR", "Rp")}
              </div>
              <span className="text-[10px] text-emerald-300/75 block mt-1">
                +{simulation.roiPercent.toFixed(1)}% ROI ·{" "}
                {simulation.gainSharePercent}% porsi profit
              </span>
            </div>

            {/* Final Projected Value */}
            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#0F264A] via-[#0A192F] to-[#071326] border border-[#F5B700]/45 shadow-gold">
              <span className="text-[10px] uppercase tracking-wider text-[#F5B700] flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>Nilai Akhir ({years} Thn)</span>
              </span>
              <div className="text-base sm:text-lg font-black text-white mt-1 break-words">
                {formatCurrency(simulation.finalValue, "IDR", "Rp")}
              </div>
              <span className="text-[10px] text-[#F5B700]/90 font-bold block mt-1">
                {growthMultiple}× dari total modal disetor
              </span>
            </div>
          </div>

          {/* 2. Composition Ratio Bar & Interactive Yearly Stacked Bar Chart */}
          <div className="rounded-3xl p-4 sm:p-5 bg-[#0A192F]/85 border border-white/10 shadow-glass backdrop-blur-xl space-y-4">
            {/* Header + Active Year Inspector */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#F5B700]/15 text-[#F5B700]">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Grafik Pertumbuhan Portofolio per Tahun
                  </h3>
                  <p className="text-[11px] text-white/50">
                    Sentuh atau arahkan kursor ke batang tahun untuk detail
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-[10px] font-mono">
                <span className="flex items-center gap-1.5 text-white/75">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#06B6D4]" />
                  Modal Disetor
                </span>
                <span className="flex items-center gap-1.5 text-white/75">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#F5B700]" />
                  Compounding
                </span>
              </div>
            </div>

            {/* Live Selected / Hovered Year Strip */}
            {activeInspectPoint && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-2xl bg-[#040914]/85 border border-white/[0.08] font-mono text-[11px]">
                <div>
                  <span className="text-[9px] text-white/45 block">
                    Periode
                  </span>
                  <span className="font-extrabold text-[#F5B700]">
                    Tahun ke-{activeInspectPoint.year}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-white/45 block">
                    Total Modal
                  </span>
                  <span className="font-bold text-cyan-300">
                    {formatCompactIDR(activeInspectPoint.totalContributed)}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-white/45 block">
                    Compounding
                  </span>
                  <span className="font-bold text-emerald-400">
                    +{formatCompactIDR(activeInspectPoint.compoundingGain)}
                  </span>
                </div>
                <div className="sm:text-right">
                  <span className="text-[9px] text-white/45 block">
                    Nilai Portofolio
                  </span>
                  <span className="font-black text-white">
                    {formatCompactIDR(activeInspectPoint.totalValue)}
                  </span>
                </div>
              </div>
            )}

            {/* Responsive SVG Stacked Bar Chart */}
            <div className="w-full overflow-hidden rounded-2xl bg-[#040914]/70 border border-white/[0.06] p-2 sm:p-3">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-auto select-none"
                role="img"
                aria-label="Grafik pertumbuhan investasi DCA per tahun"
                onMouseLeave={() => setHoveredYear(null)}
              >
                {/* Horizontal Grid Lines & Y-axis Labels */}
                {yTicks.map((ratio) => {
                  const yPos = padTop + plotHeight * (1 - ratio);
                  const val = maxChartValue * ratio;
                  return (
                    <g key={ratio}>
                      <line
                        x1={padLeft}
                        y1={yPos}
                        x2={svgWidth - padRight}
                        y2={yPos}
                        stroke="rgba(255,255,255,0.07)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padLeft - 8}
                        y={yPos + 3}
                        textAnchor="end"
                        fill="rgba(248,250,252,0.45)"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatCompactIDR(val)}
                      </text>
                    </g>
                  );
                })}

                {/* Stacked Bars per Year */}
                {simulation.yearlyData.map((pt, idx) => {
                  const cx = padLeft + idx * slotWidth + slotWidth / 2;
                  const x = cx - barWidth / 2;

                  const totalH = (pt.totalValue / maxChartValue) * plotHeight;
                  const contribH =
                    (pt.totalContributed / maxChartValue) * plotHeight;
                  const gainH = Math.max(0, totalH - contribH);

                  const contribY = padTop + plotHeight - contribH;
                  const gainY = contribY - gainH;

                  const isActive = activeInspectPoint?.year === pt.year;
                  const showXLabel =
                    pt.year === 1 ||
                    pt.year === barCount ||
                    pt.year % labelInterval === 0;

                  return (
                    <g
                      key={pt.year}
                      onMouseEnter={() => setHoveredYear(pt.year)}
                      onClick={() => setHoveredYear(pt.year)}
                      className="cursor-pointer"
                    >
                      {/* Invisible full-column touch target */}
                      <rect
                        x={padLeft + idx * slotWidth}
                        y={padTop}
                        width={slotWidth}
                        height={plotHeight + padBottom}
                        fill="transparent"
                      />

                      {/* Subtle highlight column when active */}
                      {isActive && (
                        <rect
                          x={padLeft + idx * slotWidth + 1}
                          y={padTop}
                          width={Math.max(2, slotWidth - 2)}
                          height={plotHeight}
                          rx={4}
                          fill="rgba(245, 183, 0, 0.08)"
                        />
                      )}

                      {/* Contributed Principal Segment (Cyan) */}
                      <rect
                        x={x}
                        y={contribY}
                        width={barWidth}
                        height={Math.max(1, contribH)}
                        rx={gainH < 1 ? 3 : 0}
                        fill={isActive ? "#22D3EE" : "#06B6D4"}
                        fillOpacity={isActive ? 1 : 0.85}
                      />

                      {/* Compounding Gain Segment (Gold) */}
                      {gainH > 0.5 && (
                        <rect
                          x={x}
                          y={gainY}
                          width={barWidth}
                          height={gainH}
                          rx={3}
                          fill={isActive ? "#FCD34D" : "#F5B700"}
                          fillOpacity={isActive ? 1 : 0.9}
                        />
                      )}

                      {/* X-axis Year Label */}
                      {showXLabel && (
                        <text
                          x={cx}
                          y={svgHeight - 8}
                          textAnchor="middle"
                          fill={
                            isActive ? "#F5B700" : "rgba(248,250,252,0.48)"
                          }
                          fontSize="9"
                          fontWeight={isActive ? "700" : "400"}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          T{pt.year}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Principal vs Compounding Proportion Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-white/60">
                <span>Modal Disetor ({contributedSharePercent}%)</span>
                <span className="text-[#F5B700] font-bold">
                  Keuntungan Compounding ({simulation.gainSharePercent}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#040914] border border-white/10 overflow-hidden flex">
                <div
                  style={{ width: `${contributedSharePercent}%` }}
                  className="h-full bg-cyan-400 transition-all duration-300"
                />
                <div
                  style={{ width: `${simulation.gainSharePercent}%` }}
                  className="h-full bg-[#F5B700] transition-all duration-300"
                />
              </div>
            </div>

            {/* Compact Milestone Projection Table */}
            <div className="overflow-x-auto pt-2 border-t border-white/[0.06]">
              <table className="w-full text-left font-mono text-[11px] min-w-[360px]">
                <thead>
                  <tr className="text-white/45 border-b border-white/[0.06]">
                    <th className="py-1.5 pr-2 font-semibold">Milestone</th>
                    <th className="py-1.5 px-2 text-right font-semibold">
                      Modal Disetor
                    </th>
                    <th className="py-1.5 px-2 text-right font-semibold">
                      Compounding
                    </th>
                    <th className="py-1.5 pl-2 text-right font-semibold">
                      Nilai Akhir
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {milestoneRows.map((row) => (
                    <tr
                      key={row.year}
                      onMouseEnter={() => setHoveredYear(row.year)}
                      className={`transition-colors ${
                        activeInspectPoint?.year === row.year
                          ? "bg-[#F5B700]/10"
                          : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <td className="py-2 pr-2 font-bold text-[#F5B700]">
                        Tahun ke-{row.year}
                      </td>
                      <td className="py-2 px-2 text-right text-white/75">
                        {formatCompactIDR(row.totalContributed)}
                      </td>
                      <td className="py-2 px-2 text-right text-emerald-400 font-semibold">
                        +{formatCompactIDR(row.compoundingGain)}
                      </td>
                      <td className="py-2 pl-2 text-right text-white font-bold">
                        {formatCompactIDR(row.totalValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
