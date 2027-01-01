import type {
  Abstract24hPlanInput,
  Abstract24hPlanResult,
  BuildingEnvelopeType,
  ColdVocInput,
  ColdVocResult,
  CoolingTimeRange,
  FifoStockEvaluatedItem,
  FifoStockItemInput,
  FifoStockResult,
  FridgeOutageInput,
  FridgeOutageResult,
  FridgeSafetyStatus,
  FuelAndGeneratorInput,
  FuelAndGeneratorResult,
  FuelType,
  PortableSolarInput,
  PortableSolarResult,
  RoomCoolingInput,
  RoomCoolingResult,
  SolarCloudCover,
  SolarSeason,
} from './types.js';

export type * from './types.js';
export * from './dewPoint.js';
export * from './lightWindow.js';
export * from './osbbShare.js';
export * from './osbbGeneratorCost.js';
export * from './osbbGeneratorSite.js';
export * from './osbbFormatters.js';

const FUEL_STORAGE_DAYS: Record<FuelType, number> = {
  E10: 90,
  E0_A98: 180,
  DIESEL: 180,
};

function parseIsoEpochDays(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return Math.floor(Date.UTC(2026, 10, 25) / 86_400_000);
  const y = Number(m[1]);
  const mo = Math.min(12, Math.max(1, Number(m[2])));
  const d = Math.min(31, Math.max(1, Number(m[3])));
  return Math.floor(Date.UTC(y, mo - 1, d) / 86_400_000);
}

