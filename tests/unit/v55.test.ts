import { describe, expect, it } from 'vitest';
import { evaluateSolidFuelBoilerSafety } from '../../src/core/energy/solidFuel.js';
import {
  calculateBatteryStoragePlan,
} from '../../src/core/resources/index.js';
import {
  calculateTcoComparison,
  evaluateEnergyCredit673,
} from '../../src/core/tariffs/tco.js';
import { evaluateLightWindowSchedule } from '../../src/core/v2/lightWindow.js';
import { formatPostOutageMemoText } from '../../src/core/v2/osbbFormatters.js';

describe('v5.5 pure core modules (TCO, 673 credit, Light Window, Solid-Fuel, Summer LiFePO4, OSBB 5-min memo)', () => {
  it('compares TCO per 1 kWh across grid, station, inverter+battery, generator, and hybrid', () => {
    const tco = calculateTcoComparison({
      gridRateUahPerKwh: 4.32,
      nightRateUahPerKwh: 2.16,
      stationPriceUah: 25_000,
      stationCapacityWh: 1024,
      stationCycles: 3000,
      inverterSetPriceUah: 55_000,
      inverterSetCapacityWh: 5120,
      inverterSetCycles: 5000,
      fuelPriceUahPerL: 58,
      genLitersPerHour: 1.1,
      genMaintUahPerHour: 15,
      genDirectLoadKw: 1.5,
      genToStationKw: 1.2,
    });

    expect(tco.gridDayUahPerKwh).toBeCloseTo(4.32, 2);
    expect(tco.gridNightUahPerKwh).toBeCloseTo(2.16, 2);
    // Station cycle depreciation ~11.68 + night/RT (~2.85) -> ~14-15 UAH/kWh
    expect(tco.stationUahPerKwh).toBeGreaterThan(10);
    expect(tco.inverterSetUahPerKwh).toBeLessThan(tco.stationUahPerKwh);
    // Generator direct: (1.1*58 + 15) / 1.5 = 52.53 UAH/kWh
    expect(tco.generatorDirectUahPerKwh).toBeCloseTo(52.53, 1);
    expect(tco.hybridGenStationUahPerKwh).toBeGreaterThan(tco.generatorDirectUahPerKwh);
  });

  it('evaluates CMU 673/1407 Energy Credit (<= 300 m2, <= 480k UAH, 0/5/7% rate, 20/25/30% grant, no green tariff)', () => {
    const eligible = evaluateEnergyCredit673({
      principalUah: 400_000,
      termMonths: 60,
      annualRatePct: 0,
      houseAreaM2: 180,
      noGreenTariff: true,
      compensationTierPct: 25,
    });
    expect(eligible.eligible).toBe(true);
    expect(eligible.compensationGrantUah).toBe(100_000);
    expect(eligible.netPrincipalUah).toBe(300_000);
    expect(eligible.monthlyPaymentUah).toBeCloseTo(5000, 1);
    expect(eligible.issues).toHaveLength(0);

    const disqualified = evaluateEnergyCredit673({
      principalUah: 600_000,
      termMonths: 60,
      annualRatePct: 5,
      houseAreaM2: 340,
      noGreenTariff: false,
      compensationTierPct: 30,
    });
    expect(disqualified.eligible).toBe(false);
    expect(disqualified.clampedPrincipalUah).toBe(480_000);
    expect(disqualified.issues).toContain('AREA_OVER_300_M2');
    expect(disqualified.issues).toContain('GREEN_TARIFF_CONFLICT');
    expect(disqualified.issues).toContain('PRINCIPAL_OVER_480K');
    expect(disqualified.monthlyPaymentUah).toBeGreaterThan(0);
  });

  it('calculates Light Window boiler Q = m*c*dT heat-up, sequential fit, and simultaneous kW line check', () => {
    const fitRes = evaluateLightWindowSchedule({
      onHours: 4.0,
      lineLimitKw: 5.0,
      washerHours: 1.5,
      washerKw: 2.0,
      boilerLiters: 50,
      boilerKw: 2.0,
      boilerDeltaTempC: 45,
      stationChargeHours: 1.0,
      stationChargeKw: 0.6,
    });
    // 50 * 1.163 * 45 / 1000 / (2.0 * 0.92) = 1.422 h
    expect(fitRes.boilerHeatHours).toBeGreaterThan(1.1);
    expect(fitRes.boilerHeatHours).toBeLessThan(1.8);
    expect(fitRes.totalSequentialHours).toBeLessThanOrEqual(4.0);
    expect(fitRes.fitsSequentialInWindow).toBe(true);
    // 2.0 + 2.0 + 0.6 = 4.6 <= 5.0
    expect(fitRes.concurrentPeakKw).toBeCloseTo(4.6, 2);
    expect(fitRes.exceedsLineLimit).toBe(false);

    const overloadRes = evaluateLightWindowSchedule({
      onHours: 2.0,
      lineLimitKw: 3.5,
      washerHours: 1.5,
      washerKw: 2.0,
      boilerLiters: 80,
      boilerKw: 2.0,
      boilerDeltaTempC: 45,
      stationChargeHours: 1.0,
      stationChargeKw: 0.6,
    });
    expect(overloadRes.fitsSequentialInWindow).toBe(false);
    expect(overloadRes.exceedsLineLimit).toBe(true);
  });

  it('evaluates solid-fuel boiler boil-over time (50 L, 70->100 C, 10-15 kW) and burnout UPS Wh', () => {
    const fastBoil = evaluateSolidFuelBoilerSafety({
      jacketLiters: 50,
      waterTempC: 70,
      residualHeatKw: 15,
      pumpWatts: 60,
      burnoutHours: 8,
      chemistry: 'LiFePO4',
      tempC: 15,
    });
    // 50 * 4.184 * 30 / (15 * 60) = 6.97 min
    expect(fastBoil.minutesToBoiling).toBeCloseTo(6.97, 1);
    expect(fastBoil.rapidBoilRisk).toBe(true);
    expect(fastBoil.recommendedBurnoutUpsWh).toBeGreaterThan(550);

    const tenKwBoil = evaluateSolidFuelBoilerSafety({
      jacketLiters: 50,
      waterTempC: 70,
      residualHeatKw: 10,
      pumpWatts: 60,
      burnoutHours: 8,
      chemistry: 'LiFePO4',
      tempC: 15,
    });
    expect(tenKwBoil.minutesToBoiling).toBeCloseTo(10.46, 1);
  });

  it('flags > 30 C highTempDegradationWarn in summer LiFePO4 battery storage plan', () => {
    const summer = calculateBatteryStoragePlan({
      chemistry: 'LiFePO4',
      startDateIso: '2027-07-01',
      ambientTempC: 33,
    });
    expect(summer.highTempDegradationWarn).toBe(true);
    expect(summer.needsBmsCalibrationMemo).toBe(true);

    const normal = calculateBatteryStoragePlan({
      chemistry: 'LiFePO4',
      startDateIso: '2027-04-01',
      ambientTempC: 20,
    });
    expect(normal.highTempDegradationWarn).toBe(false);
  });

  it('formats Zero-Markdown Zero-Emoji OSBB post-outage 5-minute neighbor memo in uk/ru/en', () => {
    for (const loc of ['uk', 'ru', 'en'] as const) {
      const msg = formatPostOutageMemoText(loc);
      expect(msg).not.toMatch(/[\*`~—–]/);
      expect(msg).toMatch(/5\s/);
    }
  });
});
