/**
 * Pure ISO 13788 hygrothermal dew point & surface mold-risk estimator using
 * Alduchov-Eskridge (1996) Magnus constants (a = 17.625, b = 243.04 °C).
 */

export interface DewPointInput {
  readonly indoorTempC: number;
  readonly relativeHumidityPct: number;
  readonly surfaceTempC: number;
}

export type MoldRiskStatus = 'SAFE' | 'CAUTION' | 'MOLD_RISK' | 'CONDENSATION';

export interface DewPointResult {
  readonly indoorTempC: number;
  readonly relativeHumidityPct: number;
  readonly surfaceTempC: number;
  readonly dewPointC: number;
  readonly surfaceRhPct: number;
  readonly marginAboveDewPointC: number;
  readonly status: MoldRiskStatus;
}

const MAGNUS_A = 17.625;
const MAGNUS_B = 243.04;

function clamp(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function calculateDewPointAndMoldRisk(input: DewPointInput): DewPointResult {
  const indoorTempC = clamp(input.indoorTempC, -10, 45, 20);
  const relativeHumidityPct = clamp(input.relativeHumidityPct, 5, 100, 50);
  const surfaceTempC = clamp(input.surfaceTempC, -30, 45, 15);

  const satExponentIn = (MAGNUS_A * indoorTempC) / (MAGNUS_B + indoorTempC);
  const gamma = Math.log(relativeHumidityPct / 100) + satExponentIn;
  const dewPointC = (MAGNUS_B * gamma) / (MAGNUS_A - gamma);

  const satExponentSurf = (MAGNUS_A * surfaceTempC) / (MAGNUS_B + surfaceTempC);
  const rawSurfaceRh = relativeHumidityPct * Math.exp(satExponentIn - satExponentSurf);
  const surfaceRhPct =
    surfaceTempC <= dewPointC ? 100 : Math.min(100, Math.max(0, rawSurfaceRh));

  let status: MoldRiskStatus = 'SAFE';
  if (surfaceTempC <= dewPointC || surfaceRhPct >= 99.5) {
    status = 'CONDENSATION';
  } else if (surfaceRhPct >= 80) {
    status = 'MOLD_RISK';
  } else if (surfaceRhPct >= 75) {
    status = 'CAUTION';
  }

  return {
    indoorTempC,
    relativeHumidityPct,
    surfaceTempC,
    dewPointC,
    surfaceRhPct,
    marginAboveDewPointC: surfaceTempC - dewPointC,
    status,
  };
}
