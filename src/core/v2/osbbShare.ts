export type OsbbShareMode = 'area' | 'equal';
export type OsbbGrantMode = 'percent' | 'fixed';
export type OsbbReserveMode = 'additive' | 'grossup';

export interface OsbbShareInput {
  readonly mode: OsbbShareMode;
  readonly equipUah: number;
  readonly ancillaryUah: number;
  readonly grantMode: OsbbGrantMode;
  readonly grantValue: number;
  readonly reserveMode: OsbbReserveMode;
  readonly reservePct: number;
  readonly residentialAreaM2: number;
  readonly commercialAreaM2: number;
  readonly commercialCoeff: number;
  readonly unitsCount: number;
  readonly roundToWholeUah: boolean;
  readonly customFlatM2: number;
}

export interface OsbbShareSuccess {
  readonly valid: true;
  readonly mode: OsbbShareMode;
  readonly equipKop: number;
  readonly ancillaryKop: number;
  readonly grantKop: number;
  readonly netBaseKop: number;
  readonly reservePctApplied: number;
  readonly reserveKop: number;
  readonly targetKop: number;
  readonly totalAreaM2: number;
  readonly effectiveAreaM2: number;
  readonly rateResKop: number;
  readonly rateComKop: number;
  readonly perUnitKop: number;
  readonly collectedKop: number;
  readonly surplusKop: number;
  readonly share36Kop: number;
  readonly share54Kop: number;
  readonly share72Kop: number;
  readonly shareCustomKop: number;
}

export type OsbbShareResult =
  | OsbbShareSuccess
  | { readonly valid: false; readonly error: 'INVALID_AREA' | 'INVALID_UNITS' };

function clampFinite(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function ceilIntDiv(num: number, den: number): number {
  if (num <= 0) return 0;
  return Math.floor((num + den - 1) / den);
}

/**
 * Pure integer-kopiyka calculator for OSBB apartment & commercial shares (Art. 20 & 21 Law on OSBB).
 * Guarantees zero collection shortfall (collectedKop >= targetKop) via ceiling arithmetic.
 */
export function calcOsbbShare(input: OsbbShareInput): OsbbShareResult {
  const equipUah = clampFinite(input.equipUah, 0, 100_000_000);
  const ancillaryUah = clampFinite(input.ancillaryUah, 0, 100_000_000);
  const equipKop = Math.round(equipUah * 100);
  const ancillaryKop = Math.round(ancillaryUah * 100);

  let grantKop = 0;
  if (input.grantMode === 'percent') {
    const pct = clampFinite(input.grantValue, 0, 100);
    grantKop = Math.floor((equipKop * pct) / 100);
  } else {
    const fixedKop = Math.round(clampFinite(input.grantValue, 0, 100_000_000) * 100);
    grantKop = Math.min(equipKop, fixedKop);
  }

  const netBaseKop = Math.max(0, equipKop - grantKop) + ancillaryKop;
  const reservePctApplied = clampFinite(input.reservePct, 0, 50);

  let targetKop: number;
  let reserveKop: number;
  if (input.reserveMode === 'grossup') {
    if (reservePctApplied <= 0) {
      targetKop = netBaseKop;
      reserveKop = 0;
    } else {
      // Exact gross-up in integer math using basis points to avoid float precision drift
      const remBps = Math.round((100 - reservePctApplied) * 100);
      targetKop = ceilIntDiv(netBaseKop * 10_000, remBps);
      reserveKop = targetKop - netBaseKop;
    }
  } else {
    const resBps = Math.round(reservePctApplied * 100);
    reserveKop = ceilIntDiv(netBaseKop * resBps, 10_000);
    targetKop = netBaseKop + reserveKop;
  }

  const resM2 = clampFinite(input.residentialAreaM2, 0, 1_000_000);
  const comM2 = clampFinite(input.commercialAreaM2, 0, 1_000_000);
  const k = clampFinite(input.commercialCoeff, 0, 5);
  const unitsCount = Math.floor(clampFinite(input.unitsCount, 0, 10_000));
  const customM2 = clampFinite(input.customFlatM2, 1, 2_000);

  const resCent = Math.round(resM2 * 100);
  const comCent = Math.round(comM2 * 100);
  const kCent = Math.round(k * 100);
  const weightedComCent = Math.round((comCent * kCent) / 100);
  const effCent = resCent + weightedComCent;
  const totalAreaM2 = (resCent + comCent) / 100;
  const effectiveAreaM2 = effCent / 100;

  if (input.mode === 'equal') {
    if (unitsCount <= 0) {
      return { valid: false, error: 'INVALID_UNITS' };
    }
    let perUnitKop = targetKop === 0 ? 0 : ceilIntDiv(targetKop, unitsCount);
    if (input.roundToWholeUah && perUnitKop > 0) {
      perUnitKop = ceilIntDiv(perUnitKop, 100) * 100;
    }
    const collectedKop = perUnitKop * unitsCount;
    return {
      valid: true,
      mode: 'equal',
      equipKop,
      ancillaryKop,
      grantKop,
      netBaseKop,
      reservePctApplied,
      reserveKop,
      targetKop,
      totalAreaM2,
      effectiveAreaM2,
      rateResKop: 0,
      rateComKop: 0,
      perUnitKop,
      collectedKop,
      surplusKop: collectedKop - targetKop,
      share36Kop: perUnitKop,
      share54Kop: perUnitKop,
      share72Kop: perUnitKop,
      shareCustomKop: perUnitKop,
    };
  }

  if (resCent + comCent <= 0 || effCent <= 0) {
    return { valid: false, error: 'INVALID_AREA' };
  }

  let rateResKop = targetKop === 0 ? 0 : ceilIntDiv(targetKop * 100, effCent);
  if (input.roundToWholeUah && rateResKop > 0) {
    rateResKop = ceilIntDiv(rateResKop, 100) * 100;
  }

  const calcRatesAndTotal = (resRate: number) => {
    const comRate = kCent === 0 ? 0 : ceilIntDiv(resRate * kCent, 100);
    const col = Math.floor((resRate * resCent) / 100) + Math.floor((comRate * comCent) / 100);
    return { comRate, col };
  };

  let { comRate: rateComKop, col: collectedKop } = calcRatesAndTotal(rateResKop);
  // Step 1 kop upward only if sub-cent commercial rounding caused a shortfall vs targetKop
  while (collectedKop < targetKop) {
    rateResKop += input.roundToWholeUah ? 100 : 1;
    const next = calcRatesAndTotal(rateResKop);
    rateComKop = next.comRate;
    collectedKop = next.col;
  }

  const flatCharge = (m2: number) => Math.round((rateResKop * Math.round(m2 * 100)) / 100);

  return {
    valid: true,
    mode: 'area',
    equipKop,
    ancillaryKop,
    grantKop,
    netBaseKop,
    reservePctApplied,
    reserveKop,
    targetKop,
    totalAreaM2,
    effectiveAreaM2,
    rateResKop,
    rateComKop,
    perUnitKop: 0,
    collectedKop,
    surplusKop: collectedKop - targetKop,
    share36Kop: flatCharge(36),
    share54Kop: flatCharge(54),
    share72Kop: flatCharge(72),
    shareCustomKop: flatCharge(customM2),
  };
}
