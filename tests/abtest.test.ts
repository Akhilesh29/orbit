import { describe, expect, it } from "vitest";
import { abStats } from "@/lib/abtest";

describe("abStats", () => {
  it("computes rates and lift", () => {
    const s = abStats(1000, 50, 1000, 75);
    expect(s.rateA).toBe(5);
    expect(s.rateB).toBe(7.5);
    expect(s.lift).toBe(50);
  });
  it("declares a clear winner", () => {
    // 4.2% vs 6.1% on 2400 each: z ≈ 2.98, two-sided confidence ≈ 99.7%
    const s = abStats(2400, 101, 2400, 146);
    expect(s.confidence).toBeGreaterThanOrEqual(99);
    expect(s.status).toBe("Winner: B");
  });
  it("matches a known z-test value", () => {
    // pA=0.10, pB=0.12, n=2000 each → z ≈ 2.01 → 95.6%
    expect(abStats(2000, 200, 2000, 240).confidence).toBe(96);
  });
  it("does not call a winner on small or equal samples", () => {
    expect(abStats(50, 5, 50, 15).status).toBe("Collecting data");
    const same = abStats(1000, 100, 1000, 100);
    expect(same.confidence).toBe(0);
    expect(same.status).toBe("Running");
  });
  it("handles zero visitors and zero conversions", () => {
    expect(abStats(0, 0, 0, 0)).toMatchObject({ rateA: 0, rateB: 0, confidence: 0, lift: null });
    expect(abStats(500, 0, 500, 0).confidence).toBe(0);
  });
});
