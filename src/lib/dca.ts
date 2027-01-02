import {
  DcaPresetId,
  DcaSimulationResult,
  DcaYearlyProjection,
} from "@/types/stock";

export interface DcaPresetOption {
  id: DcaPresetId;
  label: string;
  rate: number;
  tag: string;
  description: string;
}

export const DCA_PRESETS: DcaPresetOption[] = [
  {
    id: "conservative",
    label: "Konservatif",
    rate: 6,
    tag: "6% / thn",
    description:
      "Obligasi negara, reksa dana pendapatan tetap, atau saham defensif.",
  },
  {
    id: "moderate",
    label: "Moderat",
    rate: 10,
    tag: "10% / thn",
    description:
      "Saham blue-chip IDX, indeks IHSG, atau ETF S&P 500 jangka panjang.",
  },
  {
    id: "aggressive",
    label: "Agresif",
    rate: 15,
    tag: "15% / thn",
    description:
      "Portofolio saham growth global (NASDAQ) dan alokasi aset high-beta.",
  },
  {
    id: "custom",
    label: "Kustom",
    rate: 12,
    tag: "Bebas",
    description:
      "Atur sendiri asumsi rata-rata imbal hasil tahunan (1% – 35%).",
  },
];

/**
 * Pure function to simulate monthly Dollar-Cost Averaging (DCA) with monthly compounding.
 * Returns yearly projections and final portfolio breakdown in IDR.
 */
export function calculateDcaProjection(
  initialCapital: number,
  monthlyContribution: number,
  years: number,
  annualReturnPercent: number
): DcaSimulationResult {
  const safeInitial = Math.max(
    0,
    Number.isFinite(initialCapital) ? initialCapital : 0
  );
  const safeMonthly = Math.max(
    0,
    Number.isFinite(monthlyContribution) ? monthlyContribution : 0
  );
  const safeYears = Math.min(30, Math.max(1, Math.round(years || 1)));
  const safeRate = Math.min(
    50,
    Math.max(0, Number.isFinite(annualReturnPercent) ? annualReturnPercent : 0)
  );

  const monthlyRate = safeRate / 100 / 12;
  let balance = safeInitial;
  let contributed = safeInitial;

  const yearlyData: DcaYearlyProjection[] = [];

  for (let year = 1; year <= safeYears; year++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + safeMonthly;
      contributed += safeMonthly;
    }

    const roundedTotal = Math.round(balance);
    const roundedContrib = Math.round(contributed);
    const gain = Math.max(0, roundedTotal - roundedContrib);
    const roiPercent =
      roundedContrib > 0
        ? Number(((gain / roundedContrib) * 100).toFixed(1))
        : 0;

    yearlyData.push({
      year,
      totalContributed: roundedContrib,
      compoundingGain: gain,
      totalValue: roundedTotal,
      roiPercent,
    });
  }

  const last = yearlyData[yearlyData.length - 1] || {
    year: safeYears,
    totalContributed: Math.round(safeInitial),
    compoundingGain: 0,
    totalValue: Math.round(safeInitial),
    roiPercent: 0,
  };

  const gainSharePercent =
    last.totalValue > 0
      ? Number(((last.compoundingGain / last.totalValue) * 100).toFixed(1))
      : 0;

  return {
    totalContributed: last.totalContributed,
    compoundingGain: last.compoundingGain,
    finalValue: last.totalValue,
    roiPercent: last.roiPercent,
    gainSharePercent,
    yearlyData,
  };
}

/**
 * Formats large IDR amounts into compact Indonesian shorthand (Rb, Jt, M, T).
 */
export function formatCompactIDR(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000_000) {
    return `Rp ${(value / 1_000_000_000_000).toFixed(2)} T`;
  }
  if (abs >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(2)} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1)} Jt`;
  }
  if (abs >= 1_000) {
    return `Rp ${Math.round(value / 1_000)} Rb`;
  }
  return `Rp ${Math.round(value)}`;
}
