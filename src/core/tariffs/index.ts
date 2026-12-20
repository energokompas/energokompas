import type {
  MeterCostPreset,
  MeterPaybackInput,
  MeterPaybackResult,
  NightApplianceEstimateInput,
  NightApplianceEstimateResult,
  SynergyInput,
  SynergyResult,
  TariffBillInput,
  TariffBillResult,
  TariffRateSet,
} from './types.js';

export type * from './types.js';

export const TARIFF_EFFECTIVE_FROM = '2026-10-07' as const;
export const TARIFF_VALID_UNTIL = '2027-04-30' as const;
export const VETERAN_DISCOUNT_VALID_UNTIL = '2026-12-31' as const;
export const HEATING_PREF_LIMIT_KWH = 2000 as const;

export const TARIFF_PRESETS: Record<'kmu_exact' | 'supplier_rounded', TariffRateSet> = {
  kmu_exact: {
    baseSingle: 4.32,
    baseDay2: 4.32,
    baseNight2: 2.16,
    basePeak3: 6.48,
    baseHalfPeak3: 4.32,
    baseNight3: 1.728,
    prefSingle: 2.64,
    prefDay2: 2.64,
    prefNight2: 1.32,
    prefPeak3: 3.96,
    prefHalfPeak3: 2.64,
    prefNight3: 1.056,
  },
  supplier_rounded: {
    baseSingle: 4.32,
    baseDay2: 4.32,
    baseNight2: 2.16,
    basePeak3: 6.48,
    baseHalfPeak3: 4.32,
    baseNight3: 1.73,
    prefSingle: 2.64,
    prefDay2: 2.64,
    prefNight2: 1.32,
    prefPeak3: 3.96,
    prefHalfPeak3: 2.64,
    prefNight3: 1.05,
  },
};

export const METER_COST_PRESETS: readonly MeterCostPreset[] = [
  { id: 'osr_invest_program', costUah: 0, supportsVeteranDiscount: false, maxVeteranDiscountUah: 0 },
  { id: 'parameterization', costUah: 600, supportsVeteranDiscount: false, maxVeteranDiscountUah: 0 },
  { id: 'dtek_1ph', costUah: 3999, supportsVeteranDiscount: true, maxVeteranDiscountUah: 1200 },
  { id: 'dtek_3ph', costUah: 6999, supportsVeteranDiscount: true, maxVeteranDiscountUah: 1200 },
  { id: 'yasno_1ph', costUah: 5299, supportsVeteranDiscount: false, maxVeteranDiscountUah: 0 },
  { id: 'yasno_3ph_expert', costUah: 8499, supportsVeteranDiscount: false, maxVeteranDiscountUah: 0 },
  { id: 'yasno_1ph_gsm', costUah: 8999, supportsVeteranDiscount: false, maxVeteranDiscountUah: 0 },
  { id: 'yasno_3ph', costUah: 14099, supportsVeteranDiscount: false, maxVeteranDiscountUah: 0 },
];

export function isTariffExpired(currentIsoDate: string): boolean {
  return currentIsoDate > TARIFF_VALID_UNTIL;
}

