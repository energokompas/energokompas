import type { OsbbShareMode } from './osbbShare.js';

export type OsbbFuelInputMode = 'total_liters' | 'liters_per_hour';
export type OsbbMaintMode = 'actual' | 'accrual';

export interface OsbbGenCostInput {
  readonly engineHours: number;
  readonly fuelInputMode: OsbbFuelInputMode;
  readonly totalLiters: number;
  readonly litersPerHour: number;
  readonly fuelPriceUahPerL: number;
  readonly maintMode: OsbbMaintMode;
  readonly actualMaintUah: number;
  readonly serviceCostUah: number;
  readonly serviceIntervalH: number;
  readonly deliveryUah: number;
  readonly includeCapex: boolean;
  readonly genPriceUah: number;
  readonly genLifespanH: number;
  readonly mode: OsbbShareMode;
  readonly effectiveAreaM2: number;
  readonly unitsCount: number;
}

export interface OsbbGenCostSuccess {
  readonly valid: true;
  readonly engineHours: number;
  readonly litersTotal: number;
  readonly litersPerHour: number;
  readonly fuelKop: number;
  readonly maintKop: number;
  readonly deliveryKop: number;
  readonly opexTotalKop: number;
  readonly capexKop: number;
  readonly grandTotalKop: number;
  readonly opexCostPerHourKop: number;
  readonly fuelSharePct: number;
  readonly maintAndDeliverySharePct: number;
  readonly ratePerM2Kop: number;
  readonly perUnitKop: number;
  readonly share36Kop: number;
  readonly share54Kop: number;
  readonly share72Kop: number;
}

export type OsbbGenCostResult =
  | OsbbGenCostSuccess
  | { readonly valid: false; readonly error: 'INVALID_HOURS' };

function clampFinite(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function ceilIntDiv(num: number, den: number): number {
  if (num <= 0) return 0;
  return Math.floor((num + den - 1) / den);
}

/**
 * Pure operating-cost calculator for OSBB shared generators (OPEX vs CAPEX isolation, NKU Art. 133.4 safe).
 * Never frames output as electricity resale or kWh tariff.
 */
export function calcOsbbGenCost(input: OsbbGenCostInput): OsbbGenCostResult {
  if (!Number.isFinite(input.engineHours) || input.engineHours <= 0) {
    return { valid: false, error: 'INVALID_HOURS' };
  }
  const engineHours = Math.min(100_000, input.engineHours);
  const priceKopPerL = Math.round(clampFinite(input.fuelPriceUahPerL, 0, 500) * 100);

  let litersTotal: number;
  let litersPerHour: number;
  if (input.fuelInputMode === 'liters_per_hour') {
    litersPerHour = clampFinite(input.litersPerHour, 0, 500);
    litersTotal = litersPerHour * engineHours;
  } else {
    litersTotal = clampFinite(input.totalLiters, 0, 100_000);
    litersPerHour = litersTotal / engineHours;
  }

  const fuelKop = Math.round(litersTotal * priceKopPerL);

  let maintKop: number;
  if (input.maintMode === 'accrual') {
    const serviceCostKop = Math.round(clampFinite(input.serviceCostUah, 0, 1_000_000) * 100);
    const intervalH = Math.max(1, clampFinite(input.serviceIntervalH, 1, 10_000));
    maintKop = Math.round((serviceCostKop / intervalH) * engineHours);
  } else {
    maintKop = Math.round(clampFinite(input.actualMaintUah, 0, 1_000_000) * 100);
  }

  const deliveryKop = Math.round(clampFinite(input.deliveryUah, 0, 1_000_000) * 100);
  const opexTotalKop = fuelKop + maintKop + deliveryKop;

  let capexKop = 0;
  if (input.includeCapex) {
    const genPriceKop = Math.round(clampFinite(input.genPriceUah, 0, 50_000_000) * 100);
    const lifespanH = Math.max(100, clampFinite(input.genLifespanH, 100, 100_000));
    capexKop = Math.round((genPriceKop / lifespanH) * engineHours);
  }

  const grandTotalKop = opexTotalKop + capexKop;
  const opexCostPerHourKop = Math.round(opexTotalKop / engineHours);
  const fuelSharePct = opexTotalKop > 0 ? Math.round((fuelKop / opexTotalKop) * 100) : 0;
  const maintAndDeliverySharePct = opexTotalKop > 0 ? 100 - fuelSharePct : 0;

  const effCent = Math.round(clampFinite(input.effectiveAreaM2, 0, 1_000_000) * 100);
  const units = Math.max(1, Math.floor(clampFinite(input.unitsCount, 1, 10_000)));
  const ratePerM2Kop = effCent > 0 ? ceilIntDiv(opexTotalKop * 100, effCent) : 0;
  const perUnitKop = ceilIntDiv(opexTotalKop, units);

  const flatCharge = (m2: number) =>
    input.mode === 'equal' ? perUnitKop : Math.round((ratePerM2Kop * m2 * 100) / 100);

  return {
    valid: true,
    engineHours,
    litersTotal,
    litersPerHour,
    fuelKop,
    maintKop,
    deliveryKop,
    opexTotalKop,
    capexKop,
    grandTotalKop,
    opexCostPerHourKop,
    fuelSharePct,
    maintAndDeliverySharePct,
    ratePerM2Kop,
    perUnitKop,
    share36Kop: flatCharge(36),
    share54Kop: flatCharge(54),
    share72Kop: flatCharge(72),
  };
}
