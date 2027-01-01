import { CHEMISTRY_DEFAULTS } from '../energy/index.js';
import type {
  BatteryStorageInput,
  BatteryStoragePlan,
  BottleneckContour,
  BottleneckInput,
  BottleneckResult,
  GeneratorFuelInput,
  GeneratorFuelResult,
  GeneratorLoadPct,
  IcsCalendarInput,
  WaterNormSpec,
  WaterPreset,
  WaterReserveInput,
  WaterReserveResult,
} from './types.js';

export type * from './types.js';
export * from './hydroaccumulator.js';

export const WATER_PRESETS: Record<WaterPreset, WaterNormSpec> = {
  kmu_261: {
    adultDrinkingL: 2.5,
    childNursingDrinkingL: 5.0,
    cookingPerPersonL: 7.5,
    hygienePerPersonL: 21.0,
  },
  household_min: {
    adultDrinkingL: 3.0,
    childNursingDrinkingL: 3.5,
    cookingPerPersonL: 2.0,
    hygienePerPersonL: 6.0,
  },
};

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month1Based: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month1Based - 1] ?? 30;
}

function parseIsoDateParts(iso: string): readonly [number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return [2026, 11, 25];
  const y = Number(match[1]);
  const m = Math.min(12, Math.max(1, Number(match[2])));
  const maxD = daysInMonth(y, m);
  const d = Math.min(maxD, Math.max(1, Number(match[3])));
  return [y, m, d];
}

function formatIsoDateParts(year: number, month1Based: number, day: number): string {
  const yStr = String(year).padStart(4, '0');
  const mStr = String(month1Based).padStart(2, '0');
  const dStr = String(day).padStart(2, '0');
  return `${yStr}-${mStr}-${dStr}`;
}

export function addCalendarMonthsIso(startDateIso: string, months: number): string {
  const [y, m, d] = parseIsoDateParts(startDateIso);
  const totalMonths = y * 12 + (m - 1) + Math.trunc(months);
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (totalMonths % 12) + 1;
  const clampedDay = Math.min(d, daysInMonth(nextYear, nextMonth));
  return formatIsoDateParts(nextYear, nextMonth, clampedDay);
}

