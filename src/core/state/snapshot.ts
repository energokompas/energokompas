import type { BatteryChemistry } from '../energy/types.js';
import type { WaterPreset } from '../resources/types.js';
import type { AppStateV1, FontScale, UiMode } from './schema.js';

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
 * Encodes strictly numeric, non-PII energy/water/UX configuration into a stateless `#s=` hash
 * delimited by `/` so mobile Viber/Telegram auto-linkifiers never break the URL.
 * Zero strings, addresses, dates, or query parameters are ever serialized.
 */
export function encodeSnapshotHash(state: AppStateV1): string {
  const chemIdx = Math.max(0, CHEM_LIST.indexOf(state.energy.chemistry));
  const presetIdx = Math.max(0, WATER_PRESET_LIST.indexOf(state.resources.waterPreset));
  const uiModeIdx = Math.max(0, UI_MODE_LIST.indexOf(state.uiMode));
  const fontScaleIdx = Math.max(0, FONT_SCALE_LIST.indexOf(state.fontScale));
  const parts = [
    clampNum(state.energy.capacityWh, 10, 100_000, 0),
    chemIdx,
    clampNum(state.energy.dod, 0.1, 1.0, 2),
    clampNum(state.energy.soh, 0.3, 1.0, 2),
    clampNum(state.energy.acEff, 0.5, 1.0, 2),
    clampNum(state.energy.acLoadW, 0, 20_000, 0),
    clampNum(state.energy.onHours, 0, 24, 1),
    clampNum(state.energy.offHours, 0, 24, 1),
    clampNum(state.resources.adults, 0, 20, 0),
    clampNum(state.resources.childrenAndNursing, 0, 20, 0),
    clampNum(state.resources.ambientTempC, -30, 55, 0),
    presetIdx,
    uiModeIdx,
    fontScaleIdx,
  ];
  return `#s=v1/${parts.join('/')}`;
}

/**
 * Parses either `#s=v1/...` (current `/` delimiter) or legacy `#s=v1,...` (comma delimiter)
 * into a clamped snapshot while preserving existing `baseState` fields such as `tapWaterFilledAtMs`.
 */
export function decodeSnapshotHash(hash: string, baseState: AppStateV1): AppStateV1 | null {
  if (typeof hash !== 'string') {
    return null;
  }
  let delimiter: '/' | ',' | null = null;
  if (hash.startsWith('#s=v1/')) delimiter = '/';
  else if (hash.startsWith('#s=v1,')) delimiter = ',';
  if (!delimiter) {
    return null;
  }

  const body = hash.slice('#s=v1/'.length);
  const segments = body.split(delimiter);
  if (
    (segments.length !== 12 && segments.length !== 14) ||
    segments.some((seg) => !/^-?\d+(?:\.\d+)?$/.test(seg))
  ) {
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

  return {
    ...baseState,
    uiMode,
    fontScale,
    energy: {
      ...baseState.energy,
      capacityWh: clampNum(capacityWh, 10, 100_000, 0),
      chemistry,
      dod: clampNum(dod, 0.1, 1.0, 2),
      soh: clampNum(soh, 0.3, 1.0, 2),
      acEff: clampNum(invEff, 0.5, 1.0, 2),
      acLoadW: clampNum(loadW, 0, 20_000, 0),
      onHours: clampNum(onHours, 0, 24, 1),
      offHours: clampNum(offHours, 0, 24, 1),
    },
    resources: {
      ...baseState.resources,
      adults: Math.round(clampNum(adults, 0, 20, 0)),
      childrenAndNursing: Math.round(clampNum(childrenAndNursing, 0, 20, 0)),
      ambientTempC: Math.round(clampNum(ambientTempC, -30, 55, 0)),
      waterPreset,
    },
  };
}

function sanitizePlainMessengerText(text: string): string {
  return text.replace(/~/g, '\u2248').replace(/[*_`]/g, '').trim();
}

/**
 * Formats a Zero-Markdown plain-text message for Viber / Telegram sharing with 60+ parents.
 * Strips `*`, `_`, `~` (replaced with `≈`), and backticks so messengers render clean plain text,
 * and forces `uiMode: 'simple'` + `fontScale: 'lg'` in the `#s=v1/...` state snapshot.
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
