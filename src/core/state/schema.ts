import type {
  BarrelPlugType,
  BatteryChemistry,
  CableSourceType,
  DcPolarity,
  EnergyCoeffMode,
} from '../energy/types.js';
import type {
  GeneratorLoadPct,
  WaterPreset,
  WaterViewMode,
} from '../resources/types.js';
import { TARIFF_PRESETS } from '../tariffs/index.js';
import type {
  HeatingThresholdMode,
  TariffRateSet,
  TariffRoundingMode,
} from '../tariffs/types.js';
import type {
  BuildingEnvelopeType,
  FifoStockItemInput,
  FreezerLoadLevel,
  FuelType,
  OsbbFuelInputMode,
  OsbbGenCostInput,
  OsbbGeneratorSiteInput,
  OsbbGrantDeliveryMode,
  OsbbMaintMode,
  OsbbShareInput,
  SolarCloudCover,
  SolarSeason,
} from '../v2/index.js';

export const STATE_BOUNDS = {
  capacityWh: [10, 100_000] as const,
  dod: [0.1, 1.0] as const,
  soh: [0.3, 1.0] as const,
  acEff: [0.5, 1.0] as const,
  acLoadW: [0, 20_000] as const,
  xponLoadW: [0, 200] as const,
  dcIdleW: [0, 30] as const,
  sealedBottledL: [0, 10_000] as const,
  tapDrinkingL: [0, 5_000] as const,
  onHoursSnap: [0, 24] as const,
  offHoursSnap: [0, 24] as const,
  adultsSnap: [0, 20] as const,
  childrenSnap: [0, 20] as const,
  ambientTempC: [-30, 55] as const,
} as const;

export type Locale = 'uk' | 'ru' | 'en';
export type ThemeMode = 'oled-dark' | 'high-contrast-light';
export type ActiveTab = 'energy' | 'tariffs' | 'resources' | 'guides';
export type UiMode = 'simple' | 'expert';
export type FontScale = 'normal' | 'lg';

export interface InverterLoadState {
  id: string;
  labelKey: string;
  watts: number;
  surgeMultiplier: number;
  enabled: boolean;
}

export interface AppStateV1 {
  readonly schemaVersion: 1;
  theme: ThemeMode;
  activeTab: ActiveTab;
  uiMode: UiMode;
  fontScale: FontScale;
  onboardingDismissed?: boolean;
  energy: {
    coeffMode: EnergyCoeffMode;
    chemistry: BatteryChemistry;
    capacityWh: number;
    dod: number;
    soh: number;
    tempC: number;
    hasSelfHeating: boolean;
    acEff: number;
    dcEff: number;
    idleW: number;
    dcIdleW: number;
    peukertExponent: number;
    powerbankMah: number;
    powerbankCellV: number;
    powerbankEff: number;
    powerbankSoh: number;
    acLoadW: number;
    xponLoadW: number;
    inverterContinuousW: number;
    inverterSurgeW: number;
    inverterLoads: InverterLoadState[];
    offHours: number;
    onHours: number;
    erbDrawW: number;
    chargeMode: 'ac' | 'dc';
    acChargeW: number;
    dcChargeW: number;
    chargeEff: number;
    powerReturnStartedAtMs?: number | null;
    cable: {
      sourceType: CableSourceType;
      targetVoltageV: 9 | 12;
      deviceRequiredA: number;
      usbAInputV: number;
      usbAMaxA: number;
      boostEff: number;
      supports12vPdo: boolean;
      ppsMaxV: number | null;
      pdMaxW: number;
      isMultiPort: boolean;
      cablePlug: BarrelPlugType;
      devicePlug: BarrelPlugType;
      cablePolarity: DcPolarity;
      devicePolarity: DcPolarity;
    };
  };
  tariffs: {
    roundingMode: TariffRoundingMode;
    isHeatingSeason: boolean;
    hasElectricHeating: boolean;
    peakKwh: number;
    halfPeakKwh: number;
    nightKwh: number;
    customRates: TariffRateSet;
    meterCostUah: number;
    veteranDiscountUah: number;
    billInputMode: 'simple' | 'zones';
    nightSharePct: 25 | 40 | 55;
    heatingThresholdMode: HeatingThresholdMode;
    scenarioRateUah?: number | null;
    synergy: {
      stationPriceUah: number;
      ratedCycles: number;
      avgSoh: number;
    };
  };
  resources: {
    storageStartSocPct: number;
    storageSelfDischargePerMo: number;
    storageStartDateIso: string;
    waterPreset: WaterPreset;
    waterViewMode: WaterViewMode;
    adults: number;
    childrenAndNursing: number;
    ambientTempC: number;
    sealedBottledL: number;
    tapDrinkingL: number;
    tapWaterAgeHours: number;
    tapWaterFilledAtMs: number | null;
    technicalWaterL: number;
    petsWeightKg: number;
  };
  v2: {
    fuelType: FuelType;
    fuelStorageDateIso: string;
    fuelLiters: number;
    genEngineHours: number;
    genLastOilHours: number;
    genOilIntervalHours: number;
    abstractOffSlots: boolean[];
    fifoItems: FifoStockItemInput[];
    fridgeElapsedHours: number;
    fridgeDoorOpened: boolean;
    fridgeFreezerLoad: FreezerLoadLevel;
    fridgeAbove4CHours: number;
    roomBuildingType: BuildingEnvelopeType;
    roomIndoorTempC: number;
    roomOutdoorTempC: number;
    roomPeopleCount: number;
    roomCorner: boolean;
    solarEnabled: boolean;
    solarRatedW: number;
    solarSeason: SolarSeason;
    solarCloudCover: SolarCloudCover;
    solarSunHoursWindow: number;
    osbbShare?: OsbbShareInput;
    osbbGen?: OsbbGenCostInput;
    osbbSite?: OsbbGeneratorSiteInput;
    solarVocStcV: number;
    solarMpptMaxV: number;
    solarColdTempC: number;
    pdMah: number;
    pdMaxW: number;
    pd20v: boolean;
    pd12v: boolean;
    pdLaptopW: number;
    pdRouterW: number;
    fridgeAmbientTempC: number;
    genRatedKw: number;
    genLoadPct: GeneratorLoadPct;
    genFuelPrice: number;
    genTankLiters: number;
    genGroupLiters: number;
    hybridDirectW: number;
    electricStoveOnly?: boolean;
    dewIndoorTempC?: number;
    dewRhPct?: number;
    dewSurfaceTempC?: number;
    hydroTankL?: number;
    hydroPrechargeBar?: number;
    hydroCutInBar?: number;
    hydroCutOutBar?: number;
    osbbPlanner: {
      heatW: number;
      waterW: number;
      dutyPct: number;
      ledW: number;
      commsW: number;
      hours: number;
    };
  };
  v2Reserved?: Record<string, never>;
}

