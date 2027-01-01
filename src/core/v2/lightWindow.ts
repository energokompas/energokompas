/**
 * Light-Window Task & Socket/Line Reference Feasibility Planner.
 * Pure client-side thermodynamics Q = m * c * dT (no panel wiring / wire gauge advice).
 */

export interface LightWindowInput {
  readonly onHours: number;
  readonly lineLimitKw: number;
  readonly washerHours: number;
  readonly washerKw: number;
  readonly boilerLiters: number;
  readonly boilerKw: number;
  readonly boilerDeltaTempC: number;
  readonly boilerHeaterEff?: number;
  readonly stationChargeHours: number;
  readonly stationChargeKw: number;
}

export interface LightWindowResult {
  readonly boilerHeatHours: number;
  readonly totalSequentialHours: number;
  readonly fitsSequentialInWindow: boolean;
  readonly windowMarginHours: number;
  readonly concurrentPeakKw: number;
  readonly lineLimitAmps230V: number;
  readonly concurrentPeakAmps230V: number;
  readonly exceedsLineLimit: boolean;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function evaluateLightWindowSchedule(input: LightWindowInput): LightWindowResult {
  const onHours = Math.max(0.5, nonNeg(input.onHours));
  const lineLimitKw = Math.max(0.5, nonNeg(input.lineLimitKw));
  const washerHours = nonNeg(input.washerHours);
  const washerKw = washerHours > 0 ? nonNeg(input.washerKw) : 0;

  const boilerLiters = nonNeg(input.boilerLiters);
  const boilerKw = nonNeg(input.boilerKw);
  const deltaT = Math.min(75, Math.max(0, nonNeg(input.boilerDeltaTempC)));
  const eff = Math.min(1, Math.max(0.5, input.boilerHeaterEff ?? 0.92));

  // Q (kWh) = liters * 1.163 Wh/(L*C) * deltaT / 1000
  const boilerHeatKwh = (boilerLiters * 1.163 * deltaT) / 1000;
  const boilerHeatHours =
    boilerLiters > 0 && boilerKw > 0 ? boilerHeatKwh / (boilerKw * eff) : 0;

  const stationChargeHours = nonNeg(input.stationChargeHours);
  const stationChargeKw = stationChargeHours > 0 ? nonNeg(input.stationChargeKw) : 0;

  const totalSequentialHours = washerHours + boilerHeatHours + stationChargeHours;
  const fitsSequentialInWindow = totalSequentialHours <= onHours + 1e-9;
  const windowMarginHours = onHours - totalSequentialHours;

  const concurrentPeakKw =
    washerKw + (boilerHeatHours > 0 ? boilerKw : 0) + stationChargeKw;

  return {
    boilerHeatHours,
    totalSequentialHours,
    fitsSequentialInWindow,
    windowMarginHours,
    concurrentPeakKw,
    lineLimitAmps230V: (lineLimitKw * 1000) / 230,
    concurrentPeakAmps230V: (concurrentPeakKw * 1000) / 230,
    exceedsLineLimit: concurrentPeakKw > lineLimitKw + 1e-9,
  };
}
