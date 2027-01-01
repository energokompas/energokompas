import type { BatteryChemistry } from '../energy/types.js';

export type WaterPreset = 'kmu_261' | 'household_min';
export type WaterViewMode = 'drinking' | 'drinking_cooking' | 'full_emergency';
export type BottleneckContour = 'electricity' | 'connectivity' | 'water';

export interface BatteryStorageInput {
  readonly chemistry: BatteryChemistry;
  readonly startDateIso: string;
  readonly startSocPct?: number;
  readonly selfDischargePctPerMonth?: number;
  readonly ambientTempC?: number;
}

export interface BatteryStoragePlan {
  readonly chemistry: BatteryChemistry;
  readonly targetSocRangePct: readonly [number, number];
  readonly minSafeSocPct: number;
  readonly tempRangeC: readonly [number, number];
  readonly startSocPct: number;
  readonly selfDischargePctPerMonth: number;
  readonly checkIntervalMonths: number;
  readonly projectedSocPct: number;
  readonly nextCheckDateIso: string;
  readonly needsBmsCalibrationMemo: boolean;
  readonly highTempDegradationWarn: boolean;
}

export interface WaterNormSpec {
  readonly adultDrinkingL: number;
  readonly childNursingDrinkingL: number;
  readonly cookingPerPersonL: number;
  readonly hygienePerPersonL: number;
}

export interface WaterReserveInput {
  readonly preset: WaterPreset;
  readonly viewMode: WaterViewMode;
  readonly adults: number;
  readonly childrenAndNursing: number;
  readonly ambientTempC: number;
  readonly sealedBottledL: number;
  readonly tapDrinkingL: number;
  readonly tapWaterAgeHours: number;
  readonly technicalWaterL: number;
  readonly petsWeightKg?: number;
}

export interface WaterReserveResult {
  readonly totalPeople: number;
  readonly heatMultiplier: 1 | 2;
  readonly petDrinkingDailyL: number;
  readonly drinkingDailyL: number;
  readonly cookingDailyL: number;
  readonly hygieneDailyL: number;
  readonly drinkingAndCookingDailyL: number;
  readonly fullEmergencyDailyL: number;
  readonly activeDailyL: number;
  readonly tapWaterExpired24h: boolean;
  readonly tapWaterNearExpiry20h: boolean;
  readonly safeDrinkingStockL: number;
  readonly effectiveTechnicalStockL: number;
  readonly bottles6L: number;
  readonly canisters20L: number;
  readonly totalWeightKg: number;
  readonly drinkingDays: number | null;
  readonly activeReserveDays: number | null;
}

export type GeneratorLoadPct = 25 | 50 | 75;

export interface GeneratorFuelInput {
  readonly ratedKw: number;
  readonly loadPct: GeneratorLoadPct;
  readonly fuelPriceUahPerL: number;
  readonly tankLiters: number;
  readonly groupTotalLiters: number;
}

export interface GeneratorFuelResult {
  readonly loadKw: number;
  readonly litersPerHour: number;
  readonly hoursPerTank: number;
  readonly uahPerHour: number;
  readonly uahPerKwh: number | null;
  readonly exceedsGarage40L: boolean;
  readonly exceedsGroup100L: boolean;
}

export interface HybridGenStationInput {
  readonly ratedKw: number;
  readonly directLoadW: number;
  readonly chargeLoadPct: GeneratorLoadPct;
  readonly fuelPriceUahPerL: number;
  readonly stationChargeEff?: number;
  readonly stationInverterEff?: number;
}

export interface HybridGenStationResult {
  readonly directLitersPerKwh: number;
  readonly hybridLitersPerKwh: number;
  readonly directUahPerKwh: number;
  readonly hybridUahPerKwh: number;
  readonly savingPct: number;
  readonly full100CycleLitersPerKwh: number;
  readonly full100CycleUahPerKwh: number;
  readonly full100SavingPct: number;
}

export interface BottleneckInput {
  readonly electricityHours: number | null;
  readonly connectivityHours: number | null;
  readonly waterDrinkingDays: number | null;
}

export interface BottleneckResult {
  readonly bottleneck: BottleneckContour | null;
  readonly limitingHours: number | null;
  readonly normalizedHours: {
    readonly electricity: number | null;
    readonly connectivity: number | null;
    readonly water: number | null;
  };
}

export interface IcsEventInput {
  readonly stableKey: string;
  readonly startDateIso: string;
  readonly summary: string;
  readonly description: string;
  readonly alarmTrigger?: string;
}

export interface IcsCalendarInput {
  readonly dtstampUtc: string;
  readonly events: readonly IcsEventInput[];
}

export type TapWaterTimerStatus = 'idle' | 'fresh' | 'warn_20h' | 'expired_24h';

export interface TapWaterTimerInput {
  readonly filledAtMs: number | null;
  readonly nowMs: number;
}

export interface TapWaterTimerResult {
  readonly active: boolean;
  readonly elapsedHours: number;
  readonly remainingHours: number;
  readonly status: TapWaterTimerStatus;
}
