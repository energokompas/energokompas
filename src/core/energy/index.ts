import type {
  AutonomyInput,
  AutonomyResult,
  BatteryChemistry,
  CableCheckInput,
  CableCheckResult,
  CableIssue,
  ChemistrySpec,
  ErbInput,
  ErbResult,
  InverterCheckInput,
  InverterCheckResult,
  PowerbankInput,
  PowerbankResult,
  UsableEnergyInput,
  UsableEnergyResult,
} from './types.js';

export type * from './types.js';
export * from './powerReturnTimer.js';

export const CHEMISTRY_DEFAULTS: Record<BatteryChemistry, ChemistrySpec> = {
  LiFePO4: {
    defaultDod: 0.9,
    defaultSoh: 0.95,
    cMaxRate: 0.5,
    fTaper: 0.95,
    blocksColdCharge: true,
    offSeasonTargetSocRange: [50, 60],
    offSeasonDefaultSoc: 55,
    offSeasonMinSafeSoc: 20,
    offSeasonSelfDischargePerMo: 2.5,
  },
  NMC: {
    defaultDod: 0.85,
    defaultSoh: 0.9,
    cMaxRate: 0.5,
    fTaper: 0.85,
    blocksColdCharge: true,
    offSeasonTargetSocRange: [50, 60],
    offSeasonDefaultSoc: 55,
    offSeasonMinSafeSoc: 20,
    offSeasonSelfDischargePerMo: 2.5,
  },
  AGM: {
    defaultDod: 0.5,
    defaultSoh: 0.95,
    cMaxRate: 0.2,
    fTaper: 0.65,
    blocksColdCharge: false,
    offSeasonTargetSocRange: [100, 100],
    offSeasonDefaultSoc: 100,
    offSeasonMinSafeSoc: 85,
    offSeasonSelfDischargePerMo: 5.0,
  },
};

type TempAnchor = readonly [tempC: number, factor: number];

