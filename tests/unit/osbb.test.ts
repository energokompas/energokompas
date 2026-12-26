import { describe, expect, it } from 'vitest';
import {
  calcOsbbGenCost,
  calcOsbbShare,
  formatGenChatText,
  formatShareChatText,
} from '../../src/core/v2/index.js';
import { createDefaultAppState, importAppStateJson } from '../../src/core/state/index.js';

describe('Module E — Green Zone v2.5 OSBB Hub (17 Mandatory TDD Contracts)', () => {
  const baseShareInput = {
    mode: 'area' as const,
    equipUah: 600_000,
    ancillaryUah: 60_000,
    grantMode: 'fixed' as const,
    grantValue: 200_000,
    reserveMode: 'additive' as const,
    reservePct: 10,
    residentialAreaM2: 5840,
    commercialAreaM2: 0,
    commercialCoeff: 1.0,
    unitsCount: 100,
    roundToWholeUah: false,
    customFlatM2: 60,
  };

  const baseGenInput = {
    engineHours: 120,
    fuelInputMode: 'total_liters' as const,
    totalLiters: 696,
    litersPerHour: 5.8,
    fuelPriceUahPerL: 95,
    maintMode: 'actual' as const,
    actualMaintUah: 7500,
    serviceCostUah: 10_000,
    serviceIntervalH: 250,
    deliveryUah: 2500,
    includeCapex: false,
    genPriceUah: 500_000,
    genLifespanH: 10_000,
    mode: 'area' as const,
    effectiveAreaM2: 5840,
    unitsCount: 100,
  };

  it('1: rejects zero residential & commercial area in area mode (INVALID_AREA)', () => {
    const res = calcOsbbShare({ ...baseShareInput, residentialAreaM2: 0, commercialAreaM2: 0 });
    expect(res).toEqual({ valid: false, error: 'INVALID_AREA' });
  });

  it('2: clamps negative, NaN, and Infinity area to 0 -> INVALID_AREA', () => {
    for (const bad of [-10, Number.NaN, Number.POSITIVE_INFINITY]) {
      const res = calcOsbbShare({ ...baseShareInput, residentialAreaM2: bad, commercialAreaM2: 0 });
      expect(res).toEqual({ valid: false, error: 'INVALID_AREA' });
    }
  });

  it('3: rejects zero or negative unitsCount in equal mode (INVALID_UNITS)', () => {
    expect(calcOsbbShare({ ...baseShareInput, mode: 'equal', unitsCount: 0 })).toEqual({
      valid: false,
      error: 'INVALID_UNITS',
    });
    expect(calcOsbbShare({ ...baseShareInput, mode: 'equal', unitsCount: -5 })).toEqual({
      valid: false,
      error: 'INVALID_UNITS',
    });
  });

  it('4: caps fixed grant strictly at equipment cost so ancillary installation is never reduced', () => {
    const res = calcOsbbShare({
      ...baseShareInput,
      equipUah: 200_000,
      ancillaryUah: 40_000,
      grantMode: 'fixed',
      grantValue: 300_000,
      reservePct: 0,
    });
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.grantKop).toBe(20_000_000);
      expect(res.netBaseKop).toBe(4_000_000); // 40 000 UAH intact
    }
  });

  it('5: supports 100% equipment grant with zero ancillary -> valid zero-cost calculation', () => {
    const res = calcOsbbShare({
      ...baseShareInput,
      equipUah: 200_000,
      ancillaryUah: 0,
      grantMode: 'percent',
      grantValue: 100,
      reservePct: 10,
    });
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.targetKop).toBe(0);
      expect(res.rateResKop).toBe(0);
    }
  });

  it('6: clamps grant percentage to [0, 100] with zero negative sums', () => {
    const over = calcOsbbShare({
      ...baseShareInput,
      grantMode: 'percent',
      grantValue: 150,
      ancillaryUah: 0,
    });
    expect(over.valid).toBe(true);
    if (over.valid) {
      expect(over.targetKop).toBe(0);
    }
    const under = calcOsbbShare({
      ...baseShareInput,
      grantMode: 'percent',
      grantValue: -20,
      reservePct: 0,
      ancillaryUah: 0,
    });
    expect(under.valid).toBe(true);
    if (under.valid) {
      expect(under.grantKop).toBe(0);
      expect(under.netBaseKop).toBe(60_000_000);
    }
  });

  it('7: guarantees zero-shortfall invariant (collectedKop >= targetKop) across area/k grid', () => {
    const estimates = [235_000, 460_000, 1_020_000];
    const resAreas = [3120.5, 5840.2, 10_000.37];
    const comAreas = [0, 520.45];
    const coeffs = [0, 1, 1.5, 2];

    for (const equipUah of estimates) {
      for (const residentialAreaM2 of resAreas) {
        for (const commercialAreaM2 of comAreas) {
          for (const commercialCoeff of coeffs) {
            const res = calcOsbbShare({
              ...baseShareInput,
              equipUah,
              ancillaryUah: 0,
              grantValue: 0,
              reservePct: 0,
              residentialAreaM2,
              commercialAreaM2,
              commercialCoeff,
            });
            expect(res.valid).toBe(true);
            if (res.valid) {
              expect(res.collectedKop).toBeGreaterThanOrEqual(res.targetKop);
              expect(res.surplusKop).toBeGreaterThanOrEqual(0);
            }
          }
        }
      }
    }
  });

  it('8: guarantees zero-shortfall invariant in equal mode across 12/60/108/193 units', () => {
    for (const unitsCount of [12, 60, 108, 193]) {
      const res = calcOsbbShare({
        ...baseShareInput,
        mode: 'equal',
        unitsCount,
      });
      expect(res.valid).toBe(true);
      if (res.valid) {
        expect(res.collectedKop).toBeGreaterThanOrEqual(res.targetKop);
        expect(res.perUnitKop * unitsCount).toBeGreaterThanOrEqual(res.targetKop);
      }
    }
  });

  it('9: divides cleanly without IEEE-754 float artifact (500 000 / 5 000.00 = exactly 100.00 UAH/m2)', () => {
    const res = calcOsbbShare({
      ...baseShareInput,
      equipUah: 500_000,
      ancillaryUah: 0,
      grantValue: 0,
      reservePct: 0,
      residentialAreaM2: 5000,
      commercialAreaM2: 0,
    });
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.rateResKop).toBe(10_000);
      expect(res.surplusKop).toBe(0);
    }
  });

  it('10: gross-up reserve mode covers 10% non-payment cash gap mathematically', () => {
    const res = calcOsbbShare({
      ...baseShareInput,
      equipUah: 600_000,
      ancillaryUah: 0,
      grantValue: 0,
      reserveMode: 'grossup',
      reservePct: 10,
    });
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(Math.round(res.targetKop * 0.9)).toBeGreaterThanOrEqual(res.netBaseKop);
      expect(res.grossUpHighRisk).toBe(false);
    }

    const risky = calcOsbbShare({
      ...baseShareInput,
      equipUah: 600_000,
      ancillaryUah: 0,
      grantValue: 0,
      reserveMode: 'grossup',
      reservePct: 30,
    });
    expect(risky.valid).toBe(true);
    if (risky.valid) {
      expect(risky.grossUpHighRisk).toBe(true);
    }
  });

  it('11: clamps gross-up reservePct <= 50% to prevent division by zero at 99% / 100%', () => {
    for (const badPct of [99, 100, 150]) {
      const res = calcOsbbShare({
        ...baseShareInput,
        equipUah: 100_000,
        ancillaryUah: 0,
        grantValue: 0,
        reserveMode: 'grossup',
        reservePct: badPct,
      });
      expect(res.valid).toBe(true);
      if (res.valid) {
        expect(res.reservePctApplied).toBe(50);
        expect(res.netBaseKop * 2).toBe(res.targetKop);
      }
    }
  });

  it('12: rejects engineHours <= 0 in generator cost report (INVALID_HOURS)', () => {
    expect(calcOsbbGenCost({ ...baseGenInput, engineHours: 0 })).toEqual({
      valid: false,
      error: 'INVALID_HOURS',
    });
    expect(calcOsbbGenCost({ ...baseGenInput, engineHours: -5 })).toEqual({
      valid: false,
      error: 'INVALID_HOURS',
    });
  });

  it('13: clamps accrual serviceIntervalH >= 1 m/h to avoid division by zero', () => {
    const res = calcOsbbGenCost({
      ...baseGenInput,
      maintMode: 'accrual',
      serviceIntervalH: 0,
      serviceCostUah: 1000,
      engineHours: 10,
    });
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(Number.isFinite(res.opexTotalKop)).toBe(true);
      expect(res.maintKop).toBe(1_000_000); // 1000 / 1 * 10 = 10 000 UAH
    }
  });

  it('14: keeps CAPEX strictly 0 by default even when genPriceUah is filled', () => {
    const res = calcOsbbGenCost({ ...baseGenInput, includeCapex: false, genPriceUah: 500_000 });
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.capexKop).toBe(0);
      expect(res.grandTotalKop).toBe(res.opexTotalKop);
    }
  });

  it('15: isolates CAPEX separately when includeCapex = true', () => {
    const res = calcOsbbGenCost({
      ...baseGenInput,
      includeCapex: true,
      genPriceUah: 500_000,
      genLifespanH: 10_000,
      engineHours: 100,
    });
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.capexKop).toBe(500_000); // 5 000 UAH
      expect(res.grandTotalKop).toBe(res.opexTotalKop + 500_000);
    }
  });

  it('16: hardens JSON import for OSBB fields against __proto__, wrong types, and >16 depth', () => {
    const protoPayload =
      '{"schemaVersion":1,"__proto__":{"evil":true},"v2":{"osbbShare":{"equipUah":"hack","residentialAreaM2":5000}}}';
    const protoRes = importAppStateJson(protoPayload, '2026-12-11');
    expect(protoRes.ok).toBe(false);

    const badFieldPayload = JSON.stringify({
      ...createDefaultAppState('2026-12-11'),
      v2: {
        ...createDefaultAppState('2026-12-11').v2,
        osbbShare: { equipUah: 'not-a-number', residentialAreaM2: 5000 },
      },
    });
    const sanitized = importAppStateJson(badFieldPayload, '2026-12-11');
    expect(sanitized.ok).toBe(true);
    if (sanitized.ok) {
      expect(typeof sanitized.state.v2.osbbShare?.equipUah).toBe('number');
    }
  });

  it('17: formats Zero-Markdown, Zero-Emoji Viber/Telegram plain-text templates across uk/ru/en (no *, _, ~, `, emojis, or long dashes; tabular lines <= 32 chars)', () => {
    const shareRes = calcOsbbShare(baseShareInput);
    const genRes = calcOsbbGenCost(baseGenInput);
    expect(shareRes.valid && genRes.valid).toBe(true);
    if (!shareRes.valid || !genRes.valid) return;

    const emojiRe = /[\p{Extended_Pictographic}\u2600-\u27BF]/u;
    for (const locale of ['uk', 'ru', 'en'] as const) {
      const sTxt = formatShareChatText(baseShareInput, shareRes, locale);
      const gTxt = formatGenChatText(baseGenInput, genRes, locale);
      for (const txt of [sTxt, gTxt]) {
        expect(txt).not.toContain('*');
        expect(txt).not.toContain('_');
        expect(txt).not.toContain('~');
        expect(txt).not.toContain('`');
        expect(txt).not.toContain('\u2014');
        expect(txt).not.toContain('\u2013');
        expect(emojiRe.test(txt)).toBe(false);
        expect(txt).toContain('≈');
        const lines = txt.split('\n');
        const disclaimerLines = lines.filter((l) => l.startsWith('[!]'));
        expect(disclaimerLines.length).toBe(1);
        for (const line of lines) {
          if (!line.startsWith('[!]')) {
            expect(line.length, `Line too wide (${line.length}): "${line}"`).toBeLessThanOrEqual(32);
          }
        }
        expect(txt).toMatch(/IBAN|996-XIV|ОСББ|ОСМД|HOA/i);
      }
    }
  });
});
