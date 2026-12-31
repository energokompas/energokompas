import { describe, expect, it } from 'vitest';
import {
  WATER_PRESETS,
  addCalendarMonthsIso,
  calculateBatteryStoragePlan,
  calculateBottleneck,
  calculateWaterReserve,
  estimateGeneratorFuel,
  estimateHybridGenStationCycle,
  evaluateTapWaterTimer,
  generateIcsCalendar,
} from '../../src/core/resources/index.js';

describe('Module C — Resources, Water, Bottleneck & .ics (Golden Contracts C1–C4)', () => {
  it('C1: plans off-season battery storage for LiFePO4 (55%, 2.5%/mo) and AGM (100%, 5%/mo)', () => {
    const lfp = calculateBatteryStoragePlan({
      chemistry: 'LiFePO4',
      startDateIso: '2026-11-25',
      startSocPct: 55,
      selfDischargePctPerMonth: 2.5,
    });

    expect(lfp.checkIntervalMonths).toBe(3);
    expect(Number(lfp.projectedSocPct.toFixed(1))).toBe(47.5);
    expect(lfp.nextCheckDateIso).toBe('2027-02-25');
    expect(lfp.needsBmsCalibrationMemo).toBe(true);

    const agm = calculateBatteryStoragePlan({
      chemistry: 'AGM',
      startDateIso: '2026-11-25',
      startSocPct: 100,
      selfDischargePctPerMonth: 5.0,
    });

    expect(agm.checkIntervalMonths).toBe(3);
    expect(Number(agm.projectedSocPct.toFixed(1))).toBe(85.0);
    expect(agm.nextCheckDateIso).toBe('2027-02-25');
    expect(agm.needsBmsCalibrationMemo).toBe(false);
  });

  it('C2: computes KMU No. 261 water norms, >= 30°C heatwave x2, and 24h poured-water barrier', () => {
    const normal = calculateWaterReserve({
      preset: 'kmu_261',
      viewMode: 'full_emergency',
      adults: 2,
      childrenAndNursing: 1,
      ambientTempC: 22,
      sealedBottledL: 20,
      tapDrinkingL: 10,
      tapWaterAgeHours: 12,
      technicalWaterL: 40,
    });

    expect(WATER_PRESETS.kmu_261).toEqual({
      adultDrinkingL: 2.5,
      childNursingDrinkingL: 5.0,
      cookingPerPersonL: 7.5,
      hygienePerPersonL: 21.0,
    });
    expect(Number(normal.drinkingDailyL.toFixed(1))).toBe(10.0);
    expect(Number(normal.fullEmergencyDailyL.toFixed(1))).toBe(95.5);
    expect(normal.tapWaterExpired24h).toBe(false);
    expect(normal.safeDrinkingStockL).toBe(30);

    const heatAndExpired = calculateWaterReserve({
      preset: 'kmu_261',
      viewMode: 'drinking',
      adults: 2,
      childrenAndNursing: 1,
      ambientTempC: 30,
      sealedBottledL: 20,
      tapDrinkingL: 10,
      tapWaterAgeHours: 26,
      technicalWaterL: 40,
    });

    expect(heatAndExpired.heatMultiplier).toBe(2);
    expect(Number(heatAndExpired.drinkingDailyL.toFixed(1))).toBe(15.0);
    expect(Number(heatAndExpired.fullEmergencyDailyL.toFixed(1))).toBe(100.5);
    expect(heatAndExpired.tapWaterExpired24h).toBe(true);
    expect(heatAndExpired.safeDrinkingStockL).toBe(20); // 10L expired tap water excluded!
    expect(heatAndExpired.effectiveTechnicalStockL).toBe(50); // reclassified as technical
    expect(Number(heatAndExpired.drinkingDays!.toFixed(2))).toBe(1.33);
  });

  it('C3: identifies electricity as the limiting contour in the 3-contour bottleneck strip', () => {
    const res = calculateBottleneck({
      electricityHours: 12.5,
      connectivityHours: 33.9,
      waterDrinkingDays: 3.0,
    });

    expect(res.bottleneck).toBe('electricity');
    expect(res.limitingHours).toBe(12.5);
  });

  it('C4: generates strict RFC 5545 .ics with CRLF, deterministic UID, escaping, and <= 75 UTF-8 byte line folding', () => {
    const ics = generateIcsCalendar({
      dtstampUtc: '20261125T190000Z',
      events: [
        {
          stableKey: 'battery-storage-lifepo4',
          startDateIso: '2027-02-25',
          summary: 'Перевірка заряду АКБ (LiFePO4), калібрування BMS; режим зберігання 50-60%',
          description:
            'Орієнтовний залишок заряду: 47,5%; температура +10…+25 °C. Перевірте стан батареї, за потреби підзарядіть до 55% та перевірте контакти\\клеми.',
        },
      ],
    });

    // 1. Strict CRLF line endings (zero bare LF)
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n');
    expect(ics.replace(/\r\n/g, '')).not.toContain('\r');

    // 2. Deterministic UID
    expect(ics).toContain('UID:energokompas-battery-storage-lifepo4@local\r\n');

    // 3. Unfolded content preserves RFC 5545 escaping (\, \; \\) and intact Cyrillic UTF-8
    const unfolded = ics.replace(/\r\n /g, '');
    expect(unfolded).toContain('калібрування BMS\\; режим');
    expect(unfolded).toContain('47\\,5%\\; температура');
    expect(unfolded).toContain('контакти\\\\клеми');
    expect(unfolded).not.toContain('\uFFFD');

    // 4. Every single physical line is strictly <= 75 UTF-8 octets
    const encoder = new TextEncoder();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const lines = ics.split('\r\n').slice(0, -1);
    expect(lines.length).toBeGreaterThan(8);
    for (const line of lines) {
      const bytes = encoder.encode(line);
      expect(bytes.length).toBeLessThanOrEqual(75);
      expect(() => decoder.decode(bytes)).not.toThrow();
    }
  });

  describe('Module C — Edge cases', () => {
    it('clamps month-end calendar dates without timezone drift', () => {
      expect(addCalendarMonthsIso('2026-11-30', 3)).toBe('2027-02-28');
      expect(addCalendarMonthsIso('2027-11-30', 3)).toBe('2028-02-29'); // 2028 leap year
      expect(addCalendarMonthsIso('2026-12-15', 2)).toBe('2027-02-15');
    });

    it('keeps tap water valid at exactly 24.0 h and expires at > 24 h', () => {
      const at24 = calculateWaterReserve({
        preset: 'household_min',
        viewMode: 'drinking',
        adults: 1,
        childrenAndNursing: 0,
        ambientTempC: 20,
        sealedBottledL: 5,
        tapDrinkingL: 5,
        tapWaterAgeHours: 24,
        technicalWaterL: 0,
      });
      expect(at24.tapWaterExpired24h).toBe(false);
      expect(at24.tapWaterNearExpiry20h).toBe(true);
      expect(at24.safeDrinkingStockL).toBe(10);

      const at24_1 = calculateWaterReserve({
        preset: 'household_min',
        viewMode: 'drinking',
        adults: 1,
        childrenAndNursing: 0,
        ambientTempC: 20,
        sealedBottledL: 5,
        tapDrinkingL: 5,
        tapWaterAgeHours: 24.1,
        technicalWaterL: 0,
      });
      expect(at24_1.tapWaterExpired24h).toBe(true);
      expect(at24_1.safeDrinkingStockL).toBe(5);
    });

    it('handles null bottleneck contours and deterministic tie-breaking (water > electricity > connectivity)', () => {
      expect(
        calculateBottleneck({ electricityHours: null, connectivityHours: null, waterDrinkingDays: null })
          .bottleneck,
      ).toBeNull();

      const tie = calculateBottleneck({
        electricityHours: 24,
        connectivityHours: 24,
        waterDrinkingDays: 1, // 24h
      });
      expect(tie.bottleneck).toBe('water');
    });
  });

  it('C5 (v2.3): includes pets (~50 mL/kg/day) and 6L/20L container + kg weight breakdown', () => {
    const res = calculateWaterReserve({
      preset: 'household_min',
      viewMode: 'drinking',
      adults: 2,
      childrenAndNursing: 0,
      ambientTempC: 22,
      sealedBottledL: 36,
      tapDrinkingL: 0,
      tapWaterAgeHours: 0,
      technicalWaterL: 0,
      petsWeightKg: 20, // +1.0 L/day
    });
    expect(res.petDrinkingDailyL).toBeCloseTo(1.0, 2);
    expect(res.drinkingDailyL).toBeCloseTo(7.0, 2);
    expect(res.bottles6L).toBe(6);
    expect(res.canisters20L).toBe(2);
    expect(res.totalWeightKg).toBe(36);
  });

  it('C6 (v2.3): estimates generator fuel L/h, UAH/kWh, and MIA No. 67 <= 100 L / No. 1417 <= 40 L limits', () => {
    const gen = estimateGeneratorFuel({
      ratedKw: 3,
      loadPct: 50,
      fuelPriceUahPerL: 58,
      tankLiters: 15,
      groupTotalLiters: 120,
    });
    expect(gen.loadKw).toBeCloseTo(1.5, 2);
    expect(gen.litersPerHour).toBeCloseTo(0.72, 2);
    expect(gen.hoursPerTank).toBeCloseTo(20.83, 1);
    expect(gen.uahPerKwh).toBeCloseTo(27.84, 2);
    expect(gen.exceedsGarage40L).toBe(true);
    expect(gen.exceedsGroup100L).toBe(true);
  });

  it('C7 (v2.4): compares direct low-load generator vs hybrid Generator -> Station cycle', () => {
    const hybrid = estimateHybridGenStationCycle({
      ratedKw: 3,
      directLoadW: 400,
      chargeLoadPct: 75,
      fuelPriceUahPerL: 58,
      stationChargeEff: 0.88,
      stationInverterEff: 0.88,
    });
    expect(hybrid.directUahPerKwh).toBeGreaterThan(45);
    expect(hybrid.hybridUahPerKwh).toBeLessThan(hybrid.directUahPerKwh);
    expect(hybrid.savingPct).toBeGreaterThan(20);
    expect(hybrid.full100CycleLitersPerKwh).toBeGreaterThan(hybrid.hybridLitersPerKwh);
    expect(hybrid.full100CycleUahPerKwh).toBeGreaterThan(hybrid.hybridUahPerKwh);
    expect(hybrid.full100SavingPct).toBeLessThan(hybrid.savingPct);
  });

  it('C8 (v3.1): evaluates 24-hour poured-water timer strictly deterministically without Date.now()', () => {
    const startMs = Date.UTC(2026, 11, 17, 8, 0, 0);
    expect(evaluateTapWaterTimer({ filledAtMs: null, nowMs: startMs })).toEqual({
      active: false,
      elapsedHours: 0,
      remainingHours: 24,
      status: 'idle',
    });

    const fresh = evaluateTapWaterTimer({
      filledAtMs: startMs,
      nowMs: startMs + 19.5 * 3_600_000,
    });
    expect(fresh.active).toBe(true);
    expect(fresh.status).toBe('fresh');
    expect(fresh.elapsedHours).toBeCloseTo(19.5, 2);
    expect(fresh.remainingHours).toBeCloseTo(4.5, 2);

    const warn = evaluateTapWaterTimer({
      filledAtMs: startMs,
      nowMs: startMs + 20 * 3_600_000,
    });
    expect(warn.status).toBe('warn_20h');
    expect(warn.remainingHours).toBeCloseTo(4.0, 2);

    const expired = evaluateTapWaterTimer({
      filledAtMs: startMs,
      nowMs: startMs + 24.5 * 3_600_000,
    });
    expect(expired.status).toBe('expired_24h');
    expect(expired.remainingHours).toBe(0);

    // Clock skew protection: nowMs < filledAtMs clamps elapsed to 0
    const skewed = evaluateTapWaterTimer({
      filledAtMs: startMs,
      nowMs: startMs - 60_000,
    });
    expect(skewed.elapsedHours).toBe(0);
    expect(skewed.status).toBe('fresh');
  });
});
