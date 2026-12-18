export type FuelType = 'E10' | 'E0_A98' | 'DIESEL';

export interface FuelAndGeneratorInput {
  readonly fuelType: FuelType;
  readonly storageDateIso: string;
  readonly currentDateIso: string;
  readonly fuelLiters: number;
  readonly engineHoursTotal: number;
  readonly lastOilChangeHours: number;
  readonly oilIntervalHours: number;
}

export interface FuelAndGeneratorResult {
  readonly maxStorageDays: number;
  readonly rotateByDateIso: string;
  readonly daysUntilRotation: number;
  readonly rotationDue: boolean;
  readonly hoursSinceOilChange: number;
  readonly hoursUntilOilChange: number;
  readonly oilChangeDue: boolean;
}

export interface Abstract24hPlanInput {
  readonly offSlots: readonly boolean[];
  readonly usableWh: number;
  readonly offLoadDrawW: number;
  readonly chargePerHourWh: number;
  readonly startSocPct: number;
}

export interface Abstract24hPlanResult {
  readonly totalOffHours: number;
  readonly totalOnHours: number;
  readonly minSocPct: number;
  readonly endSocPct: number;
  readonly deficitSlotsCount: number;
  readonly slotSocPct: readonly number[];
}

export interface FifoStockItemInput {
  readonly id: string;
  readonly label: string;
  readonly quantity: string;
  readonly expiryDateIso: string;
}

export type FifoStockStatus = 'EXPIRED' | 'SOON' | 'OK';

export interface FifoStockEvaluatedItem extends FifoStockItemInput {
  readonly daysRemaining: number;
  readonly status: FifoStockStatus;
}

export interface FifoStockResult {
  readonly items: readonly FifoStockEvaluatedItem[];
  readonly expiredCount: number;
  readonly soonCount: number;
}

export type FreezerLoadLevel = 'full' | 'half';
export type FridgeSafetyStatus = 'SAFE' | 'CAUTION' | 'DISCARD_RISK';

export interface FridgeOutageInput {
  readonly elapsedHours: number;
  readonly fridgeDoorOpened: boolean;
  readonly freezerLoad: FreezerLoadLevel;
  readonly above4CHours?: number;
  readonly ambientTempC?: number;
}

export interface FridgeOutageResult {
  readonly elapsedHours: number;
  readonly fridgeLimitHours: number;
  readonly fridgeRemainingHours: number;
  readonly fridgeStatus: FridgeSafetyStatus;
  readonly freezerLimitHours: number;
  readonly freezerRemainingHours: number;
  readonly freezerStatus: FridgeSafetyStatus;
  readonly ambientHotLimitApplied: boolean;
  readonly insulinExcluded: true;
}

export type BuildingEnvelopeType = 'panel_uninsulated' | 'brick_standard' | 'modern_insulated';

export interface RoomCoolingInput {
  readonly buildingType: BuildingEnvelopeType;
  readonly indoorTempC: number;
  readonly outdoorTempC: number;
  readonly peopleCount?: number;
  readonly cornerRoom?: boolean;
}

export interface CoolingTimeRange {
  readonly minHours: number;
  readonly maxHours: number;
}

export interface RoomCoolingResult {
  readonly tauMinHours: number;
  readonly tauMaxHours: number;
  readonly asymptoticTempC: number;
  readonly hoursTo5C: CoolingTimeRange | null;
  readonly hoursTo0C: CoolingTimeRange | null;
}

export type SolarSeason = 'winter' | 'shoulder' | 'summer';
export type SolarCloudCover = 'clear' | 'partly_cloudy' | 'overcast';

export interface PortableSolarInput {
  readonly ratedPanelW: number;
  readonly season: SolarSeason;
  readonly cloudCover: SolarCloudCover;
  readonly sunHoursWindow?: number;
  readonly mpptEfficiency?: number;
}

export interface PortableSolarResult {
  readonly conservativeWh: number;
  readonly realisticWh: number;
  readonly avgSolarChargeW: number;
}

export interface ColdVocInput {
  readonly vocStcV: number;
  readonly tempC: number;
  readonly tempCoeffPctPerC?: number;
  readonly mpptMaxV: number;
}

export interface ColdVocResult {
  readonly vocColdV: number;
  readonly exceedsMppt: boolean;
}

export interface OsbbBackupInput {
  readonly heatingPumpW: number;
  readonly waterPumpW: number;
  readonly waterPumpDutyPct: number;
  readonly stairwellLedW: number;
  readonly commsW: number;
  readonly outageHoursPerDay: number;
}

export interface OsbbBackupResult {
  readonly avgLoadW: number;
  readonly dailyEnergyKwh: number;
  readonly suggestedBatteryKwh: number;
}
