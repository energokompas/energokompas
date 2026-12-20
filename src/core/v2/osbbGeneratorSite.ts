/**
 * Deterministic compliance validator for OSBB generator placement & acoustic limits:
 * - MIA Order No. 67 (27.01.2026): group capacity <= 100 L, spacing >= 1.0 m, distance to windows/doors
 * - MIA Order No. 1417: detached garage/outbuilding fuel storage <= 40 L + <= 10 kg oil at >= 7 m
 * - MOH (МОЗ) Order No. 463: sanitary noise limits (40/30 dBA indoor day/night, 55/45 dBA yard)
 */

export interface OsbbGeneratorSiteInput {
  readonly groupTotalLiters: number;
  readonly spacingBetweenGensM: number;
  readonly distanceToWindowsDoorsM: number;
  readonly distanceToGarageStoreM: number;
  readonly garageFuelL: number;
  readonly garageOilKg: number;
  readonly dayDbA: number;
  readonly nightDbA: number;
}

export type WindowDistStatus = 'OK' | 'CHECK_TANK_OR_WALL' | 'VIOLATION';

export interface OsbbGeneratorSiteResult {
  readonly groupLimitExceeded: boolean;
  readonly spacingViolation: boolean;
  readonly windowDistStatus: WindowDistStatus;
  readonly garageDistViolation: boolean;
  readonly garageFuelViolation: boolean;
  readonly garageOilViolation: boolean;
  readonly dayNoiseViolation: boolean;
  readonly nightNoiseViolation: boolean;
  readonly overallOk: boolean;
}

function nonNeg(val: number): number {
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function validateOsbbGeneratorSite(
  input: OsbbGeneratorSiteInput,
): OsbbGeneratorSiteResult {
  const groupTotalLiters = nonNeg(input.groupTotalLiters);
  const spacingBetweenGensM = nonNeg(input.spacingBetweenGensM);
  const distanceToWindowsDoorsM = nonNeg(input.distanceToWindowsDoorsM);
  const distanceToGarageStoreM = nonNeg(input.distanceToGarageStoreM);
  const garageFuelL = nonNeg(input.garageFuelL);
  const garageOilKg = nonNeg(input.garageOilKg);
  const dayDbA = nonNeg(input.dayDbA);
  const nightDbA = nonNeg(input.nightDbA);

  const groupLimitExceeded = groupTotalLiters > 100;
  const spacingViolation = spacingBetweenGensM < 1.0;

  let windowDistStatus: WindowDistStatus = 'OK';
  if (distanceToWindowsDoorsM < 6) {
    windowDistStatus = 'VIOLATION';
  } else if (distanceToWindowsDoorsM < 12) {
    windowDistStatus = 'CHECK_TANK_OR_WALL';
  }

  const garageDistViolation = garageFuelL > 0 && distanceToGarageStoreM < 7;
  const garageFuelViolation = garageFuelL > 40;
  const garageOilViolation = garageOilKg > 10;

  // MOH Order No. 463 residential apartment thresholds (40 dBA day / 30 dBA night)
  const dayNoiseViolation = dayDbA > 40;
  const nightNoiseViolation = nightDbA > 30;

  const overallOk =
    !groupLimitExceeded &&
    !spacingViolation &&
    windowDistStatus !== 'VIOLATION' &&
    !garageDistViolation &&
    !garageFuelViolation &&
    !garageOilViolation &&
    !dayNoiseViolation &&
    !nightNoiseViolation;

  return {
    groupLimitExceeded,
    spacingViolation,
    windowDistStatus,
    garageDistViolation,
    garageFuelViolation,
    garageOilViolation,
    dayNoiseViolation,
    nightNoiseViolation,
    overallOk,
  };
}
