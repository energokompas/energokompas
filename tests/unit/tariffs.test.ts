import { describe, expect, it } from 'vitest';
import {
  calculateMeterPayback,
  calculateStationTariffSynergy,
  calculateTariffBills,
  isTariffExpired,
  isVeteranDiscountExpired,
  METER_COST_PRESETS,
} from '../../src/core/tariffs/index.js';
import { isProgramExpired } from '../../src/core/config/programs.js';

describe('Module B — Electricity Tariffs & Synergy (Golden Contracts B1–B5)', () => {
  it('B1: flags CMU No. 1245 tariff expiration strictly starting 2027-05-01 and DTEK veteran discount after 2026-12-31', () => {
    expect(isTariffExpired('2027-04-30')).toBe(false);
    expect(isTariffExpired('2027-05-01')).toBe(true);
    expect(isTariffExpired('2026-11-25')).toBe(false);
    expect(isVeteranDiscountExpired('2026-12-31')).toBe(false);
    expect(isVeteranDiscountExpired('2027-01-01')).toBe(true);
  });

  it('B2: computes 2500 kWh winter electric heating bills (1-zone, 2-zone, 3-zone) proportionally', () => {
    // 2-zone: 1500 day (500 peak + 1000 halfPeak), 1000 night -> total 2500
    const res = calculateTariffBills({
      peakKwh: 500,
      halfPeakKwh: 1000,
      nightKwh: 1000,
      hasElectricHeating: true,
      isHeatingSeason: true,
      roundingMode: 'kmu_exact',
    });

    expect(res.totalKwh).toBe(2500);
    expect(res.prefRatio).toBeCloseTo(0.8, 6);
    expect(Number(res.singleZoneUah.toFixed(2))).toBe(7440.0);
    expect(Number(res.twoZoneUah.toFixed(2))).toBe(5952.0);
    expect(Number(res.threeZoneUah.toFixed(2))).toBe(6398.4);
  });

  it('B3: verifies 3-zone vs 2-zone break-even threshold strictly at N > 5*P', () => {
    const equal = calculateTariffBills({
      peakKwh: 100,
      halfPeakKwh: 100,
      nightKwh: 500,
      hasElectricHeating: false,
      isHeatingSeason: false,
      roundingMode: 'kmu_exact',
    });

    expect(Number(equal.twoZoneUah.toFixed(2))).toBe(1944.0);
    expect(Number(equal.threeZoneUah.toFixed(2))).toBe(1944.0);
    expect(equal.isThreeZoneCheaperAnalytical).toBe(false);
    expect(equal.breakEvenNightKwh).toBe(500);

    const better = calculateTariffBills({
      peakKwh: 100,
      halfPeakKwh: 100,
      nightKwh: 501,
      hasElectricHeating: false,
      isHeatingSeason: false,
      roundingMode: 'kmu_exact',
    });

    expect(Number(better.twoZoneUah.toFixed(2))).toBe(1946.16);
    expect(Number(better.threeZoneUah.toFixed(2))).toBe(1945.73);
    expect(Number(better.threeZoneDiffVsTwoUah.toFixed(3))).toBe(0.432);
    expect(better.isThreeZoneCheaperAnalytical).toBe(true);
    expect(better.isThreeZoneCheaperActual).toBe(true);
  });

  it('B4: calculates 2-zone meter payback (DTEK, veteran discount, 0 UAH, and 0 saving)', () => {
    const bill = calculateTariffBills({
      peakKwh: 90,
      halfPeakKwh: 90,
      nightKwh: 120, // 40% of 300 kWh
      hasElectricHeating: false,
      isHeatingSeason: false,
      roundingMode: 'kmu_exact',
    });

    expect(Number(bill.twoZoneSavingVsSingleUah.toFixed(2))).toBe(259.2);

    const dtek = calculateMeterPayback({
      monthlySavingUah: bill.twoZoneSavingVsSingleUah,
      meterCostUah: 3999,
      veteranDiscountUah: 0,
    });
    expect(Number(dtek.paybackMonths!.toFixed(2))).toBe(15.43);

    const veteran = calculateMeterPayback({
      monthlySavingUah: bill.twoZoneSavingVsSingleUah,
      meterCostUah: 3999,
      veteranDiscountUah: 1200,
    });
    expect(Number(veteran.paybackMonths!.toFixed(2))).toBe(10.8);

    const freeProgram = calculateMeterPayback({
      monthlySavingUah: bill.twoZoneSavingVsSingleUah,
      meterCostUah: 0,
      veteranDiscountUah: 0,
    });
    expect(freeProgram.paybackMonths).toBe(0);

    const noSaving = calculateMeterPayback({
      monthlySavingUah: 0,
      meterCostUah: 3999,
      veteranDiscountUah: 0,
    });
    expect(noSaving.paybackMonths).toBeNull();
  });

  it('B5: computes Synergy A+B arbitrage loss vs blackout night recharge saving', () => {
    const res = calculateStationTariffSynergy({
      stationPriceUah: 25_000,
      capacityWh: 1024,
      ratedCycles: 3000,
      dod: 0.9,
      avgSoh: 0.9,
      chargeEff: 0.88,
      inverterEff: 0.86,
      dayRateUah: 4.32,
      nightRateUah: 2.16,
    });

    expect(Number(res.roundTripEff.toFixed(4))).toBe(0.7568);
    expect(Number(res.degradationUahPerKwh.toFixed(2))).toBe(11.68);
    expect(Number(res.arbitrageGrossGainUahPerKwh.toFixed(2))).toBe(1.47);
    expect(Number(res.arbitrageNetUahPerKwh.toFixed(2))).toBe(-10.22);
    expect(Number(res.nightRechargeSavingUahPerKwh.toFixed(2))).toBe(2.45);
  });

  describe('Module B — Edge cases & rounding tabs', () => {
    it('applies supplier_rounded night tariffs (1.73 / 1.05) distinctly from kmu_exact (1.728 / 1.056)', () => {
      const exact = calculateTariffBills({
        peakKwh: 0,
        halfPeakKwh: 0,
        nightKwh: 1000,
        hasElectricHeating: false,
        isHeatingSeason: false,
        roundingMode: 'kmu_exact',
      });
      const rounded = calculateTariffBills({
        peakKwh: 0,
        halfPeakKwh: 0,
        nightKwh: 1000,
        hasElectricHeating: false,
        isHeatingSeason: false,
        roundingMode: 'supplier_rounded',
      });
      expect(Number(exact.threeZoneUah.toFixed(2))).toBe(1728.0);
      expect(Number(rounded.threeZoneUah.toFixed(2))).toBe(1730.0);

      const heatingRounded = calculateTariffBills({
        peakKwh: 0,
        halfPeakKwh: 0,
        nightKwh: 1000,
        hasElectricHeating: true,
        isHeatingSeason: true,
        roundingMode: 'supplier_rounded',
      });
      expect(Number(heatingRounded.threeZoneUah.toFixed(2))).toBe(1050.0);
    });

    it('includes full YASNO Rozumnyi Watt preset lineup (5299, 8499, 8999, 14099 UAH)', () => {
      const yasnoCosts = METER_COST_PRESETS.filter((p) => p.id.startsWith('yasno_')).map(
        (p) => p.costUah,
      );
      expect(yasnoCosts).toEqual([5299, 8499, 8999, 14099]);
    });

    it('handles zero kWh and summer electric heating safely', () => {
      const zero = calculateTariffBills({
        peakKwh: 0,
        halfPeakKwh: 0,
        nightKwh: 0,
        hasElectricHeating: true,
        isHeatingSeason: true,
        roundingMode: 'kmu_exact',
      });
      expect(zero.totalKwh).toBe(0);
      expect(zero.singleZoneUah).toBe(0);
      expect(zero.twoZoneUah).toBe(0);
      expect(zero.threeZoneUah).toBe(0);

      const summer = calculateTariffBills({
        peakKwh: 100,
        halfPeakKwh: 100,
        nightKwh: 100,
        hasElectricHeating: true,
        isHeatingSeason: false,
        roundingMode: 'kmu_exact',
      });
      expect(summer.prefRatio).toBe(0);
      expect(Number(summer.singleZoneUah.toFixed(2))).toBe(1296.0);
    });

    it('v2.4: supports cliff vs marginal 2000 kWh heating threshold and unified validUntil registry', () => {
      const cliff = calculateTariffBills({
        peakKwh: 2100,
        halfPeakKwh: 0,
        nightKwh: 0,
        hasElectricHeating: true,
        isHeatingSeason: true,
        roundingMode: 'kmu_exact',
        heatingThresholdMode: 'cliff',
      });
      expect(Number(cliff.singleZoneUah.toFixed(2))).toBe(9072.0);
      expect(cliff.prefRatio).toBe(0);

      expect(isProgramExpired('svitlodim_2026_deadline', '2026-12-30')).toBe(false);
      expect(isProgramExpired('svitlodim_2026_deadline', '2027-01-15')).toBe(false);
      expect(isProgramExpired('svitlodim_2026_deadline', '2028-01-01')).toBe(true);
      expect(isProgramExpired('dtek_veteran_discount', '2027-01-01')).toBe(true);
    });
  });
});
