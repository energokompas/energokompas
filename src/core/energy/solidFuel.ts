import { calculateUsableEnergyWh } from './index.js';
import type { BatteryChemistry } from './types.js';

export interface SolidFuelBoilerInput {
  readonly jacketLiters: number;
  readonly waterTempC: number;
  readonly residualHeatKw: number;
  readonly pumpWatts: number;
  readonly burnoutHours: number;
  readonly chemistry: BatteryChemistry;
  readonly tempC: number;
  readonly dod?: number;
  readonly soh?: number;
  readonly acEff?: number;
}

export interface SolidFuelBoilerResult {
  readonly deltaToBoilingC: number;
  readonly minutesToBoiling: number;
  readonly rapidBoilRisk: boolean;
  readonly recommendedBurnoutUpsWh: number;
  readonly pumpDcDrawW: number;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function evaluateSolidFuelBoilerSafety(
  input: SolidFuelBoilerInput,
): SolidFuelBoilerResult {
  const liters = Math.max(5, nonNeg(input.jacketLiters));
  const waterT = Math.min(100, Math.max(5, Number.isFinite(input.waterTempC) ? input.waterTempC : 70));
  const deltaToBoilingC = Math.max(0, 100 - waterT);
  const heatKw = Math.max(1, nonNeg(input.residualHeatKw));

  // Q = m * 4.184 kJ/(kg*C) * dT; time_sec = Q / heatKw; time_min = Q / (heatKw * 60)
  const minutesToBoiling = (liters * 4.184 * deltaToBoilingC) / (heatKw * 60);

  const pumpWatts = Math.max(10, nonNeg(input.pumpWatts));
  const burnoutHours = Math.max(1, nonNeg(input.burnoutHours));
  const dod = input.dod ?? 0.9;
  const soh = input.soh ?? 0.95;
  const acEff = input.acEff ?? 0.85;

  const unitFactor = calculateUsableEnergyWh({
    capacityWh: 1,
    chemistry: input.chemistry,
    dod,
    soh,
    tempC: input.tempC,
    hasSelfHeating: false,
  }).usableWh;
  const effectiveFactor = Math.max(0.25, unitFactor * acEff);
  const recommendedBurnoutUpsWh = (pumpWatts * burnoutHours) / effectiveFactor;

  return {
    deltaToBoilingC,
    minutesToBoiling,
    rapidBoilRisk: minutesToBoiling <= 15,
    recommendedBurnoutUpsWh,
    pumpDcDrawW: pumpWatts / acEff,
  };
}
