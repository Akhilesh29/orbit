/** Standard normal CDF (Abramowitz–Stegun 7.1.26 via erf). */
function normCdf(z: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

export type AbStats = {
  rateA: number; rateB: number; // percentages
  confidence: number; // 0–100, two-sided
  lift: number | null; // % change of B vs A
  status: string;
};

/** Two-proportion z-test. Declares a winner at ≥95% confidence with ≥100 visitors per variant. */
export function abStats(visitorsA: number, conversionsA: number, visitorsB: number, conversionsB: number): AbStats {
  const pA = visitorsA ? conversionsA / visitorsA : 0;
  const pB = visitorsB ? conversionsB / visitorsB : 0;
  const round = (x: number) => Math.round(x * 100) / 100;
  let confidence = 0;
  if (visitorsA && visitorsB) {
    const p = (conversionsA + conversionsB) / (visitorsA + visitorsB);
    const se = Math.sqrt(p * (1 - p) * (1 / visitorsA + 1 / visitorsB));
    if (se > 0) confidence = Math.round((2 * normCdf(Math.abs(pA - pB) / se) - 1) * 100);
  }
  const lift = pA > 0 ? round(((pB - pA) / pA) * 100) : null;
  let status = "Running";
  if (visitorsA < 100 || visitorsB < 100) status = "Collecting data";
  else if (confidence >= 95) status = `Winner: ${pB > pA ? "B" : "A"}`;
  return { rateA: round(pA * 100), rateB: round(pB * 100), confidence, lift, status };
}