export type ImportErrorCode = 'TOO_LARGE' | 'INVALID_JSON' | 'FORBIDDEN_KEY' | 'INVALID_SCHEMA';

export type ImportStateResult =
  | { readonly ok: true; readonly state: AppStateV1 }
  | { readonly ok: false; readonly errorCode: ImportErrorCode };

export const MAX_IMPORT_BYTES = 100 * 1024; // 100 KB hard limit

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function createDefaultAppState(
  todayIso = '2026-11-25',
  initialTheme: ThemeMode = 'high-contrast-light',
): AppStateV1 {
  const safeDate = ISO_DATE_RE.test(todayIso) ? todayIso : '2026-11-25';
  return {
    schemaVersion: 1,
    theme: initialTheme,
    activeTab: 'energy',
    uiMode: 'simple',
    fontScale: 'normal',
    onboardingDismissed: false,
    energy: {
      coeffMode: 'basic',
      chemistry: 'LiFePO4',
      capacityWh: 512,
      dod: 0.9,
      soh: 0.95,
      tempC: 20,
      hasSelfHeating: false,
      acEff: 0.85,
      dcEff: 0.93,
      idleW: 15,
      dcIdleW: 4,
      peukertExponent: 1.2,
      powerbankMah: 20_000,
      powerbankCellV: 3.7,
      powerbankEff: 0.82,
      powerbankSoh: 0.9,
      acLoadW: 12,
      xponLoadW: 12,
      inverterContinuousW: 600,
      inverterSurgeW: 1200,
      inverterLoads: [
        { id: 'boiler', labelKey: 'loadBoiler', watts: 150, surgeMultiplier: 1.5, enabled: true },
        { id: 'pump', labelKey: 'loadPump', watts: 80, surgeMultiplier: 3.0, enabled: true },
        { id: 'fridge', labelKey: 'loadFridge', watts: 120, surgeMultiplier: 5.0, enabled: true },
      ],
      offHours: 4,
      onHours: 2,
      erbDrawW: 200,
      chargeMode: 'ac',
      acChargeW: 600,
      dcChargeW: 240,
      chargeEff: 0.88,
      cable: {
        sourceType: 'usb_c_pd',
        targetVoltageV: 12,
        deviceRequiredA: 1.0,
        usbAInputV: 5.0,
        usbAMaxA: 2.1,
        boostEff: 0.85,
        supports12vPdo: true,
        ppsMaxV: 11,
        pdMaxW: 65,
        isMultiPort: false,
        cablePlug: '5.5x2.1',
        devicePlug: '5.5x2.1',
        cablePolarity: 'center_positive',
        devicePolarity: 'center_positive',
      },
    },
    tariffs: {
      roundingMode: 'kmu_exact',
      isHeatingSeason: true,
      hasElectricHeating: false,
      peakKwh: 90,
      halfPeakKwh: 90,
      nightKwh: 120,
      customRates: { ...TARIFF_PRESETS.kmu_exact },
      meterCostUah: 3999,
      veteranDiscountUah: 0,
      billInputMode: 'simple',
      nightSharePct: 40,
      heatingThresholdMode: 'marginal',
      synergy: {
        stationPriceUah: 25_000,
        ratedCycles: 3000,
        avgSoh: 0.9,
      },
    },
    resources: {
      storageStartSocPct: 55,
      storageSelfDischargePerMo: 2.5,
      storageStartDateIso: safeDate,
      waterPreset: 'household_min',
      waterViewMode: 'drinking',
      adults: 2,
      childrenAndNursing: 1,
      ambientTempC: 22,
      sealedBottledL: 30,
      tapDrinkingL: 0,
      tapWaterAgeHours: 0,
      tapWaterFilledAtMs: null,
      technicalWaterL: 40,
      petsWeightKg: 0,
    },
    v2: {
      fuelType: 'E10',
      fuelStorageDateIso: safeDate,
      fuelLiters: 20,
      genEngineHours: 10,
      genLastOilHours: 0,
      genOilIntervalHours: 50,
      abstractOffSlots: Array.from({ length: 24 }, (_, h) => h % 6 < 4),
      fifoItems: [],
      fridgeElapsedHours: 0,
      fridgeDoorOpened: false,
      fridgeFreezerLoad: 'full',
      fridgeAbove4CHours: 0,
      roomBuildingType: 'brick_standard',
      roomIndoorTempC: 20,
      roomOutdoorTempC: -10,
      roomPeopleCount: 1,
      roomCorner: false,
      solarEnabled: false,
      solarRatedW: 100,
      solarSeason: 'winter',
      solarCloudCover: 'partly_cloudy',
      solarSunHoursWindow: 5,
      osbbShare: {
        mode: 'area',
        equipUah: 600_000,
        ancillaryUah: 60_000,
        grantMode: 'fixed',
        grantValue: 200_000,
        reserveMode: 'additive',
        reservePct: 10,
        residentialAreaM2: 5840,
        commercialAreaM2: 0,
        commercialCoeff: 1,
        unitsCount: 100,
        roundToWholeUah: false,
        customFlatM2: 60,
      },
      osbbGen: {
        engineHours: 120,
        fuelInputMode: 'total_liters',
        totalLiters: 696,
        litersPerHour: 5.8,
        fuelPriceUahPerL: 95,
        maintMode: 'actual',
        actualMaintUah: 7500,
        serviceCostUah: 10_000,
        serviceIntervalH: 250,
        deliveryUah: 2500,
        includeCapex: false,
        genPriceUah: 500_000,
        genLifespanH: 10_000,
        mode: 'area',
        effectiveAreaM2: 5840,
        unitsCount: 100,
      },
      solarVocStcV: 24,
      solarMpptMaxV: 50,
      solarColdTempC: -15,
      pdMah: 20_000,
      pdMaxW: 65,
      pd20v: true,
      pd12v: true,
      pdLaptopW: 65,
      pdRouterW: 12,
      fridgeAmbientTempC: 22,
      genRatedKw: 3,
      genLoadPct: 50,
      genFuelPrice: 58,
      genTankLiters: 15,
      genGroupLiters: 20,
      hybridDirectW: 400,
      osbbPlanner: {
        heatW: 350,
        waterW: 1100,
        dutyPct: 25,
        ledW: 120,
        commsW: 40,
        hours: 12,
      },
    },
  };
}

