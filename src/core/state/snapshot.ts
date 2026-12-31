import type { BatteryChemistry } from '../energy/types.js';
import type { WaterPreset } from '../resources/types.js';
import { STATE_BOUNDS, type AppStateV1, type FontScale, type UiMode } from './schema.js';

const CHEM_LIST: readonly BatteryChemistry[] = ['LiFePO4', 'NMC', 'AGM'];
const WATER_PRESET_LIST: readonly WaterPreset[] = ['kmu_261', 'household_min'];
const UI_MODE_LIST: readonly UiMode[] = ['simple', 'expert'];
const FONT_SCALE_LIST: readonly FontScale[] = ['normal', 'lg'];

function clampNum(val: number, min: number, max: number, decimals = 2): number {
  if (!Number.isFinite(val)) return min;
  const clamped = Math.min(max, Math.max(min, val));
  const factor = 10 ** decimals;
  return Math.round(clamped * factor) / factor;
}

/**
 * Encodes strictly numeric, non-PII energy/water/UX configuration into a stateless `#s=v2/...` hash
 * delimited by `/` so mobile Viber/Telegram auto-linkifiers never break the URL.
 * Zero strings, addresses, dates, or query parameters are ever serialized.
 */
export function encodeSnapshotHash(state: AppStateV1): string {
  const chemIdx = Math.max(0, CHEM_LIST.indexOf(state.energy.chemistry));
  const presetIdx = Math.max(0, WATER_PRESET_LIST.indexOf(state.resources.waterPreset));
  const uiModeIdx = Math.max(0, UI_MODE_LIST.indexOf(state.uiMode));
  const fontScaleIdx = Math.max(0, FONT_SCALE_LIST.indexOf(state.fontScale));
  const parts = [
    clampNum(state.energy.capacityWh, STATE_BOUNDS.capacityWh[0], STATE_BOUNDS.capacityWh[1], 0),
    chemIdx,
    clampNum(state.energy.dod, STATE_BOUNDS.dod[0], STATE_BOUNDS.dod[1], 2),
    clampNum(state.energy.soh, STATE_BOUNDS.soh[0], STATE_BOUNDS.soh[1], 2),
    clampNum(state.energy.acEff, STATE_BOUNDS.acEff[0], STATE_BOUNDS.acEff[1], 2),
    clampNum(state.energy.acLoadW, STATE_BOUNDS.acLoadW[0], STATE_BOUNDS.acLoadW[1], 0),
    clampNum(state.energy.onHours, STATE_BOUNDS.onHoursSnap[0], STATE_BOUNDS.onHoursSnap[1], 1),
    clampNum(state.energy.offHours, STATE_BOUNDS.offHoursSnap[0], STATE_BOUNDS.offHoursSnap[1], 1),
    clampNum(state.resources.adults, STATE_BOUNDS.adultsSnap[0], STATE_BOUNDS.adultsSnap[1], 0),
    clampNum(
      state.resources.childrenAndNursing,
      STATE_BOUNDS.childrenSnap[0],
      STATE_BOUNDS.childrenSnap[1],
      0,
    ),
    clampNum(state.resources.ambientTempC, STATE_BOUNDS.ambientTempC[0], STATE_BOUNDS.ambientTempC[1], 0),
    presetIdx,
    uiModeIdx,
    fontScaleIdx,
    clampNum(state.energy.xponLoadW, STATE_BOUNDS.xponLoadW[0], STATE_BOUNDS.xponLoadW[1], 0),
    clampNum(state.energy.dcIdleW, STATE_BOUNDS.dcIdleW[0], STATE_BOUNDS.dcIdleW[1], 1),
    clampNum(state.resources.sealedBottledL, STATE_BOUNDS.sealedBottledL[0], STATE_BOUNDS.sealedBottledL[1], 1),
    clampNum(state.resources.tapDrinkingL, STATE_BOUNDS.tapDrinkingL[0], STATE_BOUNDS.tapDrinkingL[1], 1),
    state.v2.electricStoveOnly ? 1 : 0,
  ];
  return `#s=v2/${parts.join('/')}`;
}

/**
 * Parses `#s=v2/...` (19 fields) as well as legacy `#s=v1/...` and `#s=v1,...` (12 or 14 fields)
 * into a clamped snapshot while preserving existing `baseState` fields such as `tapWaterFilledAtMs`.
 */
