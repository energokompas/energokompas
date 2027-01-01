import type { EngineerDict } from './types.js';

export const engineerEn: EngineerDict = {
  septicAeratorBtn: '+ Septic aerator (80 W)',
  septicPumpBtn: '+ Sewage / drainage pump (750 W)',
  loadAerator: 'Septic aerator (continuous)',
  loadFecalPump: 'Sewage / drainage pump',
  solidFuelTitle: 'Solid-Fuel Boiler: Boil-Over Window & Burnout UPS',
  solidFuelSubtitle: 'Time to 100 °C if pump stops plus minimum UPS Wh for a full fuel burnout',
  solidFuelJacketLabel: 'Water jacket volume (L)',
  solidFuelWaterTempLabel: 'Current supply temp (°C)',
  solidFuelHeatKwLabel: 'Residual thermal output (kW)',
  solidFuelPumpWLabel: 'Circulation pump (W)',
  solidFuelBurnoutHLabel: 'Fuel burnout time (h)',
  solidFuelMinutesResult: 'Estimated time to boiling (100 °C)',
  solidFuelUpsResult: 'Minimum UPS capacity for burnout',
  solidFuelRapidWarn:
    'Rapid boil risk (under 15 min): without an active circulation pump or natural gravity loop, coolant can boil before fuel burns out.',
  solidFuelSafeHint:
    'Estimated margin exceeds 15 min, yet the circulation pump must stay on a pure-sine UPS throughout the full burnout cycle.',
  solidFuelDisclaimer:
    'Educational thermodynamics Q = m × c × ΔT only. Safety relief valves and piping must follow the boiler manual via a certified installer.',
  lightWindowTitle: 'Light-Window Planner (Washer, Boiler, Station)',
  lightWindowSubtitle: 'Verify sequential tasks fit inside Y grid hours without overloading your line limit',
  lightWindowOnHLabel: 'Grid power slot (h)',
  lightWindowLineLimitLabel: 'User socket / branch limit (kW)',
  lightWindowWasherHLabel: 'Washer cycle (h)',
  lightWindowWasherKwLabel: 'Washer peak (kW)',
  lightWindowBoilerLLabel: 'Boiler tank (L, 0 = off)',
  lightWindowBoilerKwLabel: 'Boiler element (kW)',
  lightWindowDeltaTLabel: 'Water temp rise ΔT (°C)',
  lightWindowStationHLabel: 'Station recharge (h)',
  lightWindowStationKwLabel: 'Station charge draw (kW)',
  lightWindowBoilerTimeLabel: 'Boiler heat-up',
  lightWindowSeqTotalLabel: 'Sequential task time',
  lightWindowFitsOk: 'All tasks fit sequentially inside available grid power time.',
  lightWindowFitsNo: 'Window too short for sequential run: defer non-urgent loads or split across windows.',
  lightWindowPeakKwLabel: 'If run simultaneously',
  lightWindowLineOk: 'Within your entered branch/socket limit.',
  lightWindowLineOver:
    'Caution: simultaneous startup exceeds your entered limit! Stagger boiler and washer.',
  lightWindowNoPanelNote:
    'Reference against your entered kW limit only; panel wiring schematics and conductor gauges are excluded.',
};