export function exportAppStateJson(state: AppStateV1): string {
  return JSON.stringify(state, null, 2);
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

function pickBool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function pickEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === 'string' && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function pickIsoDate(val: unknown, fallback: string): string {
  return typeof val === 'string' && ISO_DATE_RE.test(val) ? val : fallback;
}

function containsForbiddenKeyToken(raw: string): boolean {
  return /"(?:__proto__|constructor|prototype)"\s*:/.test(raw);
}

function sanitizeRates(raw: unknown, fallback: TariffRateSet): TariffRateSet {
  if (!isRecord(raw)) return { ...fallback };
  return {
    baseSingle: clampNum(raw['baseSingle'], fallback.baseSingle, 0, 100),
    baseDay2: clampNum(raw['baseDay2'], fallback.baseDay2, 0, 100),
    baseNight2: clampNum(raw['baseNight2'], fallback.baseNight2, 0, 100),
    basePeak3: clampNum(raw['basePeak3'], fallback.basePeak3, 0, 100),
    baseHalfPeak3: clampNum(raw['baseHalfPeak3'], fallback.baseHalfPeak3, 0, 100),
    baseNight3: clampNum(raw['baseNight3'], fallback.baseNight3, 0, 100),
    prefSingle: clampNum(raw['prefSingle'], fallback.prefSingle, 0, 100),
    prefDay2: clampNum(raw['prefDay2'], fallback.prefDay2, 0, 100),
    prefNight2: clampNum(raw['prefNight2'], fallback.prefNight2, 0, 100),
    prefPeak3: clampNum(raw['prefPeak3'], fallback.prefPeak3, 0, 100),
    prefHalfPeak3: clampNum(raw['prefHalfPeak3'], fallback.prefHalfPeak3, 0, 100),
    prefNight3: clampNum(raw['prefNight3'], fallback.prefNight3, 0, 100),
  };
}

function sanitizeInverterLoads(
  raw: unknown,
  fallback: readonly InverterLoadState[],
): InverterLoadState[] {
  if (!Array.isArray(raw)) return fallback.map((l) => ({ ...l }));
  const cleaned: InverterLoadState[] = [];
  for (let i = 0; i < Math.min(raw.length, 20); i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const idRaw = typeof item['id'] === 'string' ? item['id'].slice(0, 32) : `load-${i + 1}`;
    const labelKeyRaw =
      typeof item['labelKey'] === 'string' ? item['labelKey'].slice(0, 48) : 'loadCustom';
    cleaned.push({
      id: idRaw.replace(/[^a-zA-Z0-9_-]/g, '') || `load-${i + 1}`,
      labelKey: labelKeyRaw,
      watts: clampNum(item['watts'], 100, 1, 10_000),
      surgeMultiplier: clampNum(item['surgeMultiplier'], 1, 1, 10),
      enabled: pickBool(item['enabled'], true),
    });
  }
  return cleaned.length > 0 ? cleaned : fallback.map((l) => ({ ...l }));
}

function exceedsJsonDepthLimit(raw: string, maxDepth = 16): boolean {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      depth++;
      if (depth > maxDepth) return true;
    } else if (ch === '}' || ch === ']') {
      depth--;
    }
  }
  return false;
}