export function decodeSnapshotHash(hash: string, baseState: AppStateV1): AppStateV1 | null {
  if (typeof hash !== 'string') {
    return null;
  }
  let version: 1 | 2 | null = null;
  let delimiter: '/' | ',' | null = null;
  if (hash.startsWith('#s=v2/')) {
    version = 2;
    delimiter = '/';
  } else if (hash.startsWith('#s=v1/')) {
    version = 1;
    delimiter = '/';
  } else if (hash.startsWith('#s=v1,')) {
    version = 1;
    delimiter = ',';
  }
  if (!version || !delimiter) {
    return null;
  }

  const body = hash.slice('#s=v1/'.length);
  const segments = body.split(delimiter);
  const validLength =
    version === 2
      ? segments.length === 19
      : segments.length === 12 || segments.length === 14;
  if (!validLength || segments.some((seg) => !/^-?\d+(?:\.\d+)?$/.test(seg))) {
    return null;
  }
  const rawNums = segments.map((s) => Number(s));
  if (rawNums.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const capacityWh = rawNums[0]!;
  const chemIdx = rawNums[1]!;
  const dod = rawNums[2]!;
  const soh = rawNums[3]!;
  const invEff = rawNums[4]!;
  const loadW = rawNums[5]!;
  const onHours = rawNums[6]!;
  const offHours = rawNums[7]!;
  const adults = rawNums[8]!;
  const childrenAndNursing = rawNums[9]!;
  const ambientTempC = rawNums[10]!;
  const presetIdx = rawNums[11]!;
  const uiModeIdx = rawNums[12];
  const fontScaleIdx = rawNums[13];

  const chemistry = CHEM_LIST[Math.round(chemIdx)] ?? baseState.energy.chemistry;
  const waterPreset = WATER_PRESET_LIST[Math.round(presetIdx)] ?? baseState.resources.waterPreset;
  const uiMode =
    uiModeIdx !== undefined
      ? (UI_MODE_LIST[Math.round(uiModeIdx)] ?? baseState.uiMode)
      : baseState.uiMode;
  const fontScale =
    fontScaleIdx !== undefined
      ? (FONT_SCALE_LIST[Math.round(fontScaleIdx)] ?? baseState.fontScale)
      : baseState.fontScale;

  const hasV2Fields = version === 2;
  const xponLoadW = hasV2Fields
    ? clampNum(rawNums[14]!, STATE_BOUNDS.xponLoadW[0], STATE_BOUNDS.xponLoadW[1], 0)
    : baseState.energy.xponLoadW;
  const dcIdleW = hasV2Fields
    ? clampNum(rawNums[15]!, STATE_BOUNDS.dcIdleW[0], STATE_BOUNDS.dcIdleW[1], 1)
    : baseState.energy.dcIdleW;
  const sealedBottledL = hasV2Fields
    ? clampNum(rawNums[16]!, STATE_BOUNDS.sealedBottledL[0], STATE_BOUNDS.sealedBottledL[1], 1)
    : baseState.resources.sealedBottledL;
  const tapDrinkingL = hasV2Fields
    ? clampNum(rawNums[17]!, STATE_BOUNDS.tapDrinkingL[0], STATE_BOUNDS.tapDrinkingL[1], 1)
    : baseState.resources.tapDrinkingL;
  const electricStoveOnly = hasV2Fields
    ? Math.round(rawNums[18]!) === 1
    : baseState.v2.electricStoveOnly;

  return {
    ...baseState,
    uiMode,
    fontScale,
    energy: {
      ...baseState.energy,
      capacityWh: clampNum(capacityWh, STATE_BOUNDS.capacityWh[0], STATE_BOUNDS.capacityWh[1], 0),
      chemistry,
      dod: clampNum(dod, STATE_BOUNDS.dod[0], STATE_BOUNDS.dod[1], 2),
      soh: clampNum(soh, STATE_BOUNDS.soh[0], STATE_BOUNDS.soh[1], 2),
      acEff: clampNum(invEff, STATE_BOUNDS.acEff[0], STATE_BOUNDS.acEff[1], 2),
      acLoadW: clampNum(loadW, STATE_BOUNDS.acLoadW[0], STATE_BOUNDS.acLoadW[1], 0),
      xponLoadW,
      dcIdleW,
      onHours: clampNum(onHours, STATE_BOUNDS.onHoursSnap[0], STATE_BOUNDS.onHoursSnap[1], 1),
      offHours: clampNum(offHours, STATE_BOUNDS.offHoursSnap[0], STATE_BOUNDS.offHoursSnap[1], 1),
    },
    resources: {
      ...baseState.resources,
      adults: Math.round(clampNum(adults, STATE_BOUNDS.adultsSnap[0], STATE_BOUNDS.adultsSnap[1], 0)),
      childrenAndNursing: Math.round(
        clampNum(
          childrenAndNursing,
          STATE_BOUNDS.childrenSnap[0],
          STATE_BOUNDS.childrenSnap[1],
          0,
        ),
      ),
      ambientTempC: Math.round(
        clampNum(ambientTempC, STATE_BOUNDS.ambientTempC[0], STATE_BOUNDS.ambientTempC[1], 0),
      ),
      sealedBottledL,
      tapDrinkingL,
      waterPreset,
    },
    v2: {
      ...baseState.v2,
      electricStoveOnly,
    },
  };
}

function sanitizePlainMessengerText(text: string): string {
  return text.replace(/~/g, '\u2248').replace(/[*_`]/g, '').trim();
}

/**
 * Formats a Zero-Markdown plain-text message for Viber / Telegram sharing with 60+ parents.
 * Strips `*`, `_`, `~` (replaced with `≈`), and backticks so messengers render clean plain text,
 * and forces `uiMode: 'simple'` + `fontScale: 'lg'` in the `#s=v2/...` state snapshot.
 */
export function formatParentViberMessage(params: {
  readonly state: AppStateV1;
  readonly baseUrl: string;
  readonly introText: string;
  readonly openInBrowserHint?: string;
}): string {
  const safeIntro = sanitizePlainMessengerText(params.introText);

  const parentState: AppStateV1 = {
    ...params.state,
    uiMode: 'simple',
    fontScale: 'lg',
  };

  const hash = encodeSnapshotHash(parentState);
  const cleanBase = params.baseUrl.split('#')[0]?.split('?')[0] ?? params.baseUrl;
  const lines = [safeIntro, `${cleanBase}${hash}`];
  if (params.openInBrowserHint) {
    const safeHint = sanitizePlainMessengerText(params.openInBrowserHint);
    if (safeHint.length > 0) {
      lines.push(safeHint);
    }
  }
  return lines.join('\n');
}
