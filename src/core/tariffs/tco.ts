/**
 * TCO Comparator (UAH per 1 kWh delivered) & CMU No. 673 / 1407 Household Energy Credit reference.
 * Pure client-side math (zero external APIs, zero brand/financial recommendations).
 */

export interface TcoComparisonInput {
  readonly gridRateUahPerKwh: number;
  readonly nightRateUahPerKwh: number;
  readonly stationPriceUah: number;
  readonly stationCapacityWh: number;
  readonly stationCycles: number;
  readonly stationDod?: number;
  readonly stationSoh?: number;
  readonly stationChargeEff?: number;
  readonly stationInvEff?: number;
  readonly inverterSetPriceUah: number;
  readonly inverterSetCapacityWh: number;
  readonly inverterSetCycles: number;
  readonly inverterSetDod?: number;
  readonly inverterSetSoh?: number;
  readonly inverterSetChargeEff?: number;
  readonly inverterSetInvEff?: number;
  readonly fuelPriceUahPerL: number;
  readonly genLitersPerHour: number;
  readonly genMaintUahPerHour: number;
  readonly genDirectLoadKw: number;
  readonly genToStationKw: number;
}

export interface TcoComparisonResult {
  readonly gridDayUahPerKwh: number;
  readonly gridNightUahPerKwh: number;
  readonly stationUahPerKwh: number;
  readonly stationDepUahPerKwh: number;
  readonly inverterSetUahPerKwh: number;
  readonly inverterSetDepUahPerKwh: number;
  readonly generatorDirectUahPerKwh: number;
  readonly hybridGenStationUahPerKwh: number;
}

export type CreditCompensationTierPct = 0 | 20 | 25 | 30;
export type CreditRatePct = 0 | 5 | 7;
export type CreditIssueCode =
  | 'AREA_OVER_300_M2'
  | 'GREEN_TARIFF_CONFLICT'
  | 'PRINCIPAL_OVER_480K';

export interface EnergyCredit673Input {
  readonly principalUah: number;
  readonly termMonths: number;
  readonly annualRatePct: CreditRatePct;
  readonly houseAreaM2: number;
  readonly noGreenTariff: boolean;
  readonly compensationTierPct: CreditCompensationTierPct;
}

export interface EnergyCredit673Result {
  readonly eligible: boolean;
  readonly issues: readonly CreditIssueCode[];
  readonly clampedPrincipalUah: number;
  readonly clampedTermMonths: number;
  readonly compensationGrantUah: number;
  readonly netPrincipalUah: number;
  readonly monthlyPaymentUah: number;
  readonly totalPaidUah: number;
}

function pos(v: number, fallback: number): number {
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

function nonNeg(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function calcBatteryWearUahPerKwh(
  priceUah: number,
  capWh: number,
  cycles: number,
  dod: number,
  soh: number,
  invEff: number,
): number {
  const usableOutKwhPerCycle = (pos(capWh, 100) / 1000) * dod * soh * invEff;
  const totalLifeKwh = Math.max(0.1, usableOutKwhPerCycle * pos(cycles, 100));
  return nonNeg(priceUah) / totalLifeKwh;
}

export function calculateTcoComparison(input: TcoComparisonInput): TcoComparisonResult {
  const gridDay = nonNeg(input.gridRateUahPerKwh);
  const gridNight = nonNeg(input.nightRateUahPerKwh);

  const stDod = input.stationDod ?? 0.9;
  const stSoh = input.stationSoh ?? 0.9;
  const stChgEff = input.stationChargeEff ?? 0.88;
  const stInvEff = input.stationInvEff ?? 0.86;
  const stRtEff = Math.max(0.3, stChgEff * stInvEff);
  const stationDep = calcBatteryWearUahPerKwh(
    input.stationPriceUah,
    input.stationCapacityWh,
    input.stationCycles,
    stDod,
    stSoh,
    stInvEff,
  );
  const stationTotal = stationDep + gridNight / stRtEff;

  const invDod = input.inverterSetDod ?? 0.9;
  const invSoh = input.inverterSetSoh ?? 0.9;
  const invChgEff = input.inverterSetChargeEff ?? 0.9;
  const invInvEff = input.inverterSetInvEff ?? 0.88;
  const invRtEff = Math.max(0.3, invChgEff * invInvEff);
  const invDep = calcBatteryWearUahPerKwh(
    input.inverterSetPriceUah,
    input.inverterSetCapacityWh,
    input.inverterSetCycles,
    invDod,
    invSoh,
    invInvEff,
  );
  const invTotal = invDep + gridNight / invRtEff;

  const genHourCost =
    nonNeg(input.fuelPriceUahPerL) * nonNeg(input.genLitersPerHour) +
    nonNeg(input.genMaintUahPerHour);
  const genDirect = genHourCost / Math.max(0.1, nonNeg(input.genDirectLoadKw));

  // Hybrid: generator supplies station charger at genToStationKw; delivered AC kWh after round-trip
  const hybridDeliveredKwhPerGenHour = Math.max(0.1, nonNeg(input.genToStationKw) * stRtEff);
  const hybridTotal = genHourCost / hybridDeliveredKwhPerGenHour + stationDep;

  return {
    gridDayUahPerKwh: gridDay,
    gridNightUahPerKwh: gridNight,
    stationUahPerKwh: stationTotal,
    stationDepUahPerKwh: stationDep,
    inverterSetUahPerKwh: invTotal,
    inverterSetDepUahPerKwh: invDep,
    generatorDirectUahPerKwh: genDirect,
    hybridGenStationUahPerKwh: hybridTotal,
  };
}

export function evaluateEnergyCredit673(input: EnergyCredit673Input): EnergyCredit673Result {
  const issues: CreditIssueCode[] = [];
  const rawPrincipal = nonNeg(input.principalUah);
  if (rawPrincipal > 480_000) issues.push('PRINCIPAL_OVER_480K');
  if (nonNeg(input.houseAreaM2) > 300) issues.push('AREA_OVER_300_M2');
  if (!input.noGreenTariff) issues.push('GREEN_TARIFF_CONFLICT');

  const clampedPrincipalUah = Math.min(480_000, Math.max(10_000, rawPrincipal));
  const clampedTermMonths = Math.min(120, Math.max(1, Math.round(pos(input.termMonths, 60))));
  const compensationGrantUah = Math.round(
    clampedPrincipalUah * (input.compensationTierPct / 100),
  );
  const netPrincipalUah = Math.max(0, clampedPrincipalUah - compensationGrantUah);

  let monthlyPaymentUah: number;
  if (input.annualRatePct <= 0) {
    monthlyPaymentUah = netPrincipalUah / clampedTermMonths;
  } else {
    const r = input.annualRatePct / 100 / 12;
    const denom = 1 - Math.pow(1 + r, -clampedTermMonths);
    monthlyPaymentUah = denom > 0 ? (netPrincipalUah * r) / denom : netPrincipalUah / clampedTermMonths;
  }

  return {
    eligible: issues.length === 0,
    issues,
    clampedPrincipalUah,
    clampedTermMonths,
    compensationGrantUah,
    netPrincipalUah,
    monthlyPaymentUah,
    totalPaidUah: monthlyPaymentUah * clampedTermMonths,
  };
}