export function importAppStateJson(raw: string, fallbackDateIso = '2026-11-25'): ImportStateResult {
  const bytes = new TextEncoder().encode(raw).length;
  if (bytes > MAX_IMPORT_BYTES) {
    return { ok: false, errorCode: 'TOO_LARGE' };
  }

  if (exceedsJsonDepthLimit(raw, 16)) {
    return { ok: false, errorCode: 'INVALID_JSON' };
  }

  if (containsForbiddenKeyToken(raw)) {
    return { ok: false, errorCode: 'FORBIDDEN_KEY' };
  }

  let parsed: unknown;
  let forbiddenFound = false;
  try {
    parsed = JSON.parse(raw, (key, value: unknown) => {
      if (FORBIDDEN_KEYS.has(key)) {
        forbiddenFound = true;
        return undefined;
      }
      return value;
    });
  } catch {
    return { ok: false, errorCode: 'INVALID_JSON' };
  }

  if (forbiddenFound) {
    return { ok: false, errorCode: 'FORBIDDEN_KEY' };
  }

  if (!isRecord(parsed) || parsed['schemaVersion'] !== 1) {
    return { ok: false, errorCode: 'INVALID_SCHEMA' };
  }

  const def = createDefaultAppState(fallbackDateIso);
  const rawE = isRecord(parsed['energy']) ? parsed['energy'] : {};
  const rawCable = isRecord(rawE['cable']) ? rawE['cable'] : {};
  const rawT = isRecord(parsed['tariffs']) ? parsed['tariffs'] : {};
  const rawSyn = isRecord(rawT['synergy']) ? rawT['synergy'] : {};
  const rawR = isRecord(parsed['resources']) ? parsed['resources'] : {};
  const rawV2 = isRecord(parsed['v2']) ? parsed['v2'] : {};

  const rawSlots = Array.isArray(rawV2['abstractOffSlots']) ? rawV2['abstractOffSlots'] : null;
  const abstractOffSlots =
    rawSlots && rawSlots.length === 24
      ? rawSlots.map((v) => Boolean(v))
      : [...def.v2.abstractOffSlots];

  const rawFifo = Array.isArray(rawV2['fifoItems']) ? rawV2['fifoItems'] : [];
  const fifoItems: FifoStockItemInput[] = [];
  for (let i = 0; i < Math.min(rawFifo.length, 30); i++) {
    const it = rawFifo[i];
    if (!isRecord(it)) continue;
    const id =
      typeof it['id'] === 'string' && it['id'].trim()
        ? it['id'].replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32)
        : `fifo-${i + 1}`;
    const label = typeof it['label'] === 'string' ? it['label'].trim().slice(0, 60) : '';
    if (!label) continue;
    const quantity = typeof it['quantity'] === 'string' ? it['quantity'].trim().slice(0, 24) : '1';
    const expiryDateIso = pickIsoDate(it['expiryDateIso'], fallbackDateIso);
    fifoItems.push({ id: id || `fifo-${i + 1}`, label, quantity: quantity || '1', expiryDateIso });
  }

  const targetV: 9 | 12 = rawCable['targetVoltageV'] === 9 ? 9 : 12;
  const ppsMaxV =
    rawCable['ppsMaxV'] === null
      ? null
      : typeof rawCable['ppsMaxV'] === 'number' && Number.isFinite(rawCable['ppsMaxV'])
        ? clampNum(rawCable['ppsMaxV'], 11, 5, 21)
        : def.energy.cable.ppsMaxV;

  const state: AppStateV1 = {
    schemaVersion: 1,
    theme: pickEnum(parsed['theme'], ['oled-dark', 'high-contrast-light'] as const, def.theme),
    activeTab: pickEnum(
      parsed['activeTab'],
      ['energy', 'tariffs', 'resources', 'guides'] as const,
      def.activeTab,
    ),
    uiMode: pickEnum(parsed['uiMode'], ['simple', 'expert'] as const, def.uiMode),
    fontScale: pickEnum(parsed['fontScale'], ['normal', 'lg'] as const, def.fontScale),
    onboardingDismissed: pickBool(parsed['onboardingDismissed'], def.onboardingDismissed ?? false),
    energy: {
      coeffMode: pickEnum(
        rawE['coeffMode'],
        ['basic', 'strict', 'custom'] as const,
        def.energy.coeffMode,
      ),
      chemistry: pickEnum(
        rawE['chemistry'],
        ['LiFePO4', 'NMC', 'AGM'] as const,
        def.energy.chemistry,
      ),
      capacityWh: clampNum(
        rawE['capacityWh'],
        def.energy.capacityWh,
        STATE_BOUNDS.capacityWh[0],
        STATE_BOUNDS.capacityWh[1],
      ),
      dod: clampNum(rawE['dod'], def.energy.dod, STATE_BOUNDS.dod[0], STATE_BOUNDS.dod[1]),
      soh: clampNum(rawE['soh'], def.energy.soh, STATE_BOUNDS.soh[0], STATE_BOUNDS.soh[1]),
      tempC: clampNum(rawE['tempC'], def.energy.tempC, -30, 50),
      hasSelfHeating: pickBool(rawE['hasSelfHeating'], def.energy.hasSelfHeating),
      acEff: clampNum(
        rawE['acEff'],
        def.energy.acEff,
        STATE_BOUNDS.acEff[0],
        STATE_BOUNDS.acEff[1],
      ),
      dcEff: clampNum(rawE['dcEff'], def.energy.dcEff, 0.75, 0.99),
      idleW: clampNum(rawE['idleW'], def.energy.idleW, 0, 200),
      dcIdleW: clampNum(rawE['dcIdleW'], def.energy.dcIdleW, 0, 30),
      peukertExponent: clampNum(rawE['peukertExponent'], def.energy.peukertExponent, 1.05, 1.35),
      powerbankMah: clampNum(rawE['powerbankMah'], def.energy.powerbankMah, 1000, 100_000),
      powerbankCellV: clampNum(rawE['powerbankCellV'], def.energy.powerbankCellV, 3.2, 3.85),
      powerbankEff: clampNum(rawE['powerbankEff'], def.energy.powerbankEff, 0.65, 0.95),
      powerbankSoh: clampNum(rawE['powerbankSoh'], def.energy.powerbankSoh, 0.5, 1.0),
      acLoadW: clampNum(
        rawE['acLoadW'],
        def.energy.acLoadW,
        STATE_BOUNDS.acLoadW[0],
        STATE_BOUNDS.acLoadW[1],
      ),
      xponLoadW: clampNum(rawE['xponLoadW'], def.energy.xponLoadW, 1, 200),
      inverterContinuousW: clampNum(
        rawE['inverterContinuousW'],
        def.energy.inverterContinuousW,
        50,
        20_000,
      ),
      inverterSurgeW: clampNum(rawE['inverterSurgeW'], def.energy.inverterSurgeW, 100, 40_000),
      inverterLoads: sanitizeInverterLoads(rawE['inverterLoads'], def.energy.inverterLoads),
      offHours: clampNum(rawE['offHours'], def.energy.offHours, 0.5, 48),
      onHours: clampNum(rawE['onHours'], def.energy.onHours, 0.5, 48),
      erbDrawW: clampNum(rawE['erbDrawW'], def.energy.erbDrawW, 1, 10_000),
      chargeMode: pickEnum(rawE['chargeMode'], ['ac', 'dc'] as const, def.energy.chargeMode),
      acChargeW: clampNum(rawE['acChargeW'], def.energy.acChargeW, 10, 10_000),
      dcChargeW: clampNum(rawE['dcChargeW'], def.energy.dcChargeW, 10, 10_000),
      chargeEff: clampNum(rawE['chargeEff'], def.energy.chargeEff, 0.65, 0.98),
      powerReturnStartedAtMs:
        typeof rawE['powerReturnStartedAtMs'] === 'number' &&
        Number.isFinite(rawE['powerReturnStartedAtMs']) &&
        rawE['powerReturnStartedAtMs'] > 0
          ? Math.trunc(rawE['powerReturnStartedAtMs'])
          : null,
      cable: {
        sourceType: pickEnum(
          rawCable['sourceType'],
          ['usb_a_boost', 'usb_c_pd', 'dc_direct'] as const,
          def.energy.cable.sourceType,
        ),
        targetVoltageV: targetV,
        deviceRequiredA: clampNum(
          rawCable['deviceRequiredA'],
          def.energy.cable.deviceRequiredA,
          0.1,
          10,
        ),
        usbAInputV: clampNum(rawCable['usbAInputV'], def.energy.cable.usbAInputV, 4.5, 5.5),
        usbAMaxA: clampNum(rawCable['usbAMaxA'], def.energy.cable.usbAMaxA, 0.5, 5.0),
        boostEff: clampNum(rawCable['boostEff'], def.energy.cable.boostEff, 0.65, 0.95),
        supports12vPdo: pickBool(rawCable['supports12vPdo'], def.energy.cable.supports12vPdo),
        ppsMaxV,
        pdMaxW: clampNum(rawCable['pdMaxW'], def.energy.cable.pdMaxW, 5, 240),
        isMultiPort: pickBool(rawCable['isMultiPort'], def.energy.cable.isMultiPort),
        cablePlug: pickEnum(
          rawCable['cablePlug'],
          ['5.5x2.1', '5.5x2.5'] as const,
          def.energy.cable.cablePlug,
        ),
        devicePlug: pickEnum(
          rawCable['devicePlug'],
          ['5.5x2.1', '5.5x2.5'] as const,
          def.energy.cable.devicePlug,
        ),
        cablePolarity: pickEnum(
          rawCable['cablePolarity'],
          ['center_positive', 'center_negative'] as const,
          def.energy.cable.cablePolarity,
        ),
        devicePolarity: pickEnum(
          rawCable['devicePolarity'],
          ['center_positive', 'center_negative'] as const,
          def.energy.cable.devicePolarity,
        ),
      },
    },
    tariffs: {
      roundingMode: pickEnum(
        rawT['roundingMode'],
        ['kmu_exact', 'supplier_rounded', 'custom'] as const,
        def.tariffs.roundingMode,
      ),
      isHeatingSeason: pickBool(rawT['isHeatingSeason'], def.tariffs.isHeatingSeason),
      hasElectricHeating: pickBool(rawT['hasElectricHeating'], def.tariffs.hasElectricHeating),
      peakKwh: clampNum(rawT['peakKwh'], def.tariffs.peakKwh, 0, 50_000),
      halfPeakKwh: clampNum(rawT['halfPeakKwh'], def.tariffs.halfPeakKwh, 0, 50_000),
      nightKwh: clampNum(rawT['nightKwh'], def.tariffs.nightKwh, 0, 50_000),
      customRates: sanitizeRates(rawT['customRates'], def.tariffs.customRates),
      meterCostUah: clampNum(rawT['meterCostUah'], def.tariffs.meterCostUah, 0, 100_000),
      veteranDiscountUah: clampNum(
        rawT['veteranDiscountUah'],
        def.tariffs.veteranDiscountUah,
        0,
        50_000,
      ),
      billInputMode: pickEnum(
        rawT['billInputMode'],
        ['simple', 'zones'] as const,
        def.tariffs.billInputMode ?? 'simple',
      ),
      nightSharePct:
        rawT['nightSharePct'] === 25 || rawT['nightSharePct'] === 40 || rawT['nightSharePct'] === 55
          ? rawT['nightSharePct']
          : (def.tariffs.nightSharePct ?? 40),
      heatingThresholdMode: pickEnum<HeatingThresholdMode>(
        rawT['heatingThresholdMode'],
        ['marginal', 'cliff'] as const,
        def.tariffs.heatingThresholdMode ?? 'marginal',
      ),
      scenarioRateUah:
        typeof rawT['scenarioRateUah'] === 'number' && Number.isFinite(rawT['scenarioRateUah'])
          ? clampNum(rawT['scenarioRateUah'], 4.32, 0.5, 25)
          : null,
      synergy: {
        stationPriceUah: clampNum(
          rawSyn['stationPriceUah'],
          def.tariffs.synergy.stationPriceUah,
          500,
          1_000_000,
        ),
        ratedCycles: clampNum(
          rawSyn['ratedCycles'],
          def.tariffs.synergy.ratedCycles,
          100,
          20_000,
        ),
        avgSoh: clampNum(rawSyn['avgSoh'], def.tariffs.synergy.avgSoh, 0.5, 1.0),
      },
    },
    resources: {
      storageStartSocPct: clampNum(
        rawR['storageStartSocPct'],
        def.resources.storageStartSocPct,
        10,
        100,
      ),
      storageSelfDischargePerMo: clampNum(
        rawR['storageSelfDischargePerMo'],
        def.resources.storageSelfDischargePerMo,
        0.1,
        20,
      ),
      storageStartDateIso: pickIsoDate(
        rawR['storageStartDateIso'],
        def.resources.storageStartDateIso,
      ),
      waterPreset: pickEnum(
        rawR['waterPreset'],
        ['kmu_261', 'household_min'] as const,
        def.resources.waterPreset,
      ),
      waterViewMode: pickEnum(
        rawR['waterViewMode'],
        ['drinking', 'drinking_cooking', 'full_emergency'] as const,
        def.resources.waterViewMode,
      ),
      adults: Math.floor(clampNum(rawR['adults'], def.resources.adults, 0, 50)),
      childrenAndNursing: Math.floor(
        clampNum(rawR['childrenAndNursing'], def.resources.childrenAndNursing, 0, 50),
      ),
      ambientTempC: clampNum(
        rawR['ambientTempC'],
        def.resources.ambientTempC,
        STATE_BOUNDS.ambientTempC[0],
        STATE_BOUNDS.ambientTempC[1],
      ),
      sealedBottledL: clampNum(rawR['sealedBottledL'], def.resources.sealedBottledL, 0, 10_000),
      tapDrinkingL: clampNum(rawR['tapDrinkingL'], def.resources.tapDrinkingL, 0, 10_000),
      tapWaterAgeHours: clampNum(
        rawR['tapWaterAgeHours'],
        def.resources.tapWaterAgeHours,
        0,
        720,
      ),
      tapWaterFilledAtMs:
        typeof rawR['tapWaterFilledAtMs'] === 'number' &&
        Number.isFinite(rawR['tapWaterFilledAtMs']) &&
        rawR['tapWaterFilledAtMs'] > 0
          ? Math.trunc(rawR['tapWaterFilledAtMs'])
          : null,
      technicalWaterL: clampNum(rawR['technicalWaterL'], def.resources.technicalWaterL, 0, 10_000),
      petsWeightKg: clampNum(rawR['petsWeightKg'], def.resources.petsWeightKg ?? 0, 0, 200),
    },
    v2: {
      fuelType: pickEnum(rawV2['fuelType'], ['E10', 'E0_A98', 'DIESEL'] as const, def.v2.fuelType),
      fuelStorageDateIso: pickIsoDate(rawV2['fuelStorageDateIso'], def.v2.fuelStorageDateIso),
      fuelLiters: clampNum(rawV2['fuelLiters'], def.v2.fuelLiters, 0, 500),
      genEngineHours: clampNum(rawV2['genEngineHours'], def.v2.genEngineHours, 0, 10_000),
      genLastOilHours: clampNum(rawV2['genLastOilHours'], def.v2.genLastOilHours, 0, 10_000),
      genOilIntervalHours: clampNum(
        rawV2['genOilIntervalHours'],
        def.v2.genOilIntervalHours,
        10,
        500,
      ),
      abstractOffSlots,
      fifoItems,
      fridgeElapsedHours: clampNum(rawV2['fridgeElapsedHours'], def.v2.fridgeElapsedHours, 0, 120),
      fridgeDoorOpened: pickBool(rawV2['fridgeDoorOpened'], def.v2.fridgeDoorOpened),
      fridgeFreezerLoad: pickEnum(
        rawV2['fridgeFreezerLoad'],
        ['full', 'half'] as const,
        def.v2.fridgeFreezerLoad,
      ),
      fridgeAbove4CHours: clampNum(rawV2['fridgeAbove4CHours'], def.v2.fridgeAbove4CHours, 0, 48),
      roomBuildingType: pickEnum(
        rawV2['roomBuildingType'],
        ['panel_uninsulated', 'brick_standard', 'modern_insulated'] as const,
        def.v2.roomBuildingType,
      ),
      roomIndoorTempC: clampNum(rawV2['roomIndoorTempC'], def.v2.roomIndoorTempC, 0, 35),
      roomOutdoorTempC: clampNum(rawV2['roomOutdoorTempC'], def.v2.roomOutdoorTempC, -35, 25),
      roomPeopleCount: Math.round(
        clampNum(rawV2['roomPeopleCount'], def.v2.roomPeopleCount, 0, 10),
      ),
      roomCorner: pickBool(rawV2['roomCorner'], def.v2.roomCorner),
      solarEnabled: pickBool(rawV2['solarEnabled'], def.v2.solarEnabled),
      solarRatedW: clampNum(rawV2['solarRatedW'], def.v2.solarRatedW, 0, 2000),
      solarSeason: pickEnum(
        rawV2['solarSeason'],
        ['winter', 'shoulder', 'summer'] as const,
        def.v2.solarSeason,
      ),
      solarCloudCover: pickEnum(
        rawV2['solarCloudCover'],
        ['clear', 'partly_cloudy', 'overcast'] as const,
        def.v2.solarCloudCover,
      ),
      solarSunHoursWindow: clampNum(
        rawV2['solarSunHoursWindow'],
        def.v2.solarSunHoursWindow,
        0.5,
        12,
      ),
      osbbShare: isRecord(rawV2['osbbShare'])
        ? {
            mode: pickEnum(rawV2['osbbShare']['mode'], ['area', 'equal'] as const, 'area'),
            equipUah: clampNum(rawV2['osbbShare']['equipUah'], 600_000, 0, 100_000_000),
            ancillaryUah: clampNum(rawV2['osbbShare']['ancillaryUah'], 60_000, 0, 100_000_000),
            grantMode: pickEnum(rawV2['osbbShare']['grantMode'], ['percent', 'fixed'] as const, 'fixed'),
            grantValue: clampNum(rawV2['osbbShare']['grantValue'], 200_000, 0, 100_000_000),
            grantDeliveryMode: pickEnum<OsbbGrantDeliveryMode>(
              rawV2['osbbShare']['grantDeliveryMode'],
              ['upfront', 'post_credit_compensation'] as const,
              'upfront',
            ),
            reserveMode: pickEnum(rawV2['osbbShare']['reserveMode'], ['additive', 'grossup'] as const, 'additive'),
            reservePct: clampNum(rawV2['osbbShare']['reservePct'], 10, 0, 50),
            residentialAreaM2: clampNum(rawV2['osbbShare']['residentialAreaM2'], 5840, 0, 1_000_000),
            commercialAreaM2: clampNum(rawV2['osbbShare']['commercialAreaM2'], 0, 0, 1_000_000),
            commercialCoeff: clampNum(rawV2['osbbShare']['commercialCoeff'], 1, 0, 5),
            unitsCount: Math.floor(clampNum(rawV2['osbbShare']['unitsCount'], 100, 0, 10_000)),
            roundToWholeUah: pickBool(rawV2['osbbShare']['roundToWholeUah'], false),
            customFlatM2: clampNum(rawV2['osbbShare']['customFlatM2'], 60, 1, 2_000),
          }
        : def.v2.osbbShare,
      osbbGen: isRecord(rawV2['osbbGen'])
        ? {
            engineHours: clampNum(rawV2['osbbGen']['engineHours'], 120, 0, 100_000),
            fuelInputMode: pickEnum<OsbbFuelInputMode>(
              rawV2['osbbGen']['fuelInputMode'],
              ['total_liters', 'liters_per_hour'] as const,
              'total_liters',
            ),
            totalLiters: clampNum(rawV2['osbbGen']['totalLiters'], 696, 0, 100_000),
            litersPerHour: clampNum(rawV2['osbbGen']['litersPerHour'], 5.8, 0, 500),
            fuelPriceUahPerL: clampNum(rawV2['osbbGen']['fuelPriceUahPerL'], 95, 0, 500),
            maintMode: pickEnum<OsbbMaintMode>(
              rawV2['osbbGen']['maintMode'],
              ['actual', 'accrual'] as const,
              'actual',
            ),
            actualMaintUah: clampNum(rawV2['osbbGen']['actualMaintUah'], 7500, 0, 1_000_000),
            serviceCostUah: clampNum(rawV2['osbbGen']['serviceCostUah'], 10_000, 0, 1_000_000),
            serviceIntervalH: clampNum(rawV2['osbbGen']['serviceIntervalH'], 250, 1, 10_000),
            deliveryUah: clampNum(rawV2['osbbGen']['deliveryUah'], 2500, 0, 1_000_000),
            includeCapex: pickBool(rawV2['osbbGen']['includeCapex'], false),
            genPriceUah: clampNum(rawV2['osbbGen']['genPriceUah'], 500_000, 0, 50_000_000),
            genLifespanH: clampNum(rawV2['osbbGen']['genLifespanH'], 10_000, 100, 100_000),
            mode: pickEnum(rawV2['osbbGen']['mode'], ['area', 'equal'] as const, 'area'),
            effectiveAreaM2: clampNum(rawV2['osbbGen']['effectiveAreaM2'], 5840, 0, 1_000_000),
            unitsCount: Math.floor(clampNum(rawV2['osbbGen']['unitsCount'], 100, 1, 10_000)),
          }
        : def.v2.osbbGen,
      osbbSite: isRecord(rawV2['osbbSite'])
        ? {
            groupTotalLiters: clampNum(rawV2['osbbSite']['groupTotalLiters'], 60, 0, 500),
            spacingBetweenGensM: clampNum(rawV2['osbbSite']['spacingBetweenGensM'], 1.5, 0, 20),
            distanceToWindowsDoorsM: clampNum(rawV2['osbbSite']['distanceToWindowsDoorsM'], 12, 0, 50),
            distanceToGarageStoreM: clampNum(rawV2['osbbSite']['distanceToGarageStoreM'], 8, 0, 50),
            garageFuelL: clampNum(rawV2['osbbSite']['garageFuelL'], 30, 0, 500),
            garageOilKg: clampNum(rawV2['osbbSite']['garageOilKg'], 5, 0, 100),
            dayDbA: clampNum(rawV2['osbbSite']['dayDbA'], 38, 20, 110),
            nightDbA: clampNum(rawV2['osbbSite']['nightDbA'], 28, 20, 110),
          }
        : def.v2.osbbSite,
      solarVocStcV: clampNum(rawV2['solarVocStcV'], def.v2.solarVocStcV ?? 24, 5, 200),
      solarMpptMaxV: clampNum(rawV2['solarMpptMaxV'], def.v2.solarMpptMaxV ?? 50, 10, 500),
      solarColdTempC: clampNum(rawV2['solarColdTempC'], def.v2.solarColdTempC ?? -15, -40, 40),
      pdMah: clampNum(rawV2['pdMah'], def.v2.pdMah ?? 20_000, 2000, 100_000),
      pdMaxW: clampNum(rawV2['pdMaxW'], def.v2.pdMaxW ?? 65, 5, 240),
      pd20v: pickBool(rawV2['pd20v'], def.v2.pd20v ?? true),
      pd12v: pickBool(rawV2['pd12v'], def.v2.pd12v ?? true),
      pdLaptopW: clampNum(rawV2['pdLaptopW'], def.v2.pdLaptopW ?? 65, 10, 140),
      pdRouterW: clampNum(rawV2['pdRouterW'], def.v2.pdRouterW ?? 12, 3, 36),
      fridgeAmbientTempC: clampNum(rawV2['fridgeAmbientTempC'], def.v2.fridgeAmbientTempC ?? 22, 0, 50),
      genRatedKw: clampNum(rawV2['genRatedKw'], def.v2.genRatedKw ?? 3, 0.5, 30),
      genLoadPct:
        rawV2['genLoadPct'] === 25 || rawV2['genLoadPct'] === 50 || rawV2['genLoadPct'] === 75
          ? rawV2['genLoadPct']
          : (def.v2.genLoadPct ?? 50),
      genFuelPrice: clampNum(rawV2['genFuelPrice'], def.v2.genFuelPrice ?? 58, 1, 300),
      genTankLiters: clampNum(rawV2['genTankLiters'], def.v2.genTankLiters ?? 15, 1, 200),
      genGroupLiters: clampNum(rawV2['genGroupLiters'], def.v2.genGroupLiters ?? 20, 0, 500),
      hybridDirectW: clampNum(rawV2['hybridDirectW'], def.v2.hybridDirectW ?? 400, 50, 3000),
      electricStoveOnly: pickBool(rawV2['electricStoveOnly'], false),
      dewIndoorTempC: clampNum(rawV2['dewIndoorTempC'], 20, -10, 45),
      dewRhPct: clampNum(rawV2['dewRhPct'], 60, 5, 100),
      dewSurfaceTempC: clampNum(rawV2['dewSurfaceTempC'], 14, -30, 45),
      hydroTankL: clampNum(rawV2['hydroTankL'], 100, 10, 5000),
      hydroPrechargeBar: clampNum(rawV2['hydroPrechargeBar'], 1.35, 0, 8),
      hydroCutInBar: clampNum(rawV2['hydroCutInBar'], 1.5, 0.5, 8),
      hydroCutOutBar: clampNum(rawV2['hydroCutOutBar'], 3.0, 1.0, 10),
      osbbPlanner: isRecord(rawV2['osbbPlanner'])
        ? {
            heatW: clampNum(rawV2['osbbPlanner']['heatW'], 350, 0, 20_000),
            waterW: clampNum(rawV2['osbbPlanner']['waterW'], 1100, 0, 20_000),
            dutyPct: clampNum(rawV2['osbbPlanner']['dutyPct'], 25, 0, 100),
            ledW: clampNum(rawV2['osbbPlanner']['ledW'], 120, 0, 5000),
            commsW: clampNum(rawV2['osbbPlanner']['commsW'], 40, 0, 2000),
            hours: clampNum(rawV2['osbbPlanner']['hours'], 12, 1, 24),
          }
        : def.v2.osbbPlanner,
    },
  };

  return { ok: true, state };
}
