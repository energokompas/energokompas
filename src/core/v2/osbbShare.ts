export type OsbbShareMode = 'area' | 'equal';
export type OsbbGrantMode = 'percent' | 'fixed';
export type OsbbGrantDeliveryMode = 'upfront' | 'post_credit_compensation';
export type OsbbReserveMode = 'additive' | 'grossup';

export interface OsbbShareInput {
  readonly mode: OsbbShareMode;
  readonly equipUah: number;
  readonly ancillaryUah: number;
  readonly grantMode: OsbbGrantMode;
  readonly grantValue: number;
  readonly grantDeliveryMode?: OsbbGrantDeliveryMode;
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
  readonly grossUpHighRisk: boolean;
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
  readonly grantDeliveryMode: OsbbGrantDeliveryMode;
  readonly upfrontTargetKop: number;
  readonly upfrontRateResKop: number;
  readonly upfrontRateComKop: number;
  readonly upfrontPerUnitKop: number;
  readonly upfrontShare36Kop: number;
  readonly upfrontShare54Kop: number;
  readonly upfrontShare72Kop: number;
  readonly upfrontShareCustomKop: number;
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
  const fullBaseKop = equipKop + ancillaryKop;
  const deliveryMode: OsbbGrantDeliveryMode = input.grantDeliveryMode ?? 'upfront';
  const reservePctApplied = clampFinite(input.reservePct, 0, 50);
  const grossUpHighRisk = input.reserveMode === 'grossup' && reservePctApplied > 25;

  const applyReserve = (baseKop: number) => {
    if (input.reserveMode === 'grossup') {
      if (reservePctApplied <= 0) return { target: baseKop, reserve: 0 };
      const remBps = Math.round((100 - reservePctApplied) * 100);
      const t = ceilIntDiv(baseKop * 10_000, remBps);
      return { target: t, reserve: t - baseKop };
    }
    const resBps = Math.round(reservePctApplied * 100);
    const r = ceilIntDiv(baseKop * resBps, 10_000);
    return { target: baseKop + r, reserve: r };
  };

  const { target: targetKop, reserve: reserveKop } = applyReserve(netBaseKop);
  const upfrontTargetKop =
    deliveryMode === 'post_credit_compensation'
      ? applyReserve(fullBaseKop).target
      : targetKop;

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
    let upfrontPerUnitKop = upfrontTargetKop === 0 ? 0 : ceilIntDiv(upfrontTargetKop, unitsCount);
    if (input.roundToWholeUah && perUnitKop > 0) {
      perUnitKop = ceilIntDiv(perUnitKop, 100) * 100;
    }
    if (input.roundToWholeUah && upfrontPerUnitKop > 0) {
      upfrontPerUnitKop = ceilIntDiv(upfrontPerUnitKop, 100) * 100;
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
      grossUpHighRisk,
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
      grantDeliveryMode: deliveryMode,
      upfrontTargetKop,
      upfrontRateResKop: 0,
      upfrontRateComKop: 0,
      upfrontPerUnitKop,
      upfrontShare36Kop: upfrontPerUnitKop,
      upfrontShare54Kop: upfrontPerUnitKop,
      upfrontShare72Kop: upfrontPerUnitKop,
      upfrontShareCustomKop: upfrontPerUnitKop,
    };
  }

  if (resCent + comCent <= 0 || effCent <= 0) {
    return { valid: false, error: 'INVALID_AREA' };
  }

  const solveRates = (tgtKop: number) => {
    let rRes = tgtKop === 0 ? 0 : ceilIntDiv(tgtKop * 100, effCent);
    if (input.roundToWholeUah && rRes > 0) {
      rRes = ceilIntDiv(rRes, 100) * 100;
    }
    let rCom = kCent === 0 ? 0 : ceilIntDiv(rRes * kCent, 100);
    let col = Math.floor((rRes * resCent) / 100) + Math.floor((rCom * comCent) / 100);
    while (col < tgtKop) {
      rRes += input.roundToWholeUah ? 100 : 1;
      rCom = kCent === 0 ? 0 : ceilIntDiv(rRes * kCent, 100);
      col = Math.floor((rRes * resCent) / 100) + Math.floor((rCom * comCent) / 100);
    }
    return { rRes, rCom, col };
  };

  const { rRes: rateResKop, rCom: rateComKop, col: collectedKop } = solveRates(targetKop);
  const { rRes: upfrontRateResKop, rCom: upfrontRateComKop } =
    deliveryMode === 'post_credit_compensation'
      ? solveRates(upfrontTargetKop)
      : { rRes: rateResKop, rCom: rateComKop };

  const flatCharge = (rate: number, m2: number) => Math.round((rate * Math.round(m2 * 100)) / 100);

  return {
    valid: true,
    mode: 'area',
    equipKop,
    ancillaryKop,
    grantKop,
    netBaseKop,
    reservePctApplied,
    grossUpHighRisk,
    reserveKop,
    targetKop,
    totalAreaM2,
    effectiveAreaM2,
    rateResKop,
    rateComKop,
    perUnitKop: 0,
    collectedKop,
    surplusKop: collectedKop - targetKop,
    share36Kop: flatCharge(rateResKop, 36),
    share54Kop: flatCharge(rateResKop, 54),
    share72Kop: flatCharge(rateResKop, 72),
    shareCustomKop: flatCharge(rateResKop, customM2),
    grantDeliveryMode: deliveryMode,
    upfrontTargetKop,
    upfrontRateResKop,
    upfrontRateComKop,
    upfrontPerUnitKop: 0,
    upfrontShare36Kop: flatCharge(upfrontRateResKop, 36),
    upfrontShare54Kop: flatCharge(upfrontRateResKop, 54),
    upfrontShare72Kop: flatCharge(upfrontRateResKop, 72),
    upfrontShareCustomKop: flatCharge(upfrontRateResKop, customM2),
  };
}