function addCalendarDaysIso(startDateIso: string, daysToAdd: number): string {
  let [y, m, d] = parseIsoDateParts(startDateIso);
  let remaining = Math.trunc(daysToAdd);
  while (remaining > 0) {
    const maxD = daysInMonth(y, m);
    if (d + remaining <= maxD) {
      d += remaining;
      remaining = 0;
    } else {
      remaining -= maxD - d + 1;
      d = 1;
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
  }
  return formatIsoDateParts(y, m, d);
}

export function calculateBatteryStoragePlan(input: BatteryStorageInput): BatteryStoragePlan {
  const spec = CHEMISTRY_DEFAULTS[input.chemistry];
  const startSocPct = Math.min(
    100,
    Math.max(
      10,
      Number.isFinite(input.startSocPct)
        ? (input.startSocPct as number)
        : spec.offSeasonDefaultSoc,
    ),
  );
  const selfDischargePctPerMonth = Math.min(
    25,
    Math.max(
      0,
      Number.isFinite(input.selfDischargePctPerMonth)
        ? (input.selfDischargePctPerMonth as number)
        : spec.offSeasonSelfDischargePerMo,
    ),
  );

  const headroom = Math.max(0, startSocPct - spec.offSeasonMinSafeSoc);
  const rawMonths =
    selfDischargePctPerMonth > 0 ? Math.floor(headroom / selfDischargePctPerMonth) : 3;
  const checkIntervalMonths = Math.max(1, Math.min(3, rawMonths));
  const projectedSocPct = Math.max(0, startSocPct - selfDischargePctPerMonth * checkIntervalMonths);
  const nextCheckDateIso = addCalendarMonthsIso(input.startDateIso, checkIntervalMonths);

  const highTempDegradationWarn =
    typeof input.ambientTempC === 'number' &&
    Number.isFinite(input.ambientTempC) &&
    input.ambientTempC > 30;

  return {
    chemistry: input.chemistry,
    targetSocRangePct: spec.offSeasonTargetSocRange,
    minSafeSocPct: spec.offSeasonMinSafeSoc,
    tempRangeC: [10, 25],
    startSocPct,
    selfDischargePctPerMonth,
    checkIntervalMonths,
    projectedSocPct,
    nextCheckDateIso,
    needsBmsCalibrationMemo: input.chemistry === 'LiFePO4',
    highTempDegradationWarn,
  };
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function calculateWaterReserve(input: WaterReserveInput): WaterReserveResult {
  const norm = WATER_PRESETS[input.preset];
  const adults = Math.floor(nonNeg(input.adults));
  const childrenAndNursing = Math.floor(nonNeg(input.childrenAndNursing));
  const totalPeople = adults + childrenAndNursing;
  const heatMultiplier: 1 | 2 = Number.isFinite(input.ambientTempC) && input.ambientTempC >= 30 ? 2 : 1;

  const petDrinkingDailyL = Math.min(500, nonNeg(input.petsWeightKg ?? 0)) * 0.05;
  const drinkingDailyL =
    adults * norm.adultDrinkingL * heatMultiplier +
    childrenAndNursing * norm.childNursingDrinkingL +
    petDrinkingDailyL;
  const cookingDailyL = totalPeople * norm.cookingPerPersonL;
  const hygieneDailyL = totalPeople * norm.hygienePerPersonL;
  const drinkingAndCookingDailyL = drinkingDailyL + cookingDailyL;
  const fullEmergencyDailyL = drinkingDailyL + cookingDailyL + hygieneDailyL;

  const activeDailyL =
    input.viewMode === 'drinking'
      ? drinkingDailyL
      : input.viewMode === 'drinking_cooking'
        ? drinkingAndCookingDailyL
        : fullEmergencyDailyL;

  const sealedBottledL = nonNeg(input.sealedBottledL);
  const tapDrinkingL = nonNeg(input.tapDrinkingL);
  const tapWaterAgeHours = nonNeg(input.tapWaterAgeHours);
  const technicalWaterL = nonNeg(input.technicalWaterL);

  const tapWaterExpired24h = tapWaterAgeHours > 24;
  const tapWaterNearExpiry20h = !tapWaterExpired24h && tapWaterAgeHours >= 20;

  const safeDrinkingStockL = sealedBottledL + (tapWaterExpired24h ? 0 : tapDrinkingL);
  const effectiveTechnicalStockL = technicalWaterL + (tapWaterExpired24h ? tapDrinkingL : 0);
  const bottles6L = Math.ceil(safeDrinkingStockL / 6);
  const canisters20L = Math.ceil(safeDrinkingStockL / 20);
  const totalWeightKg = Math.round(safeDrinkingStockL);

  const drinkingDays = drinkingDailyL > 0 ? safeDrinkingStockL / drinkingDailyL : null;

  let activeReserveDays: number | null;
  if (activeDailyL <= 0) {
    activeReserveDays = null;
  } else if (input.viewMode === 'full_emergency') {
    activeReserveDays = (safeDrinkingStockL + effectiveTechnicalStockL) / activeDailyL;
  } else {
    activeReserveDays = safeDrinkingStockL / activeDailyL;
  }

  return {
    totalPeople,
    heatMultiplier,
    petDrinkingDailyL,
    drinkingDailyL,
    cookingDailyL,
    hygieneDailyL,
    drinkingAndCookingDailyL,
    fullEmergencyDailyL,
    activeDailyL,
    tapWaterExpired24h,
    tapWaterNearExpiry20h,
    safeDrinkingStockL,
    effectiveTechnicalStockL,
    bottles6L,
    canisters20L,
    totalWeightKg,
    drinkingDays,
    activeReserveDays,
  };
}

const SPECIFIC_FUEL_L_PER_KWH: Record<GeneratorLoadPct, number> = {
  25: 0.62,
  50: 0.48,
  75: 0.42,
};

export function estimateGeneratorFuel(input: GeneratorFuelInput): GeneratorFuelResult {
  const ratedKw = Math.min(50, nonNeg(input.ratedKw));
  const loadKw = ratedKw * (input.loadPct / 100);
  const specificRate = SPECIFIC_FUEL_L_PER_KWH[input.loadPct];
  const litersPerHour = ratedKw > 0 ? Math.max(0.3, loadKw * specificRate) : 0;
  const tankLiters = Math.min(200, nonNeg(input.tankLiters));
  const price = Math.min(500, nonNeg(input.fuelPriceUahPerL));
  const groupTotalLiters = Math.min(1000, nonNeg(input.groupTotalLiters));

  const hoursPerTank = litersPerHour > 0 ? tankLiters / litersPerHour : 0;
  const uahPerHour = litersPerHour * price;
  const uahPerKwh = loadKw > 0 ? uahPerHour / loadKw : null;

  return {
    loadKw,
    litersPerHour,
    hoursPerTank,
    uahPerHour,
    uahPerKwh,
    exceedsGarage40L: groupTotalLiters > 40,
    exceedsGroup100L: groupTotalLiters > 100,
  };
}

export function estimateHybridGenStationCycle(
  input: import('./types.js').HybridGenStationInput,
): import('./types.js').HybridGenStationResult {
  const ratedKw = Math.min(50, Math.max(0.5, nonNeg(input.ratedKw)));
  const directLoadKw = Math.max(0.05, Math.min(ratedKw, nonNeg(input.directLoadW) / 1000));
  const price = Math.min(500, nonNeg(input.fuelPriceUahPerL));
  const chargeEff =
    input.stationChargeEff !== undefined && Number.isFinite(input.stationChargeEff)
      ? Math.min(0.98, Math.max(0.6, input.stationChargeEff))
      : 0.88;
  const invEff =
    input.stationInverterEff !== undefined && Number.isFinite(input.stationInverterEff)
      ? Math.min(0.98, Math.max(0.6, input.stationInverterEff))
      : 0.88;

  // Direct low-load operation has a realistic ~0.40-0.45 L/h idle floor on 2.5-3 kW units
  const idleFloorLph = Math.max(0.35, ratedKw * 0.14);
  const directLph = Math.max(idleFloorLph, directLoadKw * 0.62);
  const directLitersPerKwh = directLph / directLoadKw;
  const directUahPerKwh = directLitersPerKwh * price;

  // Hybrid fast bulk charge (0-80%) at optimal loadPct, adjusted for station round-trip efficiency
  const chargeGen = estimateGeneratorFuel({
    ratedKw,
    loadPct: input.chargeLoadPct,
    fuelPriceUahPerL: price,
    tankLiters: 10,
    groupTotalLiters: 10,
  });
  const roundTrip = chargeEff * invEff;
  const deliveredKwhPerHour = chargeGen.loadKw * roundTrip;
  const hybridLitersPerKwh =
    deliveredKwhPerHour > 0 ? chargeGen.litersPerHour / deliveredKwhPerHour : directLitersPerKwh;
  const hybridUahPerKwh = hybridLitersPerKwh * price;
  const savingPct =
    directUahPerKwh > 0 ? ((directUahPerKwh - hybridUahPerKwh) / directUahPerKwh) * 100 : 0;

  // Full 0-100% cycle accounts for ~15% lower generator load efficiency during the 80-100% CV taper phase
  const CV_FULL_CYCLE_EFF = 0.85;
  const full100CycleLitersPerKwh = hybridLitersPerKwh / CV_FULL_CYCLE_EFF;
  const full100CycleUahPerKwh = full100CycleLitersPerKwh * price;
  const full100SavingPct =
    directUahPerKwh > 0 ? ((directUahPerKwh - full100CycleUahPerKwh) / directUahPerKwh) * 100 : 0;

  return {
    directLitersPerKwh,
    hybridLitersPerKwh,
    directUahPerKwh,
    hybridUahPerKwh,
    savingPct,
    full100CycleLitersPerKwh,
    full100CycleUahPerKwh,
    full100SavingPct,
  };
}

export function calculateBottleneck(input: BottleneckInput): BottleneckResult {
  const electricity =
    input.electricityHours !== null && Number.isFinite(input.electricityHours)
      ? Math.max(0, input.electricityHours)
      : null;
  const connectivity =
    input.connectivityHours !== null && Number.isFinite(input.connectivityHours)
      ? Math.max(0, input.connectivityHours)
      : null;
  const water =
    input.waterDrinkingDays !== null && Number.isFinite(input.waterDrinkingDays)
      ? Math.max(0, input.waterDrinkingDays * 24)
      : null;

  // Deterministic safety-first tie-breaking: water -> electricity -> connectivity
  const ordered: ReadonlyArray<readonly [BottleneckContour, number | null]> = [
    ['water', water],
    ['electricity', electricity],
    ['connectivity', connectivity],
  ];

  let bottleneck: BottleneckContour | null = null;
  let limitingHours: number | null = null;

  for (const [contour, hours] of ordered) {
    if (hours === null) continue;
    if (limitingHours === null || hours < limitingHours) {
      bottleneck = contour;
      limitingHours = hours;
    }
  }

  return {
    bottleneck,
    limitingHours,
    normalizedHours: {
      electricity,
      connectivity,
      water,
    },
  };
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function foldIcsLineUtf8(line: string, maxOctets = 75): string {
  const encoder = new TextEncoder();
  const limit = Math.max(10, Math.trunc(maxOctets));
  const outLines: string[] = [];

  let current = '';
  let currentBytes = 0;
  let isContinuation = false;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    const effectiveLimit = isContinuation ? limit - 1 : limit;

    if (currentBytes + chBytes > effectiveLimit && current.length > 0) {
      outLines.push((isContinuation ? ' ' : '') + current);
      current = ch;
      currentBytes = chBytes;
      isContinuation = true;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }

  if (current.length > 0 || outLines.length === 0) {
    outLines.push((isContinuation ? ' ' : '') + current);
  }

  return outLines.join('\r\n');
}

function sanitizeStableKey(key: string): string {
  const clean = key.toLowerCase().replace(/[^a-z0-9._-]/g, '-');
  return clean.length > 0 ? clean : 'event';
}

function toIcsDateValue(isoDate: string): string {
  const [y, m, d] = parseIsoDateParts(isoDate);
  return `${String(y).padStart(4, '0')}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;
}

export function generateIcsCalendar(input: IcsCalendarInput): string {
  const rawLines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Home Energy Compass//Energokompas v1.0//UK',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const dtstamp = /^[0-9]{8}T[0-9]{6}Z$/.test(input.dtstampUtc)
    ? input.dtstampUtc
    : '20261125T000000Z';

  for (const ev of input.events) {
    const uid = `energokompas-${sanitizeStableKey(ev.stableKey)}@local`;
    const dtStart = toIcsDateValue(ev.startDateIso);
    const dtEnd = toIcsDateValue(addCalendarDaysIso(ev.startDateIso, 1));
    const trigger = ev.alarmTrigger ?? '-P1D';

    rawLines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(ev.summary)}`,
      `DESCRIPTION:${escapeIcsText(ev.description)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `TRIGGER:${trigger}`,
      `DESCRIPTION:${escapeIcsText(ev.summary)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }

  rawLines.push('END:VCALENDAR');

  return rawLines.map((line) => foldIcsLineUtf8(line, 75)).join('\r\n') + '\r\n';
}
export { evaluateTapWaterTimer } from './waterTimer.js';
