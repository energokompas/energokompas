export type BatteryChemistry = 'LiFePO4' | 'NMC' | 'AGM';
export type EnergyCoeffMode = 'basic' | 'strict' | 'custom';
export type CableSourceType = 'usb_a_boost' | 'usb_c_pd' | 'dc_direct';
export type BarrelPlugType = '5.5x2.1' | '5.5x2.5';
export type DcPolarity = 'center_positive' | 'center_negative';

export interface ChemistrySpec {
  readonly defaultDod: number;
  readonly defaultSoh: number;
  readonly cMaxRate: number;
  readonly fTaper: number;
  readonly blocksColdCharge: boolean;
  readonly offSeasonTargetSocRange: readonly [number, number];
  readonly offSeasonDefaultSoc: number;
  readonly offSeasonMinSafeSoc: number;
  readonly offSeasonSelfDischargePerMo: number;
}

export interface UsableEnergyInput {
  readonly capacityWh: number;
  readonly chemistry: BatteryChemistry;
  readonly dod: number;
  readonly soh: number;
  readonly tempC: number;
  readonly hasSelfHeating: boolean;
}

export interface UsableEnergyResult {
  readonly usableWh: number;
  readonly kT: number;
  readonly chargeBlocked: boolean;
  readonly coldChargeCaution: boolean;
  readonly coldChargeSoftWarning: boolean;
  readonly agmFreezeWarning: boolean;
  readonly highTempWarning: boolean;
}

export interface PowerbankInput {
  readonly capacityMah: number;
  readonly cellVoltageV: number;
  readonly efficiency: number;
  readonly soh: number;
  readonly tempC: number;
}

export interface PowerbankResult {
  readonly nominalWh: number;
  readonly realisticWh: number;
  readonly conservativeWh: number;
  readonly kT: number;
}

export interface AutonomyInput {
  readonly capacityWh: number;
  readonly chemistry: BatteryChemistry;
  readonly dod: number;
  readonly soh: number;
  readonly tempC: number;
  readonly acEff: number;
  readonly dcEff: number;
  readonly idleW: number;
  readonly dcIdleW?: number;
  readonly peukertExponent?: number;
  readonly acLoadW: number;
  readonly dcLoadW: number;
  readonly mode?: EnergyCoeffMode;
}

export interface AutonomyChannelResult {
  readonly realisticHours: number | null;
  readonly conservativeHours: number | null;
  readonly batteryDrawRealisticW: number;
  readonly batteryDrawConservativeW: number;
}

export interface AutonomyResult {
  readonly usableWhRealistic: number;
  readonly usableWhConservative: number;
  readonly kT: number;
  readonly ac: AutonomyChannelResult;
  readonly dc: AutonomyChannelResult;
  readonly combined: AutonomyChannelResult;
  readonly dcGainOverAcPct: number | null;
  readonly appliedCoeffs: {
    readonly acEff: number;
    readonly dcEff: number;
    readonly idleW: number;
    readonly dcIdleW: number;
    readonly soh: number;
    readonly acEffCons: number;
    readonly dcEffCons: number;
    readonly idleWCons: number;
    readonly dcIdleWCons: number;
    readonly sohCons: number;
  };
}

export interface InverterLoadItem {
  readonly id: string;
  readonly watts: number;
  readonly surgeMultiplier: number;
  readonly enabled: boolean;
}

export interface InverterCheckInput {
  readonly ratedContinuousW: number;
  readonly ratedSurgeW: number;
  readonly loads: readonly InverterLoadItem[];
}

export interface InverterCheckResult {
  readonly continuousW: number;
  readonly worstCaseSurgeW: number;
  readonly continuousOk: boolean;
  readonly surgeOk: boolean;
  readonly continuousPct: number | null;
  readonly surgePct: number | null;
  readonly worstSurgeLoadId: string | null;
}

export type ErbChargerSpec =
  | { readonly mode: 'ac'; readonly acChargeW: number; readonly chargeEff: number }
  | { readonly mode: 'dc'; readonly dcChargeW: number };

export interface ErbInput {
  readonly capacityWh: number;
  readonly usableWh: number;
  readonly chemistry: BatteryChemistry;
  readonly tempC: number;
  readonly hasSelfHeating: boolean;
  readonly offHours: number;
  readonly onHours: number;
  readonly avgBatteryDrawW: number;
  readonly charger: ErbChargerSpec;
  readonly solarExtraChargeW?: number;
  readonly mode?: EnergyCoeffMode;
}

export interface ErbResult {
  readonly chargeBlocked: boolean;
  readonly coldChargeCaution: boolean;
  readonly coldChargeSoftWarning: boolean;
  readonly energyConsumedWh: number;
  readonly effectiveChargeW: number;
  readonly energyChargedWh: number;
  readonly fullChargeHours: number | null;
  readonly recoveryRatio: number | null;
  readonly erbPct: number;
  readonly survivableOutages: number | null;
}

export type CableIssueCode =
  | 'USB_A_BOOST_OVERCURRENT'
  | 'PD_NO_12V_PDO'
  | 'PD_INSUFFICIENT_POWER'
  | 'MULTIPORT_REBOOT_RISK'
  | 'LOW_LOAD_AUTO_SHUTOFF'
  | 'BARREL_PLUG_MISMATCH'
  | 'REVERSE_POLARITY_DANGER';

export type CableIssueSeverity = 'warning' | 'error' | 'critical';

export interface CableIssue {
  readonly code: CableIssueCode;
  readonly severity: CableIssueSeverity;
}

export interface CableCheckInput {
  readonly sourceType: CableSourceType;
  readonly targetVoltageV: number;
  readonly deviceRequiredA: number;
  readonly usbAInputV: number;
  readonly usbAMaxA: number;
  readonly boostEff: number;
  readonly supports12vPdo: boolean;
  readonly ppsMaxV: number | null;
  readonly pdMaxW: number;
  readonly isMultiPort: boolean;
  readonly cablePlug: BarrelPlugType;
  readonly devicePlug: BarrelPlugType;
  readonly cablePolarity: DcPolarity;
  readonly devicePolarity: DcPolarity;
}

export interface CableCheckResult {
  readonly status: 'COMPATIBLE' | 'WARNING' | 'INCOMPATIBLE';
  readonly maxOutputW: number | null;
  readonly maxOutputA: number | null;
  readonly requiredW: number;
  readonly multimeterCheckRequired: true;
  readonly ppsCappedAt11V: boolean;
  readonly issues: readonly CableIssue[];
}

export interface PowerbankPdInput {
  readonly powerbankMah: number;
  readonly maxPortW: number;
  readonly supports20vPd: boolean;
  readonly supports12vPdo: boolean;
  readonly targetLaptopW: number;
  readonly targetRouterW: number;
  readonly conversionEff?: number;
}

export interface PowerbankPdResult {
  readonly usableWh: number;
  readonly laptopCompatible: boolean;
  readonly routerCompatible: boolean;
  readonly laptopRuntimeHours: number | null;
  readonly routerRuntimeHours: number | null;
}