export function isVeteranDiscountExpired(currentIsoDate: string): boolean {
  return currentIsoDate > VETERAN_DISCOUNT_VALID_UNTIL;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function calculateTariffBills(input: TariffBillInput): TariffBillResult {
  const peakKwh = nonNeg(input.peakKwh);
  const halfPeakKwh = nonNeg(input.halfPeakKwh);
  const nightKwh = nonNeg(input.nightKwh);
  const dayKwh = peakKwh + halfPeakKwh;
  const totalKwh = dayKwh + nightKwh;

  const presetRates: TariffRateSet =
    input.roundingMode === 'custom' && input.customRates
      ? input.customRates
      : input.roundingMode === 'supplier_rounded'
        ? TARIFF_PRESETS.supplier_rounded
        : TARIFF_PRESETS.kmu_exact;

  const hasScenarioRate =
    typeof input.scenarioBaseRateUah === 'number' &&
    Number.isFinite(input.scenarioBaseRateUah) &&
    input.scenarioBaseRateUah >= 0 &&
    input.roundingMode !== 'custom';
  const baseR = hasScenarioRate ? input.scenarioBaseRateUah! : presetRates.baseSingle;
  const appliedRates: TariffRateSet = hasScenarioRate
    ? {
        ...presetRates,
        baseSingle: baseR,
        baseDay2: baseR,
        baseNight2: baseR * 0.5,
        basePeak3: baseR * 1.5,
        baseHalfPeak3: baseR,
        baseNight3: input.roundingMode === 'supplier_rounded'
          ? Math.round(baseR * 0.4 * 100) / 100
          : baseR * 0.4,
      }
    : presetRates;

  const thresholdMode = input.heatingThresholdMode ?? 'marginal';
  const prefRatio =
    input.hasElectricHeating && input.isHeatingSeason && totalKwh > 0
      ? thresholdMode === 'cliff' && totalKwh > HEATING_PREF_LIMIT_KWH
        ? 0
        : Math.min(1, HEATING_PREF_LIMIT_KWH / totalKwh)
      : 0;
  const baseRatio = 1 - prefRatio;

  const blended = (prefRate: number, baseRate: number): number =>
    prefRatio * prefRate + baseRatio * baseRate;

  const singleZoneUah = totalKwh * blended(appliedRates.prefSingle, appliedRates.baseSingle);
  const twoZoneUah =
    dayKwh * blended(appliedRates.prefDay2, appliedRates.baseDay2) +
    nightKwh * blended(appliedRates.prefNight2, appliedRates.baseNight2);
  const threeZoneUah =
    peakKwh * blended(appliedRates.prefPeak3, appliedRates.basePeak3) +
    halfPeakKwh * blended(appliedRates.prefHalfPeak3, appliedRates.baseHalfPeak3) +
    nightKwh * blended(appliedRates.prefNight3, appliedRates.baseNight3);

  const twoZoneSavingVsSingleUah = singleZoneUah - twoZoneUah;
  const threeZoneDiffVsTwoUah = twoZoneUah - threeZoneUah;
  const breakEvenNightKwh = 5 * peakKwh;

  return {
    totalKwh,
    prefRatio,
    baseRatio,
    singleZoneUah,
    twoZoneUah,
    threeZoneUah,
    twoZoneSavingVsSingleUah,
    threeZoneDiffVsTwoUah,
    isThreeZoneCheaperAnalytical: nightKwh > breakEvenNightKwh,
    isThreeZoneCheaperActual: threeZoneUah < twoZoneUah,
    breakEvenNightKwh,
    appliedRates,
  };
}

export function calculateMeterPayback(input: MeterPaybackInput): MeterPaybackResult {
  const monthlySavingUah = Number.isFinite(input.monthlySavingUah) ? input.monthlySavingUah : 0;
  const meterCostUah = nonNeg(input.meterCostUah);
  const discount = nonNeg(input.veteranDiscountUah ?? 0);
  const effectiveCostUah = Math.max(0, meterCostUah - discount);

  if (monthlySavingUah <= 0) {
    return {
      effectiveCostUah,
      monthlySavingUah,
      paybackMonths: null,
    };
  }
  if (effectiveCostUah <= 0) {
    return {
      effectiveCostUah: 0,
      monthlySavingUah,
      paybackMonths: 0,
    };
  }

  return {
    effectiveCostUah,
    monthlySavingUah,
    paybackMonths: effectiveCostUah / monthlySavingUah,
  };
}

export function estimateMonthlyNightSharePct(
  input: NightApplianceEstimateInput,
): NightApplianceEstimateResult {
  const totalBase = Math.max(50, Math.min(50_000, nonNeg(input.baseMonthlyKwh)));
  const boilerNightKwh = input.hasBoiler ? Math.min(120, totalBase * 0.35) : 0;
  const laundryNightKwh = Math.min(28, nonNeg(input.laundryPerWeek)) * 4.3 * 1.2;
  const dishNightKwh = Math.min(28, nonNeg(input.dishwasherPerWeek)) * 4.3 * 1.1;
  const stationNightKwh = Math.min(60, nonNeg(input.nightStationChargesPerMonth)) * 1.0;

  const rawNight =
    totalBase * 0.15 + boilerNightKwh + laundryNightKwh + dishNightKwh + stationNightKwh;
  const nightKwh = Math.min(totalBase * 0.9, Math.max(totalBase * 0.05, rawNight));
  const dayKwh = Math.max(0, totalBase - nightKwh);
  const nightSharePct = Math.round((nightKwh / totalBase) * 100);

  return {
    nightKwh,
    dayKwh,
    totalKwh: totalBase,
    nightSharePct,
  };
}

export function calculateStationTariffSynergy(input: SynergyInput): SynergyResult {
  const price = nonNeg(input.stationPriceUah);
  const capacityKwh = nonNeg(input.capacityWh) / 1000;
  const cycles = nonNeg(input.ratedCycles);
  const dod = Math.min(1, Math.max(0.05, Number.isFinite(input.dod) ? input.dod : 0.9));
  const avgSoh = Math.min(1, Math.max(0.1, Number.isFinite(input.avgSoh) ? input.avgSoh : 0.9));
  const chargeEff = Math.min(
    0.99,
    Math.max(0.1, Number.isFinite(input.chargeEff) ? input.chargeEff : 0.88),
  );
  const inverterEff = Math.min(
    0.99,
    Math.max(0.1, Number.isFinite(input.inverterEff) ? input.inverterEff : 0.86),
  );
  const dayRate = nonNeg(input.dayRateUah ?? TARIFF_PRESETS.kmu_exact.baseDay2);
  const nightRate = nonNeg(input.nightRateUah ?? TARIFF_PRESETS.kmu_exact.baseNight2);

  const roundTripEff = chargeEff * inverterEff;
  const lifetimeAcKwh = capacityKwh * cycles * dod * avgSoh * inverterEff;
  const degradationUahPerKwh = lifetimeAcKwh > 0 ? price / lifetimeAcKwh : 0;
  const arbitrageGrossGainUahPerKwh = dayRate - nightRate / roundTripEff;
  const arbitrageNetUahPerKwh = arbitrageGrossGainUahPerKwh - degradationUahPerKwh;
  const nightRechargeSavingUahPerKwh = (dayRate - nightRate) / chargeEff;

  return {
    roundTripEff,
    lifetimeAcKwh,
    degradationUahPerKwh,
    arbitrageGrossGainUahPerKwh,
    arbitrageNetUahPerKwh,
    nightRechargeSavingUahPerKwh,
  };
}
