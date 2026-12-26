/**
 * Pure Boyle-Mariotte isothermal usable water estimator for diaphragm/bladder
 * borehole hydroaccumulators (P_atm = 1.013 bar).
 */

export interface HydroaccumulatorInput {
  readonly tankLiters: number;
  readonly prechargeBar: number;
  readonly cutInBar: number;
  readonly cutOutBar: number;
}

export type PrechargeStatus = 'OK' | 'LOW_PRESSURE_RISK' | 'OVER_PRECHARGE';

export interface HydroaccumulatorResult {
  readonly tankLiters: number;
  readonly usableL: number;
  readonly usablePct: number;
  readonly minUsableAtCutInL: number;
  readonly minUsableAtCutInPct: number;
  readonly maxTotalDrainL: number;
  readonly recommendedPrechargeBar: number;
  readonly prechargeStatus: PrechargeStatus;
}

const P_ATM_BAR = 1.013;

function clamp(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function calculateHydroaccumulatorUsableL(
  input: HydroaccumulatorInput,
): HydroaccumulatorResult {
  const tankLiters = clamp(input.tankLiters, 0, 5000, 100);
  const cutInBar = clamp(input.cutInBar, 0.5, 8.0, 1.5);
  const cutOutBar = clamp(input.cutOutBar, cutInBar + 0.2, 10.0, Math.max(cutInBar + 0.2, 3.0));
  const prechargeBar = clamp(input.prechargeBar, 0, cutOutBar + 1, Math.max(0.5, cutInBar * 0.9));

  const p0 = prechargeBar + P_ATM_BAR;
  const pMin = cutInBar + P_ATM_BAR;
  const pMax = cutOutBar + P_ATM_BAR;

  const pEffMin = Math.max(p0, pMin);
  const pEffMax = Math.max(p0, pMax);
  const usableFraction = Math.max(0, p0 * (1 / pEffMin - 1 / pEffMax));
  const usableL = tankLiters * usableFraction;
  const usablePct = tankLiters > 0 ? (usableL / tankLiters) * 100 : 0;

  const minDrainFraction = Math.max(0, 1 - p0 / pEffMin);
  const minUsableAtCutInL = tankLiters * minDrainFraction;
  const minUsableAtCutInPct = tankLiters > 0 ? (minUsableAtCutInL / tankLiters) * 100 : 0;
  const maxTotalDrainL = tankLiters * Math.max(0, 1 - p0 / pEffMax);

  let prechargeStatus: PrechargeStatus = 'OK';
  if (prechargeBar >= cutInBar) {
    prechargeStatus = 'OVER_PRECHARGE';
  } else if (prechargeBar < cutInBar * 0.7) {
    prechargeStatus = 'LOW_PRESSURE_RISK';
  }

  return {
    tankLiters,
    usableL,
    usablePct,
    minUsableAtCutInL,
    minUsableAtCutInPct,
    maxTotalDrainL,
    recommendedPrechargeBar: Math.round(cutInBar * 0.9 * 100) / 100,
    prechargeStatus,
  };
}
