import { describe, it, expect } from "vitest";
import {
  DCA_PRESETS,
  calculateDcaProjection,
  formatCompactIDR,
} from "@/lib/dca";

describe("dca.ts — Dollar-Cost Averaging & Compounding Engine", () => {
  it("computes exact linear principal with zero compounding when annual return is 0%", () => {
    const result = calculateDcaProjection(10_000_000, 1_000_000, 5, 0);

    // 10,000,000 + (1,000,000 * 12 * 5) = 70,000,000
    expect(result.totalContributed).toBe(70_000_000);
    expect(result.compoundingGain).toBe(0);
    expect(result.finalValue).toBe(70_000_000);
    expect(result.roiPercent).toBe(0);
    expect(result.gainSharePercent).toBe(0);
    expect(result.yearlyData).toHaveLength(5);
  });

  it("grows faster with higher return presets (Aggressive > Moderate > Conservative)", () => {
    const conservative = calculateDcaProjection(10_000_000, 2_000_000, 10, 6);
    const moderate = calculateDcaProjection(10_000_000, 2_000_000, 10, 10);
    const aggressive = calculateDcaProjection(10_000_000, 2_000_000, 10, 15);

    expect(DCA_PRESETS).toHaveLength(4);
    expect(conservative.totalContributed).toBe(250_000_000);
    expect(moderate.totalContributed).toBe(250_000_000);
    expect(aggressive.totalContributed).toBe(250_000_000);

    expect(conservative.compoundingGain).toBeGreaterThan(0);
    expect(moderate.finalValue).toBeGreaterThan(conservative.finalValue);
    expect(aggressive.finalValue).toBeGreaterThan(moderate.finalValue);
    expect(aggressive.roiPercent).toBeGreaterThan(moderate.roiPercent);

    // Verify monotonically increasing yearly balances
    for (let i = 1; i < moderate.yearlyData.length; i++) {
      expect(moderate.yearlyData[i].totalValue).toBeGreaterThan(
        moderate.yearlyData[i - 1].totalValue
      );
    }
  });

  it("clamps duration (1–30 years) and sanitizes negative/invalid inputs safely", () => {
    const minClamped = calculateDcaProjection(-5000, -1000, 0, -5);
    expect(minClamped.yearlyData).toHaveLength(1);
    expect(minClamped.totalContributed).toBe(0);
    expect(minClamped.finalValue).toBe(0);

    const maxClamped = calculateDcaProjection(0, 1_000_000, 45, 10);
    expect(maxClamped.yearlyData).toHaveLength(30);
  });

  it("formats compact Indonesian IDR currency suffixes accurately", () => {
    expect(formatCompactIDR(500)).toBe("Rp 500");
    expect(formatCompactIDR(250_000)).toBe("Rp 250 Rb");
    expect(formatCompactIDR(15_500_000)).toBe("Rp 15.5 Jt");
    expect(formatCompactIDR(1_250_000_000)).toBe("Rp 1.25 M");
    expect(formatCompactIDR(2_500_000_000_000)).toBe("Rp 2.50 T");
  });
});
