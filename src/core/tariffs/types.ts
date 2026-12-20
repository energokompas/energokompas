export type TariffRoundingMode = 'kmu_exact' | 'supplier_rounded' | 'custom';
export type HeatingThresholdMode = 'marginal' | 'cliff';

export interface TariffRateSet {
  readonly baseSingle: number;
  readonly baseDay2: number;
  readonly baseNight2: number;
  readonly basePeak3: number;
  readonly baseHalfPeak3: number;
  readonly baseNight3: number;
  readonly prefSingle: number;
  readonly prefDay2: number;
  readonly prefNight2: number;
  readonly prefPeak3: number;
  readonly prefHalfPeak3: number;
  readonly prefNight3: number;
}

export interface TariffBillInput {
  readonly peakKwh: number;
  readonly halfPeakKwh: number;
  readonly nightKwh: number;
  readonly hasElectricHeating: boolean;
  readonly isHeatingSeason: boolean;
  readonly roundingMode: TariffRoundingMode;
  readonly heatingThresholdMode?: HeatingThresholdMode;
  readonly customRates?: TariffRateSet;
  readonly scenarioBaseRateUah?: number;
}

export interface TariffBillResult {
  readonly totalKwh: number;
  readonly prefRatio: number;
  readonly baseRatio: number;
  readonly singleZoneUah: number;
  readonly twoZoneUah: number;
  readonly threeZoneUah: number;
  readonly twoZoneSavingVsSingleUah: number;
  readonly threeZoneDiffVsTwoUah: number;
  readonly isThreeZoneCheaperAnalytical: boolean;
  readonly isThreeZoneCheaperActual: boolean;
  readonly breakEvenNightKwh: number;
  readonly appliedRates: TariffRateSet;
}

export interface MeterPaybackInput {
  readonly monthlySavingUah: number;
  readonly meterCostUah: number;
  readonly veteranDiscountUah?: number;
}

export interface MeterPaybackResult {
  readonly effectiveCostUah: number;
  readonly monthlySavingUah: number;
  readonly paybackMonths: number | null;
}

export interface SynergyInput {
  readonly stationPriceUah: number;
  readonly capacityWh: number;
  readonly ratedCycles: number;
  readonly dod: number;
  readonly avgSoh: number;
  readonly chargeEff: number;
  readonly inverterEff: number;
  readonly dayRateUah?: number;
  readonly nightRateUah?: number;
}

export interface SynergyResult {
  readonly roundTripEff: number;
  readonly lifetimeAcKwh: number;
  readonly degradationUahPerKwh: number;
  readonly arbitrageGrossGainUahPerKwh: number;
  readonly arbitrageNetUahPerKwh: number;
  readonly nightRechargeSavingUahPerKwh: number;
}

export interface MeterCostPreset {
  readonly id: string;
  readonly costUah: number;
  readonly supportsVeteranDiscount: boolean;
  readonly maxVeteranDiscountUah: number;
}

export interface NightApplianceEstimateInput {
  readonly baseMonthlyKwh: number;
  readonly hasBoiler: boolean;
  readonly laundryPerWeek: number;
  readonly dishwasherPerWeek: number;
  readonly nightStationChargesPerMonth: number;
}

export interface NightApplianceEstimateResult {
  readonly nightKwh: number;
  readonly dayKwh: number;
  readonly totalKwh: number;
  readonly nightSharePct: number;
}