function formatEpochDaysIso(epochDays: number): string {
  const dt = new Date(epochDays * 86_400_000);
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function calculateFuelAndGeneratorPlan(
  input: FuelAndGeneratorInput,
): FuelAndGeneratorResult {
  const maxStorageDays = FUEL_STORAGE_DAYS[input.fuelType];
  const storedEpoch = parseIsoEpochDays(input.storageDateIso);
  const currentEpoch = parseIsoEpochDays(input.currentDateIso);
  const rotateEpoch = storedEpoch + maxStorageDays;
  const rotateByDateIso = formatEpochDaysIso(rotateEpoch);
  const daysUntilRotation = rotateEpoch - currentEpoch;

  const engineHours = nonNeg(input.engineHoursTotal);
  const lastOilHours = Math.min(engineHours, nonNeg(input.lastOilChangeHours));
  const oilInterval = Math.max(10, nonNeg(input.oilIntervalHours));
  const hoursSinceOilChange = Math.max(0, engineHours - lastOilHours);
  const hoursUntilOilChange = oilInterval - hoursSinceOilChange;

  return {
    maxStorageDays,
    rotateByDateIso,
    daysUntilRotation,
    rotationDue: daysUntilRotation <= 0,
    hoursSinceOilChange,
    hoursUntilOilChange,
    oilChangeDue: hoursUntilOilChange <= 0,
  };
}

export function calculate24hAbstractPlan(input: Abstract24hPlanInput): Abstract24hPlanResult {
  const usableWh = Math.max(1, nonNeg(input.usableWh));
  const offDraw = nonNeg(input.offLoadDrawW);
  const chgPerH = nonNeg(input.chargePerHourWh);
  const startSoc = Math.min(100, Math.max(0, Number.isFinite(input.startSocPct) ? input.startSocPct : 100));

  let energyWh = (usableWh * startSoc) / 100;
  let totalOffHours = 0;
  let totalOnHours = 0;
  let minSocPct = startSoc;
  let deficitSlotsCount = 0;
  const slotSocPct: number[] = [];

  for (let h = 0; h < 24; h++) {
    const isOff = Boolean(input.offSlots[h]);
    if (isOff) {
      totalOffHours++;
      if (energyWh < offDraw) {
        deficitSlotsCount++;
        energyWh = 0;
      } else {
        energyWh -= offDraw;
      }
    } else {
      totalOnHours++;
      energyWh = Math.min(usableWh, energyWh + chgPerH);
    }
    const soc = (energyWh / usableWh) * 100;
    if (soc < minSocPct) minSocPct = soc;
    slotSocPct.push(soc);
  }

  return {
    totalOffHours,
    totalOnHours,
    minSocPct,
    endSocPct: slotSocPct[23] ?? startSoc,
    deficitSlotsCount,
    slotSocPct,
  };
}

export function evaluateFifoStock(
  items: readonly FifoStockItemInput[],
  todayIso: string,
): FifoStockResult {
  const todayEpoch = parseIsoEpochDays(todayIso);
  let expiredCount = 0;
  let soonCount = 0;

  const evaluated: FifoStockEvaluatedItem[] = items.map((item) => {
    const expEpoch = parseIsoEpochDays(item.expiryDateIso);
    const daysRemaining = expEpoch - todayEpoch;
    const status = daysRemaining < 0 ? 'EXPIRED' : daysRemaining <= 30 ? 'SOON' : 'OK';
    if (status === 'EXPIRED') expiredCount++;
    else if (status === 'SOON') soonCount++;
    return {
      ...item,
      daysRemaining,
      status,
    };
  });

  evaluated.sort((a, b) => a.daysRemaining - b.daysRemaining);

  return {
    items: evaluated,
    expiredCount,
    soonCount,
  };
}

export function evaluateFridgeOutage(input: FridgeOutageInput): FridgeOutageResult {
  const elapsed = nonNeg(input.elapsedHours);
  const above4C = nonNeg(input.above4CHours ?? 0);
  const ambientHotLimitApplied =
    typeof input.ambientTempC === 'number' &&
    Number.isFinite(input.ambientTempC) &&
    input.ambientTempC > 32;
  const fridgeLimitHours = ambientHotLimitApplied ? 1 : 4;
  const freezerLimitHours = input.freezerLoad === 'full' ? 48 : 24;

  const fridgeRemainingHours = Math.max(0, fridgeLimitHours - elapsed);
  const freezerRemainingHours = Math.max(0, freezerLimitHours - elapsed);

  let fridgeStatus: FridgeSafetyStatus = 'SAFE';
  if (elapsed > fridgeLimitHours || above4C > 2) {
    fridgeStatus = 'DISCARD_RISK';
  } else if (input.fridgeDoorOpened || above4C > 0) {
    fridgeStatus = 'CAUTION';
  }

  let freezerStatus: FridgeSafetyStatus = 'SAFE';
  if (elapsed > freezerLimitHours) {
    freezerStatus = 'DISCARD_RISK';
  } else if (elapsed >= freezerLimitHours * 0.75) {
    freezerStatus = 'CAUTION';
  }

  return {
    elapsedHours: elapsed,
    fridgeLimitHours,
    fridgeRemainingHours,
    fridgeStatus,
    freezerLimitHours,
    freezerRemainingHours,
    freezerStatus,
    ambientHotLimitApplied,
    insulinExcluded: true,
  };
}

const BUILDING_TAU_HOURS: Record<BuildingEnvelopeType, readonly [number, number]> = {
  panel_uninsulated: [10, 16],
  brick_standard: [20, 30],
  modern_insulated: [34, 52],
};

function newtonianTimeToTarget(
  tIn: number,
  tOut: number,
  tTarget: number,
  tauMin: number,
  tauMax: number,
): CoolingTimeRange | null {
  if (tOut >= tTarget || tIn <= tTarget || tIn <= tOut) {
    return null;
  }
  const ratio = (tTarget - tOut) / (tIn - tOut);
  if (ratio <= 0 || ratio >= 1) return null;
  const factor = -Math.log(ratio);
  return {
    minHours: tauMin * factor,
    maxHours: tauMax * factor,
  };
}

export function estimateRoomCoolingHours(input: RoomCoolingInput): RoomCoolingResult {
  const [baseTauMin, baseTauMax] = BUILDING_TAU_HOURS[input.buildingType];
  const cornerFactor = input.cornerRoom ? 0.8 : 1.0;
  const tauMinHours = baseTauMin * cornerFactor;
  const tauMaxHours = baseTauMax * cornerFactor;
  const tIn = Number.isFinite(input.indoorTempC) ? input.indoorTempC : 20;
  const tOut = Number.isFinite(input.outdoorTempC) ? input.outdoorTempC : -5;
  const people = Math.min(10, Math.max(0, Math.round(nonNeg(input.peopleCount ?? 0))));
  // ~90 W/person metabolic internal heat gain, scaled by cornerRoom UA factor
  const asymptoticTempC = tOut + Math.min(6, people * 1.5 * cornerFactor);

  return {
    tauMinHours,
    tauMaxHours,
    asymptoticTempC,
    hoursTo5C: newtonianTimeToTarget(tIn, asymptoticTempC, 5, tauMinHours, tauMaxHours),
    hoursTo0C: newtonianTimeToTarget(tIn, asymptoticTempC, 0, tauMinHours, tauMaxHours),
  };
}

const SEASON_YIELD_RANGE: Record<SolarSeason, readonly [number, number]> = {
  winter: [0.15, 0.3],
  shoulder: [0.4, 0.65],
  summer: [0.65, 0.85],
};

const CLOUD_FACTOR: Record<SolarCloudCover, number> = {
  clear: 1.0,
  partly_cloudy: 0.65,
  overcast: 0.25,
};

export function estimatePortableSolarWh(input: PortableSolarInput): PortableSolarResult {
  const ratedW = nonNeg(input.ratedPanelW);
  const sunHours = Math.min(12, Math.max(0.5, input.sunHoursWindow ?? 5));
  const mpptEff = Math.min(0.98, Math.max(0.5, input.mpptEfficiency ?? 0.85));
  const [minSeason, maxSeason] = SEASON_YIELD_RANGE[input.season];
  const cloud = CLOUD_FACTOR[input.cloudCover];

  const conservativeWh = ratedW * sunHours * minSeason * cloud * mpptEff;
  const realisticWh = ratedW * sunHours * maxSeason * cloud * mpptEff;
  const avgSolarChargeW = realisticWh / sunHours;

  return {
    conservativeWh,
    realisticWh,
    avgSolarChargeW,
  };
}

export function calculateColdVocV(input: ColdVocInput): ColdVocResult {
  const vocStcV = nonNeg(input.vocStcV);
  const tempC = Number.isFinite(input.tempC) ? Math.min(60, Math.max(-45, input.tempC)) : 0;
  const rawCoeff = input.tempCoeffPctPerC ?? -0.35;
  const coeffPct = Number.isFinite(rawCoeff) ? Math.min(0, Math.max(-1.0, rawCoeff)) : -0.35;
  const mpptMaxV = nonNeg(input.mpptMaxV);

  const vocColdV = vocStcV * (1 + (coeffPct / 100) * (tempC - 25));
  return {
    vocColdV,
    exceedsMppt: mpptMaxV > 0 && vocColdV > mpptMaxV,
  };
}

export interface E10ConservationInput {
  readonly fuelType: FuelType;
  readonly daysStored: number;
  readonly month1Based: number;
  readonly stabilized: boolean;
}

export interface E10ConservationResult {
  readonly phaseRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly springSeason: boolean;
  readonly storageWindowDays: readonly [number, number];
}

export function evaluateE10Conservation(
  input: E10ConservationInput,
): E10ConservationResult {
  const days = nonNeg(input.daysStored);
  const month = Math.min(12, Math.max(1, Math.trunc(input.month1Based || 4)));
  const springSeason = month >= 3 && month <= 10;

  if (input.fuelType !== 'E10') {
    const windowDays = FUEL_STORAGE_DAYS[input.fuelType];
    return {
      phaseRisk: days >= windowDays ? 'HIGH' : days >= windowDays * 0.7 ? 'MEDIUM' : 'LOW',
      springSeason,
      storageWindowDays: [windowDays, windowDays],
    };
  }

  let phaseRisk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  if ((!input.stabilized && days >= 60) || days >= 90) {
    phaseRisk = 'HIGH';
  } else if (days >= 30) {
    phaseRisk = 'MEDIUM';
  }

  return {
    phaseRisk,
    springSeason,
    storageWindowDays: [30, 90],
  };
}

export function estimateOsbbBackupNeeds(
  input: import('./types.js').OsbbBackupInput,
): import('./types.js').OsbbBackupResult {
  const heatingPumpW = Math.min(50_000, nonNeg(input.heatingPumpW));
  const waterPumpW = Math.min(50_000, nonNeg(input.waterPumpW));
  const duty = Math.min(100, Math.max(0, nonNeg(input.waterPumpDutyPct))) / 100;
  const stairwellLedW = Math.min(20_000, nonNeg(input.stairwellLedW));
  const commsW = Math.min(10_000, nonNeg(input.commsW));
  const hours = Math.min(24, Math.max(0, nonNeg(input.outageHoursPerDay)));

  const avgLoadW = heatingPumpW + waterPumpW * duty + stairwellLedW + commsW;
  const dailyEnergyKwh = (avgLoadW * hours) / 1000;
  // Rough sizing assuming LiFePO4 DoD 0.85 and inverter efficiency 0.88
  const suggestedBatteryKwh = dailyEnergyKwh / (0.85 * 0.88);

  return {
    avgLoadW,
    dailyEnergyKwh,
    suggestedBatteryKwh,
  };
}