const TEMP_CURVES: Record<BatteryChemistry, readonly TempAnchor[]> = {
  LiFePO4: [
    [-20, 0.5],
    [-10, 0.65],
    [0, 0.8],
    [10, 0.92],
    [20, 1.0],
  ],
  NMC: [
    [-20, 0.55],
    [-10, 0.7],
    [0, 0.84],
    [10, 0.94],
    [20, 1.0],
  ],
  AGM: [
    [-20, 0.5],
    [-10, 0.65],
    [0, 0.78],
    [10, 0.9],
    [20, 1.0],
  ],
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function getTemperatureFactor(chemistry: BatteryChemistry, tempC: number): number {
  const curve = TEMP_CURVES[chemistry];
  const first = curve[0];
  const last = curve[curve.length - 1];
  if (!first || !last) return 1.0;

  const safeTemp = Number.isFinite(tempC) ? tempC : 20;
  if (safeTemp <= first[0]) return first[1];
  if (safeTemp >= last[0]) return last[1];

  for (let i = 0; i < curve.length - 1; i++) {
    const p0 = curve[i];
    const p1 = curve[i + 1];
    if (!p0 || !p1) continue;
    if (safeTemp >= p0[0] && safeTemp <= p1[0]) {
      const span = p1[0] - p0[0];
      if (span === 0) return p0[1];
      return p0[1] + ((p1[1] - p0[1]) * (safeTemp - p0[0])) / span;
    }
  }
  return 1.0;
}

export function isColdChargeBlocked(
  chemistry: BatteryChemistry,
  tempC: number,
  hasSelfHeating: boolean,
): boolean {
  const spec = CHEMISTRY_DEFAULTS[chemistry];
  return spec.blocksColdCharge && tempC <= 0 && !hasSelfHeating;
}

export function isColdChargeCaution(
  chemistry: BatteryChemistry,
  tempC: number,
  hasSelfHeating: boolean,
): boolean {
  return (
    chemistry === 'LiFePO4' &&
    !hasSelfHeating &&
    Number.isFinite(tempC) &&
    tempC > 0 &&
    tempC <= 5
  );
}

export function isColdChargeSoftWarning(
  chemistry: BatteryChemistry,
  tempC: number,
  hasSelfHeating: boolean,
): boolean {
  return (
    chemistry === 'LiFePO4' &&
    !hasSelfHeating &&
    Number.isFinite(tempC) &&
    tempC > 5 &&
    tempC <= 10
  );
}

export function calculateUsableEnergyWh(input: UsableEnergyInput): UsableEnergyResult {
  const capacityWh = Math.max(0, Number.isFinite(input.capacityWh) ? input.capacityWh : 0);
  const dod = clamp(input.dod, 0.1, 1.0);
  const soh = clamp(input.soh, 0.5, 1.0);
  const kT = getTemperatureFactor(input.chemistry, input.tempC);
  const chargeBlocked = isColdChargeBlocked(input.chemistry, input.tempC, input.hasSelfHeating);
  const coldChargeCaution = isColdChargeCaution(input.chemistry, input.tempC, input.hasSelfHeating);
  const coldChargeSoftWarning = isColdChargeSoftWarning(
    input.chemistry,
    input.tempC,
    input.hasSelfHeating,
  );
  const agmFreezeWarning =
    input.chemistry === 'AGM' && Number.isFinite(input.tempC) && input.tempC <= 0;
  const highTempWarning = Number.isFinite(input.tempC) && input.tempC > 35;

  return {
    usableWh: capacityWh * dod * soh * kT,
    kT,
    chargeBlocked,
    coldChargeCaution,
    coldChargeSoftWarning,
    agmFreezeWarning,
    highTempWarning,
  };
}

export function calculatePowerbankWh(input: PowerbankInput): PowerbankResult {
  const mAh = Math.max(0, Number.isFinite(input.capacityMah) ? input.capacityMah : 0);
  const cellV = clamp(input.cellVoltageV, 3.0, 4.2);
  const eff = clamp(input.efficiency, 0.5, 0.99);
  const soh = clamp(input.soh, 0.5, 1.0);
  const kT = getTemperatureFactor('NMC', input.tempC);

  const nominalWh = (mAh * cellV) / 1000;
  const realisticWh = nominalWh * eff * soh * kT;

  const effCons = Math.max(0.75, eff - 0.05);
  const sohCons = Math.max(0.7, soh - 0.05);
  const conservativeWh = nominalWh * effCons * sohCons * kT;

  return {
    nominalWh,
    realisticWh,
    conservativeWh,
    kT,
  };
}

export function calculateAutonomy(input: AutonomyInput): AutonomyResult {
  const capacityWh = Math.max(0, Number.isFinite(input.capacityWh) ? input.capacityWh : 0);
  const dod = clamp(input.dod, 0.1, 1.0);
  const baseSoh = clamp(input.soh, 0.5, 1.0);
  const baseAcEff = clamp(input.acEff, 0.65, 0.99);
  const baseDcEff = clamp(input.dcEff, 0.75, 0.99);
  const baseIdleW = Math.max(0, Number.isFinite(input.idleW) ? input.idleW : 0);
  const baseDcIdleW = Math.max(
    0,
    input.dcIdleW !== undefined && Number.isFinite(input.dcIdleW) ? input.dcIdleW : 0,
  );
  const peukertExponent =
    input.chemistry === 'AGM'
      ? clamp(input.peukertExponent ?? 1.2, 1.05, 1.35)
      : 1.0;
  const kT = getTemperatureFactor(input.chemistry, input.tempC);
  const mode = input.mode ?? 'basic';

  const isStrict = mode === 'strict';
  const acEff = isStrict ? Math.max(0.65, baseAcEff - 0.06) : baseAcEff;
  const dcEff = isStrict ? Math.max(0.75, baseDcEff - 0.05) : baseDcEff;
  const idleW = isStrict ? baseIdleW * 1.2 : baseIdleW;
  const dcIdleW = isStrict ? baseDcIdleW * 1.2 : baseDcIdleW;
  const soh = isStrict ? Math.max(0.7, baseSoh - 0.05) : baseSoh;

  const acEffCons = Math.max(0.65, acEff - (isStrict ? 0.03 : 0.06));
  const dcEffCons = Math.max(0.75, dcEff - (isStrict ? 0.03 : 0.05));
  const idleWCons = idleW * (isStrict ? 1.1 : 1.2);
  const dcIdleWCons = dcIdleW * (isStrict ? 1.1 : 1.2);
  const sohCons = Math.max(0.7, soh - (isStrict ? 0.03 : 0.05));

  const usableWhRealistic = capacityWh * dod * soh * kT;
  const usableWhConservative = capacityWh * dod * sohCons * kT;

  const acLoadW = Math.max(0, Number.isFinite(input.acLoadW) ? input.acLoadW : 0);
  const dcLoadW = Math.max(0, Number.isFinite(input.dcLoadW) ? input.dcLoadW : 0);

  const applyPeukert = (linearHours: number | null, drawW: number): number | null => {
    if (linearHours === null || input.chemistry !== 'AGM' || capacityWh <= 0 || drawW <= 0) {
      return linearHours;
    }
    const p20 = capacityWh / 20;
    if (drawW <= p20) return linearHours;
    return linearHours * Math.pow(p20 / drawW, peukertExponent - 1);
  };

  const acDrawReal = acLoadW > 0 ? idleW + acLoadW / acEff : 0;
  const acDrawCons = acLoadW > 0 ? idleWCons + acLoadW / acEffCons : 0;
  const acRealisticHours = applyPeukert(
    acLoadW > 0 && acDrawReal > 0 ? usableWhRealistic / acDrawReal : null,
    acDrawReal,
  );
  const acConservativeHours = applyPeukert(
    acLoadW > 0 && acDrawCons > 0 ? usableWhConservative / acDrawCons : null,
    acDrawCons,
  );

  const dcDrawReal = dcLoadW > 0 ? dcIdleW + dcLoadW / dcEff : 0;
  const dcDrawCons = dcLoadW > 0 ? dcIdleWCons + dcLoadW / dcEffCons : 0;
  const dcRealisticHours = applyPeukert(
    dcLoadW > 0 && dcDrawReal > 0 ? usableWhRealistic / dcDrawReal : null,
    dcDrawReal,
  );
  const dcConservativeHours = applyPeukert(
    dcLoadW > 0 && dcDrawCons > 0 ? usableWhConservative / dcDrawCons : null,
    dcDrawCons,
  );

  const dcGainOverAcPct = (() => {
    if (dcLoadW <= 0 || dcRealisticHours === null) return null;
    const acForDcDrawReal = idleW + dcLoadW / acEff;
    const acForDcRealHours = applyPeukert(
      acForDcDrawReal > 0 ? usableWhRealistic / acForDcDrawReal : null,
      acForDcDrawReal,
    );
    return acForDcRealHours !== null && acForDcRealHours > 0
      ? ((dcRealisticHours - acForDcRealHours) / acForDcRealHours) * 100
      : null;
  })();

  const combinedDrawReal = acDrawReal + dcDrawReal;
  const combinedDrawCons = acDrawCons + dcDrawCons;
  const combinedRealisticHours = applyPeukert(
    combinedDrawReal > 0 ? usableWhRealistic / combinedDrawReal : null,
    combinedDrawReal,
  );
  const combinedConservativeHours = applyPeukert(
    combinedDrawCons > 0 ? usableWhConservative / combinedDrawCons : null,
    combinedDrawCons,
  );

  return {
    usableWhRealistic,
    usableWhConservative,
    kT,
    ac: {
      realisticHours: acRealisticHours,
      conservativeHours: acConservativeHours,
      batteryDrawRealisticW: acDrawReal,
      batteryDrawConservativeW: acDrawCons,
    },
    dc: {
      realisticHours: dcRealisticHours,
      conservativeHours: dcConservativeHours,
      batteryDrawRealisticW: dcDrawReal,
      batteryDrawConservativeW: dcDrawCons,
    },
    combined: {
      realisticHours: combinedRealisticHours,
      conservativeHours: combinedConservativeHours,
      batteryDrawRealisticW: combinedDrawReal,
      batteryDrawConservativeW: combinedDrawCons,
    },
    dcGainOverAcPct,
    appliedCoeffs: {
      acEff,
      dcEff,
      idleW,
      dcIdleW,
      soh,
      acEffCons,
      dcEffCons,
      idleWCons,
      dcIdleWCons,
      sohCons,
    },
  };
}

export function checkInverterLoad(input: InverterCheckInput): InverterCheckResult {
  const ratedContinuousW = Math.max(
    0,
    Number.isFinite(input.ratedContinuousW) ? input.ratedContinuousW : 0,
  );
  const ratedSurgeW = Math.max(0, Number.isFinite(input.ratedSurgeW) ? input.ratedSurgeW : 0);

  let continuousW = 0;
  let maxSurgeIncrementW = 0;
  let worstSurgeLoadId: string | null = null;

  for (const load of input.loads) {
    if (!load.enabled) continue;
    const watts = Math.max(0, Number.isFinite(load.watts) ? load.watts : 0);
    const mult = Math.max(1, Number.isFinite(load.surgeMultiplier) ? load.surgeMultiplier : 1);
    continuousW += watts;

    const surgeInc = watts * (mult - 1);
    if (surgeInc > maxSurgeIncrementW) {
      maxSurgeIncrementW = surgeInc;
      worstSurgeLoadId = load.id;
    }
  }

  const worstCaseSurgeW = continuousW + maxSurgeIncrementW;

  return {
    continuousW,
    worstCaseSurgeW,
    continuousOk: continuousW <= ratedContinuousW,
    surgeOk: worstCaseSurgeW <= ratedSurgeW,
    continuousPct: ratedContinuousW > 0 ? (continuousW / ratedContinuousW) * 100 : null,
    surgePct: ratedSurgeW > 0 ? (worstCaseSurgeW / ratedSurgeW) * 100 : null,
    worstSurgeLoadId,
  };
}

export function calculateErb(input: ErbInput): ErbResult {
  const capacityWh = Math.max(0, Number.isFinite(input.capacityWh) ? input.capacityWh : 0);
  const usableWh = Math.max(0, Number.isFinite(input.usableWh) ? input.usableWh : 0);
  const offHours = Math.max(0, Number.isFinite(input.offHours) ? input.offHours : 0);
  const onHours = Math.max(0, Number.isFinite(input.onHours) ? input.onHours : 0);
  const drawW = Math.max(0, Number.isFinite(input.avgBatteryDrawW) ? input.avgBatteryDrawW : 0);

  const energyConsumedWh = drawW * offHours;
  const chargeBlocked = isColdChargeBlocked(input.chemistry, input.tempC, input.hasSelfHeating);
  const coldChargeCaution = isColdChargeCaution(input.chemistry, input.tempC, input.hasSelfHeating);
  const coldChargeSoftWarning = isColdChargeSoftWarning(
    input.chemistry,
    input.tempC,
    input.hasSelfHeating,
  );

  if (chargeBlocked) {
    const survivableOutages =
      energyConsumedWh > 0 ? Math.floor(usableWh / energyConsumedWh) : null;
    return {
      chargeBlocked: true,
      coldChargeCaution: false,
      coldChargeSoftWarning: false,
      energyConsumedWh,
      effectiveChargeW: 0,
      energyChargedWh: 0,
      fullChargeHours: null,
      recoveryRatio: energyConsumedWh > 0 ? 0 : null,
      erbPct: 0,
      survivableOutages,
    };
  }

  const spec = CHEMISTRY_DEFAULTS[input.chemistry];
  const solarExtraW =
    input.solarExtraChargeW !== undefined && Number.isFinite(input.solarExtraChargeW)
      ? Math.max(0, input.solarExtraChargeW)
      : 0;
  const batterySideChargeW =
    (input.charger.mode === 'ac'
      ? Math.max(0, input.charger.acChargeW) * clamp(input.charger.chargeEff, 0.5, 0.99)
      : Math.max(0, input.charger.dcChargeW)) + solarExtraW;
  const cMaxRateEff = coldChargeCaution
    ? input.mode === 'strict'
      ? 0.1
      : spec.cMaxRate * 0.5
    : spec.cMaxRate;
  const cMaxW = capacityWh * cMaxRateEff;
  const effectiveChargeW = Math.min(batterySideChargeW, cMaxW);
  const energyChargedWh = effectiveChargeW * onHours * spec.fTaper;
  const fullChargeHours =
    effectiveChargeW > 0 && usableWh > 0 ? usableWh / (effectiveChargeW * spec.fTaper) : null;

  if (energyConsumedWh <= 0) {
    return {
      chargeBlocked: false,
      coldChargeCaution,
      coldChargeSoftWarning,
      energyConsumedWh: 0,
      effectiveChargeW,
      energyChargedWh,
      fullChargeHours,
      recoveryRatio: null,
      erbPct: 100,
      survivableOutages: null,
    };
  }

  const recoveryRatio = energyChargedWh / energyConsumedWh;
  const erbPct = Math.min(100, recoveryRatio * 100);

  let survivableOutages: number | null;
  if (energyConsumedWh > usableWh) {
    survivableOutages = 0;
  } else if (energyChargedWh >= energyConsumedWh) {
    survivableOutages = null;
  } else {
    const deficit = energyConsumedWh - energyChargedWh;
    survivableOutages = 1 + Math.floor((usableWh - energyConsumedWh) / deficit);
  }

  return {
    chargeBlocked: false,
    coldChargeCaution,
    coldChargeSoftWarning,
    energyConsumedWh,
    effectiveChargeW,
    energyChargedWh,
    fullChargeHours,
    recoveryRatio,
    erbPct,
    survivableOutages,
  };
}

export function checkCableCompatibility(input: CableCheckInput): CableCheckResult {
  const targetV = Math.max(1, Number.isFinite(input.targetVoltageV) ? input.targetVoltageV : 12);
  const reqA = Math.max(0, Number.isFinite(input.deviceRequiredA) ? input.deviceRequiredA : 0);
  const requiredW = targetV * reqA;

  const issues: CableIssue[] = [];
  let maxOutputW: number | null = null;
  let maxOutputA: number | null = null;
  let ppsCappedAt11V = false;

  if (input.sourceType === 'usb_a_boost') {
    const inV = Math.max(0, input.usbAInputV);
    const inA = Math.max(0, input.usbAMaxA);
    const eff = clamp(input.boostEff, 0.5, 0.99);
    maxOutputW = inV * inA * eff;
    maxOutputA = maxOutputW / targetV;

    if (reqA > maxOutputA) {
      issues.push({ code: 'USB_A_BOOST_OVERCURRENT', severity: 'error' });
    }
  } else if (input.sourceType === 'usb_c_pd') {
    maxOutputW = Math.max(0, input.pdMaxW);
    maxOutputA = maxOutputW / targetV;

    if (targetV === 12 && !input.supports12vPdo) {
      ppsCappedAt11V = input.ppsMaxV !== null && input.ppsMaxV < 12;
      issues.push({ code: 'PD_NO_12V_PDO', severity: 'error' });
    }
    if (requiredW > maxOutputW) {
      issues.push({ code: 'PD_INSUFFICIENT_POWER', severity: 'error' });
    }
  }

  if (input.isMultiPort && input.sourceType !== 'dc_direct') {
    issues.push({ code: 'MULTIPORT_REBOOT_RISK', severity: 'warning' });
  }

  if (requiredW > 0 && requiredW < 3.0 && input.sourceType !== 'dc_direct') {
    issues.push({ code: 'LOW_LOAD_AUTO_SHUTOFF', severity: 'warning' });
  }

  if (input.cablePlug !== input.devicePlug) {
    issues.push({ code: 'BARREL_PLUG_MISMATCH', severity: 'error' });
  }

  if (input.cablePolarity !== input.devicePolarity) {
    issues.push({ code: 'REVERSE_POLARITY_DANGER', severity: 'critical' });
  }

  const hasHardFailure = issues.some((i) => i.severity === 'error' || i.severity === 'critical');
  const status = hasHardFailure
    ? 'INCOMPATIBLE'
    : issues.length > 0
      ? 'WARNING'
      : 'COMPATIBLE';

  return {
    status,
    maxOutputW,
    maxOutputA,
    requiredW,
    multimeterCheckRequired: true,
    ppsCappedAt11V,
    issues,
  };
}

export function evaluatePowerbankPdCompatibility(
  input: import('./types.js').PowerbankPdInput,
): import('./types.js').PowerbankPdResult {
  const mah = Number.isFinite(input.powerbankMah) && input.powerbankMah > 0 ? input.powerbankMah : 0;
  const maxPortW = Number.isFinite(input.maxPortW) && input.maxPortW > 0 ? input.maxPortW : 0;
  const eff =
    input.conversionEff !== undefined && Number.isFinite(input.conversionEff)
      ? Math.min(0.95, Math.max(0.5, input.conversionEff))
      : 0.85;
  const targetLaptopW =
    Number.isFinite(input.targetLaptopW) && input.targetLaptopW > 0 ? input.targetLaptopW : 0;
  const targetRouterW =
    Number.isFinite(input.targetRouterW) && input.targetRouterW > 0 ? input.targetRouterW : 0;

  const usableWh = ((mah * 3.7) / 1000) * eff;
  const laptopCompatible = input.supports20vPd && maxPortW >= targetLaptopW && targetLaptopW > 0;
  const routerCompatible = input.supports12vPdo && maxPortW >= targetRouterW && targetRouterW > 0;

  return {
    usableWh,
    laptopCompatible,
    routerCompatible,
    laptopRuntimeHours: targetLaptopW > 0 ? usableWh / targetLaptopW : null,
    routerRuntimeHours: targetRouterW > 0 ? usableWh / targetRouterW : null,
  };
}
