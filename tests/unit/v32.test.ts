import { describe, expect, it } from 'vitest';
import { evaluatePowerReturnTimer } from '../../src/core/energy/powerReturnTimer.js';
import { calculateHydroaccumulatorUsableL } from '../../src/core/resources/hydroaccumulator.js';
import {
  applyPresetToState,
  createDefaultAppState,
  parseHashPreset,
} from '../../src/core/state/index.js';
import {
  calculateTariffBills,
  estimateMonthlyNightSharePct,
} from '../../src/core/tariffs/index.js';
import { calculateDewPointAndMoldRisk } from '../../src/core/v2/dewPoint.js';
import { evaluateE10Conservation } from '../../src/core/v2/index.js';
import { validateOsbbGeneratorSite } from '../../src/core/v2/osbbGeneratorSite.js';
import { calcOsbbShare } from '../../src/core/v2/osbbShare.js';

describe('Green Zone v3.2 Pure Core Contracts', () => {
  it('evaluates 5-minute power-return timer purely without Date.now()', () => {
    expect(evaluatePowerReturnTimer({ startedAtMs: null, nowMs: 1_000_000 })).toEqual({
      active: false,
      remainingSec: 300,
      done: false,
    });

    const mid = evaluatePowerReturnTimer({ startedAtMs: 1_000_000, nowMs: 1_120_000 });
    expect(mid).toEqual({ active: true, remainingSec: 180, done: false });

    const done = evaluatePowerReturnTimer({ startedAtMs: 1_000_000, nowMs: 1_305_000 });
    expect(done).toEqual({ active: true, remainingSec: 0, done: true });

    const clockSkew = evaluatePowerReturnTimer({ startedAtMs: 1_000_000, nowMs: 990_000 });
    expect(clockSkew).toEqual({ active: true, remainingSec: 300, done: false });
  });

  it('computes Magnus dew point and ISO 13788 mold/condensation thresholds', () => {
    const safe = calculateDewPointAndMoldRisk({
      indoorTempC: 20,
      relativeHumidityPct: 50,
      surfaceTempC: 18,
    });
    expect(safe.dewPointC).toBeCloseTo(9.27, 1);
    expect(safe.surfaceRhPct).toBeCloseTo(56.6, 1);
    expect(safe.status).toBe('SAFE');

    const mold = calculateDewPointAndMoldRisk({
      indoorTempC: 20,
      relativeHumidityPct: 65,
      surfaceTempC: 14,
    });
    expect(mold.surfaceRhPct).toBeGreaterThanOrEqual(80);
    expect(mold.status).toBe('MOLD_RISK');

    const cond = calculateDewPointAndMoldRisk({
      indoorTempC: 18,
      relativeHumidityPct: 70,
      surfaceTempC: 10,
    });
    expect(cond.surfaceTempC).toBeLessThanOrEqual(cond.dewPointC);
    expect(cond.surfaceRhPct).toBe(100);
    expect(cond.status).toBe('CONDENSATION');
  });

  it('computes Boyle-Mariotte hydroaccumulator usable reserve and flags flat precharge', () => {
    const typical = calculateHydroaccumulatorUsableL({
      tankLiters: 100,
      prechargeBar: 1.35,
      cutInBar: 1.5,
      cutOutBar: 3.0,
    });
    expect(typical.usableL).toBeCloseTo(35.15, 1);
    expect(typical.usablePct).toBeCloseTo(35.15, 1);
    expect(typical.minUsableAtCutInL).toBeCloseTo(5.97, 1);
    expect(typical.maxTotalDrainL).toBeCloseTo(41.12, 1);
    expect(typical.prechargeStatus).toBe('OK');

    const auditRef = calculateHydroaccumulatorUsableL({
      tankLiters: 100,
      prechargeBar: 1.62,
      cutInBar: 1.8,
      cutOutBar: 3.2,
    });
    expect(auditRef.usableL).toBeCloseTo(31.1, 1);
    expect(auditRef.minUsableAtCutInL).toBeCloseTo(6.4, 1);
    expect(auditRef.maxTotalDrainL).toBeCloseTo(37.5, 1);

    const leaked = calculateHydroaccumulatorUsableL({
      tankLiters: 100,
      prechargeBar: 0,
      cutInBar: 1.5,
      cutOutBar: 3.0,
    });
    expect(leaked.usableL).toBeCloseTo(15.07, 1);
    expect(leaked.prechargeStatus).toBe('LOW_PRESSURE_RISK');

    const over = calculateHydroaccumulatorUsableL({
      tankLiters: 100,
      prechargeBar: 2.0,
      cutInBar: 1.5,
      cutOutBar: 3.0,
    });
    expect(over.prechargeStatus).toBe('OVER_PRECHARGE');
    expect(over.minUsableAtCutInL).toBe(0);
  });

  it('evaluates E10 spring generator conservation risk per Law No. 4777-IX', () => {
    const risky = evaluateE10Conservation({
      fuelType: 'E10',
      daysStored: 65,
      month1Based: 4,
      stabilized: false,
    });
    expect(risky.phaseRisk).toBe('HIGH');
    expect(risky.springSeason).toBe(true);
    expect(risky.storageWindowDays).toEqual([30, 90]);

    const okGas = evaluateE10Conservation({
      fuelType: 'E0_A98',
      daysStored: 65,
      month1Based: 4,
      stabilized: true,
    });
    expect(okGas.phaseRisk).toBe('LOW');
    expect(okGas.storageWindowDays).toEqual([180, 180]);
  });

  it('supports user-modeled post-2027-04-30 scenario rate and simple night appliance share', () => {
    const modeled = calculateTariffBills({
      peakKwh: 0,
      halfPeakKwh: 100,
      nightKwh: 100,
      hasElectricHeating: false,
      isHeatingSeason: false,
      roundingMode: 'kmu_exact',
      scenarioBaseRateUah: 5.5,
    });
    expect(modeled.singleZoneUah).toBeCloseTo(1100, 2);
    expect(modeled.twoZoneUah).toBeCloseTo(825, 2);

    const nightEst = estimateMonthlyNightSharePct({
      baseMonthlyKwh: 200,
      hasBoiler: true,
      laundryPerWeek: 3,
      dishwasherPerWeek: 4,
      nightStationChargesPerMonth: 10,
    });
    expect(nightEst.nightSharePct).toBeGreaterThanOrEqual(20);
    expect(nightEst.nightSharePct).toBeLessThanOrEqual(90);
    expect(nightEst.nightKwh).toBeGreaterThan(0);
  });

  it('models upfront cash gap vs net post-compensation share in calcOsbbShare', () => {
    const baseInput = {
      mode: 'area' as const,
      equipUah: 500_000,
      ancillaryUah: 50_000,
      grantMode: 'percent' as const,
      grantValue: 70,
      reserveMode: 'additive' as const,
      reservePct: 0,
      residentialAreaM2: 3600,
      commercialAreaM2: 0,
      commercialCoeff: 1.0,
      unitsCount: 60,
      roundToWholeUah: false,
      customFlatM2: 50,
    };

    const upfront = calcOsbbShare({ ...baseInput, grantDeliveryMode: 'upfront' });
    const postComp = calcOsbbShare({
      ...baseInput,
      grantDeliveryMode: 'post_credit_compensation',
    });

    expect(upfront.valid && postComp.valid).toBe(true);
    if (!upfront.valid || !postComp.valid) return;

    // 500k * (1 - 0.70) + 50k = 200,000 UAH net
    expect(upfront.targetKop).toBe(20_000_000);
    expect(postComp.targetKop).toBe(20_000_000);
    // Post-compensation requires upfront bridge of 550,000 UAH before reimbursement
    expect(postComp.upfrontTargetKop).toBe(55_000_000);
    expect(postComp.upfrontShare36Kop).toBeGreaterThan(postComp.share36Kop);
    expect(postComp.collectedKop).toBeGreaterThanOrEqual(postComp.targetKop);
  });

  it('validates OSBB generator site against MIA Orders No. 67 / 1417 and MOH Order No. 463 noise norms', () => {
    const ok = validateOsbbGeneratorSite({
      groupTotalLiters: 90,
      spacingBetweenGensM: 1.2,
      distanceToWindowsDoorsM: 12,
      distanceToGarageStoreM: 8,
      garageFuelL: 35,
      garageOilKg: 8,
      dayDbA: 38,
      nightDbA: 29,
    });
    expect(ok.overallOk).toBe(true);

    const bad = validateOsbbGeneratorSite({
      groupTotalLiters: 120,
      spacingBetweenGensM: 0.5,
      distanceToWindowsDoorsM: 4,
      distanceToGarageStoreM: 4,
      garageFuelL: 60,
      garageOilKg: 15,
      dayDbA: 48,
      nightDbA: 39,
    });
    expect(bad.overallOk).toBe(false);
    expect(bad.groupLimitExceeded).toBe(true);
    expect(bad.spacingViolation).toBe(true);
    expect(bad.windowDistStatus).toBe('VIOLATION');
    expect(bad.garageDistViolation).toBe(true);
    expect(bad.garageFuelViolation).toBe(true);
    expect(bad.garageOilViolation).toBe(true);
    expect(bad.dayNoiseViolation).toBe(true);
    expect(bad.nightNoiseViolation).toBe(true);
  });

  it('parses and applies all 4 new v3.2 #preset= deep links cleanly', () => {
    const def = createDefaultAppState('2026-12-20');
    for (const id of [
      'boiler-ups',
      'power-return-5m',
      'hydroaccumulator',
      'e10-storage',
    ] as const) {
      expect(parseHashPreset(`#preset=${id}`)).toBe(id);
      const next = applyPresetToState(def, id);
      expect(next.schemaVersion).toBe(1);
    }
    expect(applyPresetToState(def, 'boiler-ups').activeTab).toBe('energy');
    expect(applyPresetToState(def, 'hydroaccumulator').activeTab).toBe('resources');
  });
});
