import { describe, expect, it } from 'vitest';
import {
  calculateAutonomy,
  calculateErb,
  calculatePowerbankWh,
  calculateUsableEnergyWh,
  checkCableCompatibility,
  checkInverterLoad,
  evaluatePowerbankPdCompatibility,
  getTemperatureFactor,
  isColdChargeBlocked,
} from '../../src/core/energy/index.js';

describe('Module A — Energy & Connectivity (Golden Contracts A1–A6)', () => {
  it('A1: converts 20,000 mAh @ 3.7V powerbank (eff=0.82, soh=0.90, T=20°C) accurately', () => {
    const res = calculatePowerbankWh({
      capacityMah: 20_000,
      cellVoltageV: 3.7,
      efficiency: 0.82,
      soh: 0.9,
      tempC: 20,
    });

    expect(Number(res.nominalWh.toFixed(2))).toBe(74.0);
    expect(Number(res.realisticWh.toFixed(2))).toBe(54.61);
    expect(res.conservativeWh).toBeLessThan(res.realisticWh);
    expect(res.kT).toBe(1.0);
  });

  it('A2: compares LiFePO4 512 Wh AC vs 12V DC runtime for 12W xPON load', () => {
    const usable = calculateUsableEnergyWh({
      capacityWh: 512,
      chemistry: 'LiFePO4',
      dod: 0.9,
      soh: 0.95,
      tempC: 20,
      hasSelfHeating: false,
    });
    expect(Number(usable.usableWh.toFixed(2))).toBe(437.76);
    expect(usable.chargeBlocked).toBe(false);

    const res = calculateAutonomy({
      capacityWh: 512,
      chemistry: 'LiFePO4',
      dod: 0.9,
      soh: 0.95,
      tempC: 20,
      acEff: 0.85,
      dcEff: 0.93,
      idleW: 15,
      acLoadW: 12,
      dcLoadW: 12,
      mode: 'basic',
    });

    expect(Number(res.usableWhRealistic.toFixed(2))).toBe(437.76);
    expect(Number(res.ac.realisticHours!.toFixed(2))).toBe(15.03);
    expect(Number(res.ac.conservativeHours!.toFixed(2))).toBe(12.5);
    expect(Number(res.dc.realisticHours!.toFixed(2))).toBe(33.93);
    expect(Number(res.dcGainOverAcPct!.toFixed(1))).toBe(125.7);
  });

  it('A3: verifies inverter 600W/1200W continuous and worst-case single startup surge without duty-cycle averaging', () => {
    const res = checkInverterLoad({
      ratedContinuousW: 600,
      ratedSurgeW: 1200,
      loads: [
        { id: 'boiler', watts: 150, surgeMultiplier: 1.5, enabled: true },
        { id: 'pump', watts: 80, surgeMultiplier: 3.0, enabled: true },
        { id: 'fridge', watts: 120, surgeMultiplier: 5.0, enabled: true },
      ],
    });

    expect(res.continuousW).toBe(350);
    expect(res.worstCaseSurgeW).toBe(830);
    expect(res.continuousOk).toBe(true);
    expect(res.surgeOk).toBe(true);
    expect(res.worstSurgeLoadId).toBe('fridge');
  });

  it('A4: calculates ERB% and survivableOutages for LiFePO4 (sustainable) and AGM (deficit)', () => {
    const lfp = calculateErb({
      capacityWh: 1024,
      usableWh: 875.52,
      chemistry: 'LiFePO4',
      tempC: 20,
      hasSelfHeating: false,
      offHours: 4,
      onHours: 2,
      avgBatteryDrawW: 200,
      charger: { mode: 'ac', acChargeW: 600, chargeEff: 0.88 },
    });

    expect(lfp.chargeBlocked).toBe(false);
    expect(lfp.erbPct).toBe(100);
    expect(Number(lfp.recoveryRatio!.toFixed(3))).toBe(1.216);
    expect(lfp.survivableOutages).toBeNull();

    const agm = calculateErb({
      capacityWh: 1200,
      usableWh: 570,
      chemistry: 'AGM',
      tempC: 20,
      hasSelfHeating: false,
      offHours: 4,
      onHours: 2,
      avgBatteryDrawW: 120,
      charger: { mode: 'dc', dcChargeW: 240 },
    });

    expect(agm.chargeBlocked).toBe(false);
    expect(Number(agm.erbPct.toFixed(1))).toBe(65.0);
    expect(agm.survivableOutages).toBe(1);
  });

  it('A5: blocks charging for LiFePO4 at -5 °C without self-heating (erbPct = 0)', () => {
    expect(isColdChargeBlocked('LiFePO4', -5, false)).toBe(true);
    expect(isColdChargeBlocked('LiFePO4', 0, false)).toBe(true);
    expect(isColdChargeBlocked('NMC', -1, false)).toBe(true);
    expect(isColdChargeBlocked('LiFePO4', -5, true)).toBe(false);
    expect(isColdChargeBlocked('AGM', -5, false)).toBe(false);

    const erb = calculateErb({
      capacityWh: 1024,
      usableWh: 650,
      chemistry: 'LiFePO4',
      tempC: -5,
      hasSelfHeating: false,
      offHours: 4,
      onHours: 2,
      avgBatteryDrawW: 100,
      charger: { mode: 'ac', acChargeW: 600, chargeEff: 0.88 },
    });

    expect(erb.chargeBlocked).toBe(true);
    expect(erb.erbPct).toBe(0);
    expect(erb.energyChargedWh).toBe(0);
    expect(erb.survivableOutages).toBe(1);
  });

  it('A6: validates USB-A boost overcurrent and all 4 USB-C PD + plug + polarity failure codes', () => {
    const usbA = checkCableCompatibility({
      sourceType: 'usb_a_boost',
      targetVoltageV: 12,
      deviceRequiredA: 1.5,
      usbAInputV: 5,
      usbAMaxA: 2.1,
      boostEff: 0.85,
      supports12vPdo: false,
      ppsMaxV: null,
      pdMaxW: 0,
      isMultiPort: false,
      cablePlug: '5.5x2.1',
      devicePlug: '5.5x2.1',
      cablePolarity: 'center_positive',
      devicePolarity: 'center_positive',
    });

    expect(Number(usbA.maxOutputW!.toFixed(3))).toBe(8.925);
    expect(Number(usbA.maxOutputA!.toFixed(3))).toBe(0.744);
    expect(usbA.status).toBe('INCOMPATIBLE');
    expect(usbA.issues.map((i) => i.code)).toContain('USB_A_BOOST_OVERCURRENT');
    expect(usbA.multimeterCheckRequired).toBe(true);

    const pdBad = checkCableCompatibility({
      sourceType: 'usb_c_pd',
      targetVoltageV: 12,
      deviceRequiredA: 1.0,
      usbAInputV: 5,
      usbAMaxA: 2.1,
      boostEff: 0.85,
      supports12vPdo: false,
      ppsMaxV: 11,
      pdMaxW: 65,
      isMultiPort: true,
      cablePlug: '5.5x2.5',
      devicePlug: '5.5x2.1',
      cablePolarity: 'center_negative',
      devicePolarity: 'center_positive',
    });

    const codes = pdBad.issues.map((i) => i.code);
    expect(pdBad.status).toBe('INCOMPATIBLE');
    expect(pdBad.ppsCappedAt11V).toBe(true);
    expect(codes).toContain('PD_NO_12V_PDO');
    expect(codes).toContain('MULTIPORT_REBOOT_RISK');
    expect(codes).toContain('BARREL_PLUG_MISMATCH');
    expect(codes).toContain('REVERSE_POLARITY_DANGER');
    expect(codes).toHaveLength(4);
  });

  describe('Module A — Edge cases & guards', () => {
    it('clamps piecewise-linear kT outside [-20, +20] °C and interpolates cleanly', () => {
      expect(getTemperatureFactor('LiFePO4', -30)).toBe(0.5);
      expect(getTemperatureFactor('LiFePO4', -5)).toBeCloseTo(0.725, 5);
      expect(getTemperatureFactor('LiFePO4', 20)).toBe(1.0);
      expect(getTemperatureFactor('LiFePO4', 45)).toBe(1.0);
      expect(getTemperatureFactor('AGM', 0)).toBe(0.78);
    });

    it('returns null hours on zero load (no division by zero or Infinity)', () => {
      const res = calculateAutonomy({
        capacityWh: 512,
        chemistry: 'LiFePO4',
        dod: 0.9,
        soh: 0.95,
        tempC: 20,
        acEff: 0.85,
        dcEff: 0.93,
        idleW: 15,
        acLoadW: 0,
        dcLoadW: 0,
        mode: 'strict',
      });
      expect(res.ac.realisticHours).toBeNull();
      expect(res.dc.realisticHours).toBeNull();
      expect(res.dcGainOverAcPct).toBeNull();
    });

    it('emits LOW_LOAD_AUTO_SHUTOFF when powerbank draw is below 3W', () => {
      const low = checkCableCompatibility({
        sourceType: 'usb_c_pd',
        targetVoltageV: 9,
        deviceRequiredA: 0.2, // 1.8W < 3W
        usbAInputV: 5,
        usbAMaxA: 2.1,
        boostEff: 0.85,
        supports12vPdo: true,
        ppsMaxV: 11,
        pdMaxW: 30,
        isMultiPort: false,
        cablePlug: '5.5x2.1',
        devicePlug: '5.5x2.1',
        cablePolarity: 'center_positive',
        devicePolarity: 'center_positive',
      });
      expect(low.status).toBe('WARNING');
      expect(low.issues.map((i) => i.code)).toContain('LOW_LOAD_AUTO_SHUTOFF');
    });

    it('handles empty inverter load list and disabled items safely', () => {
      const res = checkInverterLoad({
        ratedContinuousW: 0,
        ratedSurgeW: 0,
        loads: [{ id: 'disabled', watts: 500, surgeMultiplier: 4, enabled: false }],
      });
      expect(res.continuousW).toBe(0);
      expect(res.worstCaseSurgeW).toBe(0);
      expect(res.continuousPct).toBeNull();
      expect(res.surgePct).toBeNull();
    });

    it('applies AGM Peukert correction (n=1.20) at high loads and flags AGM <= 0°C freeze warning', () => {
      const coldAgm = calculateUsableEnergyWh({
        capacityWh: 1200,
        chemistry: 'AGM',
        dod: 0.5,
        soh: 0.95,
        tempC: -2,
        hasSelfHeating: false,
      });
      expect(coldAgm.chargeBlocked).toBe(false);
      expect(coldAgm.agmFreezeWarning).toBe(true);

      const highDraw = calculateAutonomy({
        capacityWh: 1200,
        chemistry: 'AGM',
        dod: 0.5,
        soh: 0.95,
        tempC: 20,
        acEff: 0.85,
        dcEff: 0.93,
        idleW: 15,
        acLoadW: 300,
        dcLoadW: 0,
        peukertExponent: 1.2,
      });
      // usableWh = 570, acDrawReal = 15 + 300/0.85 = 367.94W, linear = 1.549h, P20 = 60W -> (60/367.94)^0.2 = 0.695 -> ~1.08h
      expect(highDraw.ac.realisticHours!).toBeLessThan(1.2);
      expect(highDraw.ac.realisticHours!).toBeGreaterThan(0.95);
    });

    it('halves LiFePO4 C_max in +1..+5°C gray zone, flags caution, and computes fullChargeHours', () => {
      const gray = calculateUsableEnergyWh({
        capacityWh: 1024,
        chemistry: 'LiFePO4',
        dod: 0.9,
        soh: 0.95,
        tempC: 3,
        hasSelfHeating: false,
      });
      expect(gray.chargeBlocked).toBe(false);
      expect(gray.coldChargeCaution).toBe(true);

      const erbGray = calculateErb({
        capacityWh: 1024,
        usableWh: 875.52,
        chemistry: 'LiFePO4',
        tempC: 3,
        hasSelfHeating: false,
        offHours: 4,
        onHours: 2,
        avgBatteryDrawW: 200,
        charger: { mode: 'ac', acChargeW: 600, chargeEff: 0.88 },
      });
      expect(erbGray.coldChargeCaution).toBe(true);
      expect(erbGray.effectiveChargeW).toBe(256); // 0.25C instead of 0.5C (512W)
      expect(erbGray.fullChargeHours).toBeCloseTo(875.52 / (256 * 0.95), 2);
    });

    it('accounts for portable station dcIdleW on 12V DC path when configured', () => {
      const withIdle = calculateAutonomy({
        capacityWh: 512,
        chemistry: 'LiFePO4',
        dod: 0.9,
        soh: 0.95,
        tempC: 20,
        acEff: 0.85,
        dcEff: 0.93,
        idleW: 15,
        dcIdleW: 4,
        acLoadW: 12,
        dcLoadW: 12,
        mode: 'basic',
      });
      // batteryDrawRealisticW = 4 + 12/0.93 = 16.903W -> 437.76 / 16.903 = 25.90h
      expect(Number(withIdle.dc.realisticHours!.toFixed(2))).toBe(25.9);
      expect(withIdle.appliedCoeffs.dcIdleW).toBe(4);
      expect(withIdle.appliedCoeffs.dcIdleWCons).toBeCloseTo(4.8, 2);
    });

    it('v5.4: calculates simultaneous AC+DC combined draw and equal-load dcGainOverAcPct', () => {
      const simultaneous = calculateAutonomy({
        capacityWh: 1024,
        chemistry: 'LiFePO4',
        dod: 0.9,
        soh: 0.95,
        tempC: 20,
        acEff: 0.85,
        dcEff: 0.93,
        idleW: 15,
        dcIdleW: 4,
        acLoadW: 100,
        dcLoadW: 12,
        mode: 'basic',
      });
      // Combined draw: 15 + 100/0.85 + 4 + 12/0.93 = 149.55W -> 875.52 / 149.55 = 5.85h
      expect(Number(simultaneous.combined.realisticHours!.toFixed(2))).toBe(5.85);
      expect(Number(simultaneous.combined.conservativeHours!.toFixed(2))).toBe(5.09);
      // Equal-load DC gain compares 12W via AC (29.12W -> 30.07h) vs 12W via DC (16.90W -> 51.80h) = +72.3%
      expect(Number(simultaneous.dcGainOverAcPct!.toFixed(1))).toBe(72.3);
    });

    it('never inflates AGM capacity at low draw <= C20 (Peukert factor capped <= 1.0)', () => {
      // 1200 Wh AGM: P20 = 60W. Low DC load 10W -> batteryDraw ~10.75W < 60W.
      const agmLowDraw = calculateAutonomy({
        capacityWh: 1200,
        chemistry: 'AGM',
        dod: 0.5,
        soh: 0.95,
        tempC: 20,
        acEff: 0.85,
        dcEff: 0.93,
        idleW: 15,
        dcIdleW: 0,
        peukertExponent: 1.2,
        acLoadW: 10,
        dcLoadW: 10,
        mode: 'basic',
      });
      const expectedLinearDcHours = 570 / (10 / 0.93);
      expect(agmLowDraw.dc.realisticHours!).toBeCloseTo(expectedLinearDcHours, 4);
    });

    it('enforces 0.1C strict cap at +1..+5°C and emits coldChargeSoftWarning at +6..+10°C for LiFePO4', () => {
      const soft = calculateUsableEnergyWh({
        capacityWh: 1024,
        chemistry: 'LiFePO4',
        dod: 0.9,
        soh: 0.95,
        tempC: 8,
        hasSelfHeating: false,
      });
      expect(soft.coldChargeCaution).toBe(false);
      expect(soft.coldChargeSoftWarning).toBe(true);

      const strictCold = calculateErb({
        capacityWh: 1024,
        usableWh: 875.52,
        chemistry: 'LiFePO4',
        tempC: 3,
        hasSelfHeating: false,
        offHours: 4,
        onHours: 2,
        avgBatteryDrawW: 200,
        charger: { mode: 'ac', acChargeW: 600, chargeEff: 0.88 },
        mode: 'strict',
      });
      expect(strictCold.coldChargeCaution).toBe(true);
      expect(strictCold.effectiveChargeW).toBeCloseTo(102.4, 4); // 0.1C strict cap
    });

    it('v2.4: evaluates USB-C PD / QC powerbank compatibility for laptop (65W) and router (12W)', () => {
      const ok = evaluatePowerbankPdCompatibility({
        powerbankMah: 20000,
        maxPortW: 65,
        supports20vPd: true,
        supports12vPdo: true,
        targetLaptopW: 65,
        targetRouterW: 12,
      });
      expect(ok.laptopCompatible).toBe(true);
      expect(ok.routerCompatible).toBe(true);
      expect(ok.usableWh).toBeCloseTo(62.9, 1);
      expect(ok.routerRuntimeHours).toBeCloseTo(5.24, 1);

      const weak = evaluatePowerbankPdCompatibility({
        powerbankMah: 10000,
        maxPortW: 20,
        supports20vPd: false,
        supports12vPdo: false,
        targetLaptopW: 65,
        targetRouterW: 12,
      });
      expect(weak.laptopCompatible).toBe(false);
      expect(weak.routerCompatible).toBe(false);
    });
  });
});
