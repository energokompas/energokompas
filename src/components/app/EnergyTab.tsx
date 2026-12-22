import { useEffect, useState } from 'react';
import {
  CHEMISTRY_DEFAULTS,
  calculateAutonomy,
  calculateErb,
  calculatePowerbankWh,
  calculateUsableEnergyWh,
  checkCableCompatibility,
  checkInverterLoad,
  evaluatePowerReturnTimer,
} from '../../core/energy/index.js';
import {
  calculate24hAbstractPlan,
  calculateColdVocV,
  estimatePortableSolarWh,
  type SolarCloudCover,
  type SolarSeason,
} from '../../core/v2/index.js';
import { calculateBottleneck, calculateWaterReserve } from '../../core/resources/index.js';
import type {
  BatteryChemistry,
  EnergyCoeffMode,
} from '../../core/energy/types.js';
import { encodeSnapshotHash, formatParentViberMessage } from '../../core/state/index.js';
import { AlertBanner } from './AlertBanner.js';
import { EnergyCableBoilerSection } from './EnergyCableBoilerSection.js';
import { EnergyV2Accordions } from './EnergyV2Accordions.js';
import { FormulaDetails } from './FormulaDetails.js';
import { shareOrCopyText } from './inAppWebView.js';
import { ModeTabs } from './ModeTabs.js';
import { NumericInput } from './NumericInput.js';
import { SmartAccordion } from './SmartAccordion.js';
import { useApp } from './stateContext.js';

function formatHumanHours(hours: number, hUnit: string, mUnit: string): string {
  if (hours <= 0) return `0 ${mUnit}`;
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} ${mUnit}`;
  const stepMin = hours < 10 ? 5 : 10;
  const roundedMin = Math.round((hours * 60) / stepMin) * stepMin;
  const hrs = Math.floor(roundedMin / 60);
  const mins = roundedMin % 60;
  return mins === 0 ? `${hrs} ${hUnit}` : `${hrs} ${hUnit} ${mins} ${mUnit}`;
}

function formatHumanRange(
  cons: number | null,
  real: number | null,
  hUnit: string,
  mUnit: string,
): string {
  if (cons === null || real === null) return '—';
  const a = formatHumanHours(cons, hUnit, mUnit);
  const b = formatHumanHours(real, hUnit, mUnit);
  return a === b ? a : `${a} – ${b}`;
}

export function EnergyTab({
  isParentsScenario = false,
}: {
  readonly isParentsScenario?: boolean;
} = {}) {
  const { state, dispatch, dict, lastPresetId } = useApp();
  const isSimple = state.uiMode === 'simple';
  const [snapCopied, setSnapCopied] = useState(false);
  const [openInvSeq, setOpenInvSeq] = useState(0);
  const [openCableSeq, setOpenCableSeq] = useState(0);
  const [familyCopied, setFamilyCopied] = useState(false);
  const [viberCopied, setViberCopied] = useState(false);
  const [simpleProfileId, setSimpleProfileId] = useState<string | null>(null);
  const [seniorEditOpen, setSeniorEditOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const e = state.energy;

  useEffect(() => {
    if (e.powerReturnStartedAtMs === null || e.powerReturnStartedAtMs === undefined) {
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [e.powerReturnStartedAtMs]);

  useEffect(() => {
    if (lastPresetId === 'boiler-ups') {
      setOpenInvSeq((n) => n + 1);
      window.setTimeout(() => {
        document.getElementById('acc-inverter')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (lastPresetId === 'power-return-5m') {
      window.setTimeout(() => {
        document.getElementById('power-return-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [lastPresetId]);

  const powerReturnTimer = evaluatePowerReturnTimer({
    startedAtMs: e.powerReturnStartedAtMs ?? null,
    nowMs,
  });
  const formatMmSs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };
  const seniorFocused = isSimple && isParentsScenario;
  const spec = CHEMISTRY_DEFAULTS[e.chemistry];
  const coldVoc = calculateColdVocV({
    vocStcV: state.v2.solarVocStcV,
    tempC: state.v2.solarColdTempC,
    mpptMaxV: state.v2.solarMpptMaxV,
  });

  const usable = calculateUsableEnergyWh({
    capacityWh: e.capacityWh,
    chemistry: e.chemistry,
    dod: e.dod,
    soh: e.soh,
    tempC: e.tempC,
    hasSelfHeating: e.hasSelfHeating,
  });

  const autonomy = calculateAutonomy({
    capacityWh: e.capacityWh,
    chemistry: e.chemistry,
    dod: e.dod,
    soh: e.soh,
    tempC: e.tempC,
    acEff: e.acEff,
    dcEff: e.dcEff,
    idleW: e.idleW,
    dcIdleW: e.dcIdleW,
    peukertExponent: e.peukertExponent,
    acLoadW: e.acLoadW,
    dcLoadW: e.xponLoadW,
    mode: e.coeffMode,
  });

  const pb = calculatePowerbankWh({
    capacityMah: e.powerbankMah,
    cellVoltageV: e.powerbankCellV,
    efficiency: e.powerbankEff,
    soh: e.powerbankSoh,
    tempC: e.tempC,
  });

  const inv = checkInverterLoad({
    ratedContinuousW: e.inverterContinuousW,
    ratedSurgeW: e.inverterSurgeW,
    loads: e.inverterLoads,
  });

  const solarEstimate = estimatePortableSolarWh({
    ratedPanelW: state.v2.solarRatedW,
    season: state.v2.solarSeason,
    cloudCover: state.v2.solarCloudCover,
    sunHoursWindow: state.v2.solarSunHoursWindow,
  });

  const erb = calculateErb({
    capacityWh: e.capacityWh,
    usableWh: usable.usableWh,
    chemistry: e.chemistry,
    tempC: e.tempC,
    hasSelfHeating: e.hasSelfHeating,
    offHours: e.offHours,
    onHours: e.onHours,
    avgBatteryDrawW: e.erbDrawW,
    charger:
      e.chargeMode === 'ac'
        ? { mode: 'ac', acChargeW: e.acChargeW, chargeEff: e.chargeEff }
        : { mode: 'dc', dcChargeW: e.dcChargeW },
    solarExtraChargeW: state.v2.solarEnabled ? solarEstimate.avgSolarChargeW : 0,
    mode: e.coeffMode,
  });

  const cable = checkCableCompatibility(e.cable);

  const waterSummary = calculateWaterReserve({
    preset: state.resources.waterPreset,
    viewMode: state.resources.waterViewMode,
    adults: state.resources.adults,
    childrenAndNursing: state.resources.childrenAndNursing,
    petsWeightKg: state.resources.petsWeightKg ?? 0,
    ambientTempC: state.resources.ambientTempC,
    sealedBottledL: state.resources.sealedBottledL,
    tapDrinkingL: state.resources.tapDrinkingL,
    tapWaterAgeHours: state.resources.tapWaterAgeHours,
    technicalWaterL: state.resources.technicalWaterL,
  });
  const bottleneckSummary = calculateBottleneck({
    electricityHours: autonomy.ac.conservativeHours,
    connectivityHours: autonomy.dc.realisticHours,
    waterDrinkingDays: waterSummary.drinkingDays,
  });

  const plan24 = calculate24hAbstractPlan({
    offSlots: state.v2.abstractOffSlots,
    usableWh: usable.usableWh,
    offLoadDrawW: e.erbDrawW,
    chargePerHourWh: erb.effectiveChargeW,
    startSocPct: 100,
  });

  const isEnergyModified =
    e.coeffMode !== 'basic' ||
    e.dod !== spec.defaultDod ||
    e.soh !== spec.defaultSoh ||
    e.acEff !== 0.85 ||
    e.dcEff !== 0.93 ||
    e.idleW !== 15;

  const maxCompareHours = Math.max(
    autonomy.ac.realisticHours ?? 0,
    autonomy.dc.realisticHours ?? 0,
    1,
  );
  const acBarPct = Math.min(100, ((autonomy.ac.realisticHours ?? 0) / maxCompareHours) * 100);
  const dcBarPct = Math.min(100, ((autonomy.dc.realisticHours ?? 0) / maxCompareHours) * 100);

  const loadLabel = (key: string): string => {
    if (key === 'loadBoiler') return dict.loadBoiler;
    if (key === 'loadPump') return dict.loadPump;
    if (key === 'loadFridge') return dict.loadFridge;
    if (key === 'boreholePresetBtn') return dict.boreholePresetBtn.replace(/^\+\s*/, '');
    return dict.loadCustom;
  };

  const applyQuickStation = (chemistry: BatteryChemistry, capacityWh: number) => {
    setSimpleProfileId(null);
    dispatch({ type: 'SET_CHEMISTRY', chemistry });
    dispatch({
      type: 'PATCH_ENERGY',
      patch: {
        capacityWh,
        chargeMode: chemistry === 'AGM' ? 'dc' : 'ac',
      },
    });
  };

  const applySimpleProfile = (
    profileId: string,
    chemistry: BatteryChemistry,
    capacityWh: number,
    acLoadW: number,
    xponLoadW: number,
  ) => {
    setSimpleProfileId(profileId);
    dispatch({ type: 'SET_CHEMISTRY', chemistry });
    dispatch({
      type: 'PATCH_ENERGY',
      patch: {
        capacityWh,
        acLoadW,
        xponLoadW,
        chargeMode: chemistry === 'AGM' ? 'dc' : 'ac',
      },
    });
  };

  const inverterAllOk = inv.continuousOk && inv.surgeOk;
  const whUnit = dict.whUnit;

  const scrollSmoothTo = (targetId: string, focusId?: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
      if (focusId) {
        document.getElementById(focusId)?.focus({ preventScroll: true });
      }
    });
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {dict.energyTitle}
        </h1>
        <p className="text-base text-muted leading-relaxed">{dict.energyIntro}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        {/* Right sticky column on desktop: Instant Hero KPI & Parents 60+ card */}
        <div className="order-1 space-y-4 lg:sticky lg:top-[84px] lg:order-2">
          {isParentsScenario && (
            <section className="surface-card flex flex-wrap items-center justify-between gap-2 border-2 border-[var(--accent-primary)] p-4">
              <strong className="text-sm font-extrabold">{dict.familyProfileTitle}</strong>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'SET_TAB', tab: 'resources' });
                    window.dispatchEvent(new CustomEvent('ek:resources-subtab', { detail: 'water' }));
                    window.setTimeout(() => {
                      document.getElementById('fridge-card-section')?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }, 80);
                  }}
                  className="btn-primary text-xs sm:text-sm"
                >
                  {dict.fridgeCardPrintBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/${dict.locale}/${encodeSnapshotHash(state)}`;
                    void navigator.clipboard
                      ?.writeText(url)
                      .then(() => setSnapCopied(true))
                      .catch(() => setSnapCopied(false));
                  }}
                  className="btn-secondary text-xs sm:text-sm"
                >
                  {snapCopied ? dict.familyProfileCopied : dict.copySnapshotSafariBtn}
                </button>
              </div>
            </section>
          )}

          {/* Executive Hero Summary Dashboard — Instant Plain-Language Answer */}
          <section className="hero-dashboard space-y-4" aria-labelledby="hero-summary-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="hero-summary-heading" className="text-sm font-bold uppercase tracking-wider text-muted">
                {dict.summaryHeroTitle}
              </h2>
              <span className="text-xs text-muted">{dict.rangeHint}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="metric-hero flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-muted">{dict.acRuntimeLabel}</div>
                  <div className="whitespace-nowrap text-xl font-extrabold leading-tight tracking-tight tabular-nums sm:text-2xl">
                    {autonomy.ac.conservativeHours !== null && autonomy.ac.realisticHours !== null
                      ? `${autonomy.ac.conservativeHours.toFixed(1)} – ${autonomy.ac.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                      : '—'}
                  </div>
                  {autonomy.ac.conservativeHours !== null && autonomy.ac.realisticHours !== null && (
                    <div className="text-xs text-muted tabular-nums">
                      {formatHumanRange(
                        autonomy.ac.conservativeHours,
                        autonomy.ac.realisticHours,
                        dict.bottleneckUnitHours,
                        dict.minutesUnit,
                      )}{' '}
                      ·{' '}
                      {!isSimple && (
                        <>
                          {autonomy.ac.conservativeHours.toFixed(2)}–
                          {autonomy.ac.realisticHours.toFixed(2)} {dict.bottleneckUnitHours} ·{' '}
                        </>
                      )}
                      {dict.forLoadPrefix} {e.acLoadW} {dict.wattsUnit}
                    </div>
                  )}
                </div>
                <progress
                  className="ek-progress"
                  value={acBarPct}
                  max={100}
                  aria-label={dict.acRuntimeLabel}
                />
              </div>

              <div className="metric-hero-accent flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-[var(--accent-primary)]">
                      {dict.dcRuntimeLabel}
                    </span>
                    {autonomy.dcGainOverAcPct !== null && (
                      <span className="status-pill-ok shrink-0 tabular-nums">
                        {autonomy.dcGainOverAcPct >= 0 ? '+' : ''}
                        {autonomy.dcGainOverAcPct.toFixed(1)}%
                      </span>
                    )}
                  </div>
                  <div className="whitespace-nowrap text-xl font-extrabold leading-tight tracking-tight text-[var(--accent-primary)] tabular-nums sm:text-2xl">
                    {autonomy.dc.conservativeHours !== null && autonomy.dc.realisticHours !== null
                      ? `${autonomy.dc.conservativeHours.toFixed(1)} – ${autonomy.dc.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                      : '—'}
                  </div>
                  {autonomy.dc.conservativeHours !== null && autonomy.dc.realisticHours !== null && (
                    <div className="text-xs text-muted tabular-nums">
                      {formatHumanRange(
                        autonomy.dc.conservativeHours,
                        autonomy.dc.realisticHours,
                        dict.bottleneckUnitHours,
                        dict.minutesUnit,
                      )}{' '}
                      ·{' '}
                      {!isSimple && (
                        <>
                          {autonomy.dc.conservativeHours.toFixed(2)}–
                          {autonomy.dc.realisticHours.toFixed(2)} {dict.bottleneckUnitHours} ·{' '}
                        </>
                      )}
                      {dict.forLoadPrefix} {e.xponLoadW} {dict.wattsUnit}
                    </div>
                  )}
                </div>
                <progress
                  className="ek-progress ek-progress-accent"
                  value={dcBarPct}
                  max={100}
                  aria-label={dict.dcRuntimeLabel}
                />
              </div>

              <div className="metric-hero flex flex-col justify-between gap-1.5 sm:col-span-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-muted">{dict.usableEnergyLabel}</span>
                  <span className="text-xs text-muted tabular-nums">
                    {e.chemistry} · {e.capacityWh} {whUnit} · {e.tempC} °C
                  </span>
                </div>
                <div className="text-xl font-extrabold leading-tight tabular-nums sm:text-2xl">
                  {autonomy.usableWhConservative.toFixed(0)} – {autonomy.usableWhRealistic.toFixed(0)}{' '}
                  {whUnit}
                </div>
              </div>

              {/* Integrated Drinking Water Reserve Vital (replaces desktop BottleneckStrip duplication) */}
              <div
                className={
                  bottleneckSummary.bottleneck === 'water'
                    ? 'alert-warn flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 sm:col-span-2'
                    : 'surface-elevated flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 sm:col-span-2'
                }
              >
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <svg className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true">
                    <use href="#ic-water" />
                  </svg>
                  <span className="font-semibold text-muted">{dict.bottleneckWater}:</span>
                  <strong className="font-extrabold tabular-nums">
                    {waterSummary.drinkingDays !== null
                      ? `${waterSummary.drinkingDays.toFixed(1)} ${dict.bottleneckUnitDays}`
                      : '—'}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: 'SET_TAB', tab: 'resources' });
                    window.dispatchEvent(new CustomEvent('ek:resources-subtab', { detail: 'water' }));
                    window.requestAnimationFrame(() => {
                      window.requestAnimationFrame(() => {
                        document.getElementById('water-heading')?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      });
                    });
                  }}
                  className="btn-secondary min-h-[48px] px-3 text-xs font-bold"
                >
                  {dict.heroWaterToResourcesBtn} →
                </button>
              </div>
            </div>

            {!isSimple && (
              <div className="grid gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => scrollSmoothTo('acdc-heading', 'en-acload')}
                  className="btn-secondary whitespace-nowrap px-2 py-2 text-[11px] xl:text-xs"
                >
                  {dict.jumpChangeLoad}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenInvSeq((n) => n + 1);
                    window.setTimeout(() => scrollSmoothTo('acc-inverter'), 40);
                  }}
                  className="btn-secondary whitespace-nowrap px-2 py-2 text-[11px] xl:text-xs"
                >
                  {dict.jumpCheckFridge}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenCableSeq((n) => n + 1);
                    window.setTimeout(() => scrollSmoothTo('acc-cable'), 40);
                  }}
                  className="btn-secondary whitespace-nowrap px-2 py-2 text-[11px] xl:text-xs"
                >
                  {dict.jumpCheckCable}
                </button>
              </div>
            )}

            {usable.chargeBlocked && (
              <AlertBanner tier="danger" badge={dict.alertBadgeDanger}>
                <span className="font-semibold">{dict.coldChargeBlockedAlert}</span>
              </AlertBanner>
            )}

            {usable.coldChargeCaution && (
              <AlertBanner tier="warn" badge={dict.alertBadgeWarn} role="status">
                <span className="font-semibold">{dict.coldChargeCautionAlert}</span>
              </AlertBanner>
            )}

            {usable.coldChargeSoftWarning && (
              <AlertBanner tier="warn" badge={dict.alertBadgeWarn} role="status">
                {dict.coldChargeSoftWarningAlert}
              </AlertBanner>
            )}

            {usable.agmFreezeWarning && (
              <AlertBanner tier="danger" badge={dict.alertBadgeDanger}>
                <span className="font-semibold">{dict.agmFreezeAlert}</span>
              </AlertBanner>
            )}

            {usable.highTempWarning && (
              <AlertBanner tier="warn" badge={dict.alertBadgeWarn} role="status">
                {dict.highTempWarningAlert}
              </AlertBanner>
            )}
          </section>
        </div>

        {/* Left column on desktop: Step 1 & Step 2 inputs */}
        <div className="order-2 space-y-5 lg:order-1">
          {/* Step 1 & Step 2: Collapsed under explicit edit toggle when Focused Family Card (60+) is active */}
          <details
            className="space-y-6"
            open={!seniorFocused || seniorEditOpen}
            onToggle={(ev) => {
              if (seniorFocused) setSeniorEditOpen(ev.currentTarget.open);
            }}
          >
        <summary
          className={
            seniorFocused
              ? 'btn-secondary w-full cursor-pointer justify-between text-sm font-bold list-none'
              : 'sr-only'
          }
        >
          <span>{seniorEditOpen ? dict.seniorCardDoneBtn : dict.seniorCardEditBtn}</span>
          <span aria-hidden="true">{seniorEditOpen ? '▴' : '▾'}</span>
        </summary>

        {/* Step 1 (Always Open): Your Power Station / Battery */}
        <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="station-heading">
        <div className="flex items-start gap-3">
          <span className="step-badge" aria-hidden="true">
            1
          </span>
          <div className="space-y-0.5">
            <h2 id="station-heading" className="text-lg font-bold sm:text-xl">
              {dict.stationSectionTitle}
            </h2>
            <p className="text-sm text-muted">
              {isSimple ? dict.simplePresetGroupLabel : dict.quickPresetsLabel}
            </p>
          </div>
        </div>

        {isSimple ? (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(
              [
                ['router-phone', '#ic-wifi', dict.simplePresetRouterPhone, 'LiFePO4', 300, 10, 12],
                ['fridge-boiler', '#ic-fridge', dict.simplePresetFridgeBoiler, 'LiFePO4', 1000, 160, 12],
                ['workday', '#ic-laptop', dict.simplePresetWorkday, 'LiFePO4', 1500, 75, 12],
                ['house', '#ic-battery', dict.simplePresetHouse, 'LiFePO4', 5000, 400, 15],
              ] as const
            ).map(([id, icon, label, chem, wh, acW, dcW]) => {
              const active = simpleProfileId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => applySimpleProfile(id, chem, wh, acW, dcW)}
                  className={
                    active
                      ? 'preset-tile preset-tile-active text-xs sm:text-sm font-bold'
                      : 'preset-tile text-xs sm:text-sm font-semibold'
                  }
                >
                  <svg className="h-5 w-5 shrink-0 opacity-85" aria-hidden="true">
                    <use href={icon} />
                  </svg>
                  <span className="min-w-0 leading-snug">{label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                ['LiFePO4', 300, dict.presetStationSmall],
                ['LiFePO4', 512, dict.presetStationMedium],
                ['LiFePO4', 1024, dict.presetStationLarge],
                ['AGM', 1200, dict.presetBatteryAgm],
              ] as const
            ).map(([chem, wh, label]) => {
              const active = e.chemistry === chem && e.capacityWh === wh;
              return (
                <button
                  key={`${chem}-${wh}`}
                  type="button"
                  onClick={() => applyQuickStation(chem, wh)}
                  className={
                    active
                      ? 'preset-tile preset-tile-active text-xs sm:text-sm font-bold'
                      : 'preset-tile text-xs sm:text-sm font-semibold'
                  }
                >
                  <svg className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true">
                    <use href="#ic-battery" />
                  </svg>
                  <span className="min-w-0 leading-snug">{label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid items-start gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="en-chem" className="mb-1 block text-sm font-semibold">
              {dict.chemistryLabel}
            </label>
            <select
              id="en-chem"
              value={e.chemistry}
              onChange={(ev) =>
                dispatch({ type: 'SET_CHEMISTRY', chemistry: ev.target.value as BatteryChemistry })
              }
              className="field-input"
            >
              <option value="LiFePO4">{dict.chemLfpOption}</option>
              <option value="NMC">{dict.chemNmcOption}</option>
              <option value="AGM">{dict.chemAgmOption}</option>
            </select>
            {!isSimple && (
              <p className="field-hint tabular-nums">
                DoD {(spec.defaultDod * 100).toFixed(0)}% · SoH {(spec.defaultSoh * 100).toFixed(0)}%
              </p>
            )}
          </div>

          <div>
            <label htmlFor="en-cap" className="mb-1 block text-sm font-semibold">
              {dict.capacityWhLabel}
            </label>
            <NumericInput
              id="en-cap"
              min={10}
              max={50000}
              step={10}
              steppers
              value={e.capacityWh}
              onChange={(capacityWh) => dispatch({ type: 'PATCH_ENERGY', patch: { capacityWh } })}
              className="field-input h-12"
            />
            <div className="mt-1">
              <input
                type="range"
                min={100}
                max={3000}
                step={10}
                value={Math.min(3000, Math.max(100, e.capacityWh))}
                aria-label={`${dict.capacityWhLabel} slider`}
                onChange={(ev) =>
                  dispatch({ type: 'PATCH_ENERGY', patch: { capacityWh: Number(ev.target.value) } })
                }
                className="ek-slider"
              />
              <div className="flex justify-between text-[11px] text-muted tabular-nums">
                <span>100</span>
                <span>3000 {whUnit}</span>
              </div>
            </div>
            <p className="field-hint">{dict.capacityHint}</p>
          </div>

          <div>
            <label htmlFor="en-temp" className="mb-1 block text-sm font-semibold">
              {dict.tempCLabel}
            </label>
            <NumericInput
              id="en-temp"
              min={-30}
              max={50}
              step={1}
              value={e.tempC}
              onChange={(tempC) => dispatch({ type: 'PATCH_ENERGY', patch: { tempC } })}
              className="field-input h-12"
            />
            <p className="field-hint">{dict.tempHint}</p>
          </div>
        </div>

        {isSimple && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-muted">{dict.sohSimpleLabel}</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  [0.95, dict.sohNewBtn],
                  [0.88, dict.sohMidBtn],
                  [0.78, dict.sohOldBtn],
                ] as const
              ).map(([sohVal, label]) => {
                const active = Math.abs(e.soh - sohVal) < 0.04;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { soh: sohVal } })}
                    className={
                      active ? 'btn-chip btn-chip-active px-2 text-xs' : 'btn-chip px-2 text-xs'
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <label className="tap-target inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              checked={e.hasSelfHeating}
              onChange={(ev) =>
                dispatch({ type: 'PATCH_ENERGY', patch: { hasSelfHeating: ev.target.checked } })
              }
              className="h-5 w-5"
            />
            <span>{dict.selfHeatingLabel}</span>
          </label>

          {usable.chargeBlocked && (
            <div className="alert-danger py-2.5 px-3.5 text-xs font-semibold sm:text-sm">
              {dict.coldChargeBlockedAlert}
            </div>
          )}

          {usable.highTempWarning && (
            <div className="alert-warn py-2.5 px-3.5 text-xs sm:text-sm">
              {dict.highTempWarningAlert}
            </div>
          )}
        </div>

        {!isSimple && (
          <div className="border-t border-[var(--border-hairline)] pt-4">
            <ModeTabs<EnergyCoeffMode>
              label={dict.stationSectionTitle}
              caption={dict.rangeHint}
              value={e.coeffMode}
              onChange={(mode) => dispatch({ type: 'SET_ENERGY_COEFF_MODE', mode })}
              options={[
                { value: 'basic', label: dict.modeBasic },
                { value: 'strict', label: dict.modeStrict },
                { value: 'custom', label: dict.modeCustom },
              ]}
              isModified={isEnergyModified}
              modifiedBadgeLabel={dict.customDeviationBadge}
              resetLabel={dict.resetDefaults}
              onReset={() => dispatch({ type: 'RESET_ENERGY_COEFFS' })}
            />
          </div>
        )}

        {!isSimple && e.coeffMode === 'custom' && (
          <div className="grid items-end gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-5">
            <div>
              <label htmlFor="en-dod" className="mb-1 block text-xs font-semibold text-muted">
                {dict.dodLabel}
              </label>
              <NumericInput
                id="en-dod"
                min={0.1}
                max={1}
                step={0.01}
                value={e.dod}
                onChange={(dod) => dispatch({ type: 'PATCH_ENERGY', patch: { dod } })}
              />
            </div>
            <div>
              <label htmlFor="en-soh" className="mb-1 block text-xs font-semibold text-muted">
                {dict.sohLabel}
              </label>
              <NumericInput
                id="en-soh"
                min={0.5}
                max={1}
                step={0.01}
                value={e.soh}
                onChange={(soh) => dispatch({ type: 'PATCH_ENERGY', patch: { soh } })}
              />
            </div>
            <div>
              <label htmlFor="en-aceff" className="mb-1 block text-xs font-semibold text-muted">
                {dict.acEffLabel}
              </label>
              <NumericInput
                id="en-aceff"
                min={0.65}
                max={0.98}
                step={0.01}
                value={e.acEff}
                onChange={(acEff) => dispatch({ type: 'PATCH_ENERGY', patch: { acEff } })}
              />
            </div>
            <div>
              <label htmlFor="en-dceff" className="mb-1 block text-xs font-semibold text-muted">
                {dict.dcEffLabel}
              </label>
              <NumericInput
                id="en-dceff"
                min={0.75}
                max={0.99}
                step={0.01}
                value={e.dcEff}
                onChange={(dcEff) => dispatch({ type: 'PATCH_ENERGY', patch: { dcEff } })}
              />
            </div>
            <div>
              <label htmlFor="en-idle" className="mb-1 block text-xs font-semibold text-muted">
                {dict.idleWLabel}
              </label>
              <NumericInput
                id="en-idle"
                min={0}
                max={200}
                step={1}
                value={e.idleW}
                onChange={(idleW) => dispatch({ type: 'PATCH_ENERGY', patch: { idleW } })}
              />
            </div>
            {e.chemistry === 'AGM' && (
              <div>
                <label htmlFor="en-peukert" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.peukertLabel}
                </label>
                <NumericInput
                  id="en-peukert"
                  min={1.05}
                  max={1.35}
                  step={0.01}
                  value={e.peukertExponent}
                  onChange={(peukertExponent) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { peukertExponent } })
                  }
                />
              </div>
            )}
          </div>
        )}

        <FormulaDetails summary={dict.formulaToggleLabel}>
          <p>
            <code>E_usable = capacityWh × DoD × SoH × kT({e.chemistry}, {e.tempC}°C)</code>
          </p>
          <p className="tabular-nums">
            {e.capacityWh} × {e.dod.toFixed(2)} × {autonomy.appliedCoeffs.soh.toFixed(2)} ×{' '}
            {autonomy.kT.toFixed(3)} ={' '}
            <strong>
              {autonomy.usableWhRealistic.toFixed(2)} {whUnit}
            </strong>{' '}
            ({dict.conservativeLabel}: {autonomy.usableWhConservative.toFixed(2)} {whUnit})
          </p>
        </FormulaDetails>
      </section>

      {/* Step 2 (Always Open): Load & 230V AC vs 12V DC */}
      <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="acdc-heading">
        <div className="flex items-start gap-3">
          <span className="step-badge" aria-hidden="true">
            2
          </span>
          <div className="space-y-0.5">
            <h2 id="acdc-heading" className="text-lg font-bold sm:text-xl">
              {dict.acVsDcTitle}
            </h2>
            <p className="text-sm text-muted leading-relaxed">{dict.acVsDcSubtitle}</p>
          </div>
        </div>

        <div className="grid items-start gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="en-acload" className="block text-sm font-semibold">
              {dict.acLoadLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  [15, '#ic-lamp', dict.presetLoadLightPhone],
                  [45, '#ic-laptop', dict.presetLoadLaptop],
                  [70, '#ic-bolt', dict.presetLoadTvLight],
                  [100, '#ic-fridge', dict.presetLoadFridgeBoiler],
                ] as const
              ).map(([w, icon, label]) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: w } })}
                  className={
                    e.acLoadW === w
                      ? 'preset-tile preset-tile-active text-xs font-bold'
                      : 'preset-tile text-xs font-semibold'
                  }
                >
                  <svg className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true">
                    <use href={icon} />
                  </svg>
                  <span className="min-w-0 leading-snug">{label}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: e.acLoadW + 10 } })}
                className="btn-chip px-2.5 text-xs whitespace-nowrap"
              >
                {dict.loadBuilderLedChip}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: e.acLoadW + 45 } })}
                className="btn-chip px-2.5 text-xs whitespace-nowrap"
              >
                {dict.loadBuilderLaptopChip}
              </button>
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: e.acLoadW + 120 } })
                }
                className="btn-chip px-2.5 text-xs whitespace-nowrap"
              >
                {dict.loadBuilderBoilerChip}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: 0 } })}
                className="btn-chip px-2.5 text-xs whitespace-nowrap"
              >
                {dict.loadBuilderClearChip}
              </button>
            </div>
            <NumericInput
              id="en-acload"
              min={0}
              max={10000}
              step={5}
              steppers
              value={e.acLoadW}
              onChange={(acLoadW) => dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW } })}
              className="field-input h-12"
            />
            <div>
              <input
                type="range"
                min={0}
                max={500}
                step={5}
                value={Math.min(500, Math.max(0, e.acLoadW))}
                aria-label={`${dict.acLoadLabel} slider`}
                onChange={(ev) =>
                  dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: Number(ev.target.value) } })
                }
                className="ek-slider"
              />
              <div className="flex justify-between text-[11px] text-muted tabular-nums">
                <span>0</span>
                <span>500 {dict.wattsUnit}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="en-xponload" className="block text-sm font-semibold">
              {dict.xponLoadLabel}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { xponLoadW: 6 } })}
                className={
                  e.xponLoadW === 6
                    ? 'btn-chip btn-chip-active px-2.5 text-xs'
                    : 'btn-chip px-2.5 text-xs'
                }
              >
                {dict.presetLoadRouter}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { xponLoadW: 12 } })}
                className={
                  e.xponLoadW === 12
                    ? 'btn-chip btn-chip-active px-2.5 text-xs'
                    : 'btn-chip px-2.5 text-xs'
                }
              >
                {dict.presetLoadXpon}
              </button>
            </div>
            <NumericInput
              id="en-xponload"
              min={0}
              max={200}
              step={1}
              steppers
              value={e.xponLoadW}
              onChange={(xponLoadW) => dispatch({ type: 'PATCH_ENERGY', patch: { xponLoadW } })}
              className="field-input h-12"
            />
            <p className="field-hint">{dict.xponHint}</p>
            <p className="field-hint">{dict.labelWattsHelper}</p>
            <div className="space-y-1 pt-1">
              <div className="text-xs font-semibold text-muted">{dict.dcIdleLabel}</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { dcIdleW: 0 } })}
                  className={
                    e.dcIdleW === 0
                      ? 'btn-chip btn-chip-active px-2.5 text-xs'
                      : 'btn-chip px-2.5 text-xs'
                  }
                >
                  {dict.dcIdleMiniUps}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { dcIdleW: 4 } })}
                  className={
                    e.dcIdleW > 0
                      ? 'btn-chip btn-chip-active px-2.5 text-xs'
                      : 'btn-chip px-2.5 text-xs'
                  }
                >
                  {dict.dcIdleStation}
                </button>
              </div>
            </div>
          </div>
        </div>

        <FormulaDetails summary={dict.formulaToggleLabel}>
          <p>
            <code>t_AC = E_usable / (idleW + acLoadW / acEff)</code>;{' '}
            <code>t_DC = E_usable / (dcLoadW / dcEff)</code>
          </p>
          {isSimple &&
            autonomy.ac.conservativeHours !== null &&
            autonomy.ac.realisticHours !== null && (
              <p className="tabular-nums">
                AC: {autonomy.ac.conservativeHours.toFixed(2)}–
                {autonomy.ac.realisticHours.toFixed(2)} {dict.bottleneckUnitHours}
                {autonomy.dc.conservativeHours !== null && autonomy.dc.realisticHours !== null
                  ? ` · DC: ${autonomy.dc.conservativeHours.toFixed(2)}–${autonomy.dc.realisticHours.toFixed(2)} ${dict.bottleneckUnitHours}`
                  : ''}
              </p>
            )}
          <p className="text-xs leading-relaxed text-muted">
            AC: idle {autonomy.appliedCoeffs.idleW.toFixed(1)} {dict.wattsUnit}, eff{' '}
            {autonomy.appliedCoeffs.acEff.toFixed(2)} ({dict.conservativeLabel}:{' '}
            {autonomy.appliedCoeffs.idleWCons.toFixed(1)} {dict.wattsUnit}, eff{' '}
            {autonomy.appliedCoeffs.acEffCons.toFixed(2)}). DC: eff{' '}
            {autonomy.appliedCoeffs.dcEff.toFixed(2)} ({dict.conservativeLabel}:{' '}
            {autonomy.appliedCoeffs.dcEffCons.toFixed(2)}).
          </p>
        </FormulaDetails>
      </section>
      </details>
        </div>
      </div>

      {isSimple ? (
        <div className="space-y-3 pt-1">
          <details className="surface-card overflow-hidden">
            <summary className="accordion-summary">
              <div className="font-bold leading-snug">{dict.boilerChecklistTitle}</div>
              <span className="accordion-chevron" aria-hidden="true">▾</span>
            </summary>
            <div className="accordion-body">
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                <li>{dict.boilerItemSine}</li>
                <li>{dict.boilerItemNeutral}</li>
                <li>{dict.boilerItemSurge}</li>
                <li className="font-semibold text-[var(--warn-title)]">{dict.boilerItGridNote}</li>
              </ul>
            </div>
          </details>

          <button
            type="button"
            onClick={() => {
              const urlBase = `${window.location.origin}/${dict.locale}/`;
              const msg = formatParentViberMessage({
                state,
                baseUrl: urlBase,
                introText: dict.sendParentsViberIntro,
                openInBrowserHint: dict.sendParentsOpenBrowserHint,
              });
              void shareOrCopyText({
                title: dict.siteName,
                text: msg,
              }).then((res) => {
                if (res === 'copied' || res === 'shared') {
                  setViberCopied(true);
                  window.setTimeout(() => setViberCopied(false), 3000);
                }
              });
            }}
            className="btn-primary w-full justify-center py-3 text-sm font-bold"
            aria-live="polite"
          >
            {viberCopied ? dict.sendParentsViberCopied : dict.sendParentsViberBtn}
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_UI_MODE', uiMode: 'expert' })}
            className="btn-secondary w-full justify-center py-3 text-sm font-bold"
          >
            {dict.showExpertToolsBtn}
          </button>
        </div>
      ) : (
      /* Progressive Disclosure: Additional Enterprise Tools with Live Status Pills */
      <div className="space-y-3 pt-2">
        <div className="space-y-0.5 px-1">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {dict.advancedToolsHeading}
          </h2>
          <p className="text-xs text-muted">{dict.advancedToolsHint}</p>
        </div>

        {/* Accordion 3: Powerbank mAh -> Wh */}
        <SmartAccordion>
          <summary className="accordion-summary accordion-summary-pill">
            <div className="flex min-w-0 items-start gap-3 sm:items-center">
              <span className="step-badge" aria-hidden="true">
                3
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-bold leading-snug">{dict.powerbankTitle}</div>
                <div className="text-xs leading-relaxed text-muted">{dict.powerbankSubtitle}</div>
              </div>
            </div>
            <div className="col-start-1 pl-11 sm:col-auto sm:pl-0">
              <span className="status-pill-neutral tabular-nums">
                {pb.conservativeWh.toFixed(1)} — {pb.realisticWh.toFixed(1)} {whUnit}
              </span>
            </div>
            <span className="accordion-chevron col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1" aria-hidden="true">
              ▾
            </span>
          </summary>

          <div className="accordion-body space-y-4">
            <div className="grid items-end gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="pb-mah" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankMahLabel}
                </label>
                <NumericInput
                  id="pb-mah"
                  min={1000}
                  max={100000}
                  step={500}
                  value={e.powerbankMah}
                  onChange={(powerbankMah) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankMah } })
                  }
                />
              </div>
              <div>
                <label htmlFor="pb-v" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankCellVLabel}
                </label>
                <NumericInput
                  id="pb-v"
                  min={3.2}
                  max={3.85}
                  step={0.05}
                  value={e.powerbankCellV}
                  onChange={(powerbankCellV) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankCellV } })
                  }
                />
              </div>
              <div>
                <label htmlFor="pb-eff" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankEffLabel}
                </label>
                <NumericInput
                  id="pb-eff"
                  min={0.65}
                  max={0.95}
                  step={0.01}
                  value={e.powerbankEff}
                  onChange={(powerbankEff) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankEff } })
                  }
                />
              </div>
              <div>
                <label htmlFor="pb-soh" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.powerbankSohLabel}
                </label>
                <NumericInput
                  id="pb-soh"
                  min={0.5}
                  max={1}
                  step={0.01}
                  value={e.powerbankSoh}
                  onChange={(powerbankSoh) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerbankSoh } })
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="metric-hero">
                <div className="text-xs text-muted">{dict.powerbankNominalLabel}</div>
                <div className="text-xl font-extrabold tabular-nums">
                  {pb.nominalWh.toFixed(2)} {whUnit}
                </div>
              </div>
              <div className="metric-hero-accent">
                <div className="text-xs font-semibold text-[var(--accent-primary)]">
                  {dict.powerbankUsableLabel}
                </div>
                <div className="text-xl font-extrabold tabular-nums">
                  {pb.conservativeWh.toFixed(2)} — {pb.realisticWh.toFixed(2)} {whUnit}
                </div>
              </div>
            </div>

            <FormulaDetails summary={dict.formulaToggleLabel}>
              <p>
                <code>nominalWh = (mAh × V_cell) / 1000</code>;{' '}
                <code>realisticWh = nominalWh × eff × SoH × kT(NMC, {e.tempC}°C)</code>
              </p>
            </FormulaDetails>
          </div>
        </SmartAccordion>

        {/* Accordion 4: Inverter Continuous & Surge */}
        <SmartAccordion id="acc-inverter" autoOpen={!inverterAllOk} forceOpenSeq={openInvSeq}>
          <summary className="accordion-summary accordion-summary-pill">
            <div className="flex min-w-0 items-start gap-3 sm:items-center">
              <span className="step-badge" aria-hidden="true">
                4
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-bold leading-snug">{dict.inverterTitle}</div>
                <div className="text-xs leading-relaxed text-muted">{dict.inverterSubtitle}</div>
              </div>
            </div>
            <div className="col-start-1 pl-11 sm:col-auto sm:pl-0">
              <span
                className={
                  inverterAllOk
                    ? 'status-pill-ok tabular-nums'
                    : 'status-pill-danger tabular-nums'
                }
              >
                {inv.continuousW}/{e.inverterContinuousW} {dict.wattsUnit} · {inv.worstCaseSurgeW}/
                {e.inverterSurgeW} {dict.wattsUnit}
              </span>
            </div>
            <span className="accordion-chevron col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1" aria-hidden="true">
              ▾
            </span>
          </summary>

          <div className="accordion-body space-y-4">
            <p className="text-xs text-muted">{dict.inverterNoAveragingNote}</p>

            <div className="grid items-end gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="inv-cont" className="mb-1 block text-sm font-semibold">
                  {dict.inverterRatedContLabel}
                </label>
                <NumericInput
                  id="inv-cont"
                  min={50}
                  max={20000}
                  step={50}
                  value={e.inverterContinuousW}
                  onChange={(inverterContinuousW) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { inverterContinuousW } })
                  }
                />
              </div>
              <div>
                <label htmlFor="inv-surge" className="mb-1 block text-sm font-semibold">
                  {dict.inverterRatedSurgeLabel}
                </label>
                <NumericInput
                  id="inv-surge"
                  min={100}
                  max={40000}
                  step={50}
                  value={e.inverterSurgeW}
                  onChange={(inverterSurgeW) =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { inverterSurgeW } })
                  }
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {e.inverterLoads.map((item) => {
                const name = loadLabel(item.labelKey);
                return (
                  <div
                    key={item.id}
                    className="surface-elevated grid items-end gap-3 p-3.5 sm:grid-cols-[1fr_120px_120px]"
                  >
                    <label className="tap-target inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(ev) =>
                          dispatch({
                            type: 'UPDATE_INVERTER_LOAD',
                            id: item.id,
                            patch: { enabled: ev.target.checked },
                          })
                        }
                        className="h-5 w-5"
                      />
                      <span>{name}</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2.5 sm:contents">
                      <div>
                        <label
                          htmlFor={`ld-w-${item.id}`}
                          className="mb-0.5 block text-xs font-semibold text-muted"
                        >
                          {dict.wattsUnit}
                        </label>
                        <NumericInput
                          id={`ld-w-${item.id}`}
                          ariaLabel={`${name} — ${dict.wattsUnit}`}
                          min={1}
                          max={10000}
                          value={item.watts}
                          onChange={(watts) =>
                            dispatch({
                              type: 'UPDATE_INVERTER_LOAD',
                              id: item.id,
                              patch: { watts },
                            })
                          }
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`ld-m-${item.id}`}
                          className="mb-0.5 block text-xs font-semibold text-muted"
                        >
                          {dict.surgeMultShort}
                        </label>
                        <NumericInput
                          id={`ld-m-${item.id}`}
                          ariaLabel={`${name} — ${dict.surgeMultShort}`}
                          min={1}
                          max={10}
                          step={0.1}
                          value={item.surgeMultiplier}
                          onChange={(surgeMultiplier) =>
                            dispatch({
                              type: 'UPDATE_INVERTER_LOAD',
                              id: item.id,
                              patch: { surgeMultiplier },
                            })
                          }
                        />
                      </div>
                    </div>
                    {item.id === 'fridge' && (
                      <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-xs text-muted sm:col-span-3">
                        <input
                          type="checkbox"
                          checked={item.surgeMultiplier <= 2}
                          onChange={(ev) =>
                            dispatch({
                              type: 'UPDATE_INVERTER_LOAD',
                              id: 'fridge',
                              patch: { surgeMultiplier: ev.target.checked ? 1.5 : 5.0 },
                            })
                          }
                          className="h-4 w-4"
                        />
                        <span>{dict.fridgeInverterToggle}</span>
                      </label>
                    )}
                    {item.id === 'borehole' && (
                      <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-xs text-muted sm:col-span-3">
                        <input
                          type="checkbox"
                          checked={item.surgeMultiplier <= 3}
                          onChange={(ev) =>
                            dispatch({
                              type: 'UPDATE_INVERTER_LOAD',
                              id: 'borehole',
                              patch: { surgeMultiplier: ev.target.checked ? 2.5 : 5.5 },
                            })
                          }
                          className="h-4 w-4"
                        />
                        <span>{dict.boreholeSoftStartLabel}</span>
                      </label>
                    )}
                  </div>
                );
              })}
              {!e.inverterLoads.some((item) => item.id === 'borehole') && (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'PATCH_ENERGY',
                      patch: {
                        inverterLoads: [
                          ...e.inverterLoads,
                          {
                            id: 'borehole',
                            labelKey: 'boreholePresetBtn',
                            watts: 800,
                            surgeMultiplier: 5.5,
                            enabled: true,
                          },
                        ],
                      },
                    })
                  }
                  className="btn-secondary text-xs"
                >
                  {dict.boreholePresetBtn}
                </button>
              )}
              <p className="field-hint">{dict.fridgeDutyNote}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className={inv.continuousOk ? 'alert-ok' : 'alert-danger'}>
                <div className="text-xs font-semibold">{dict.inverterContTotalLabel}</div>
                <div className="text-2xl font-extrabold tabular-nums">
                  {inv.continuousW} / {e.inverterContinuousW} {dict.wattsUnit}
                </div>
                <div className="text-xs font-bold">
                  {inv.continuousOk ? dict.statusOk : dict.statusDanger}
                </div>
              </div>

              <div className={inv.surgeOk ? 'alert-ok' : 'alert-danger'}>
                <div className="text-xs font-semibold">{dict.inverterSurgeWorstLabel}</div>
                <div className="text-2xl font-extrabold tabular-nums">
                  {inv.worstCaseSurgeW} / {e.inverterSurgeW} {dict.wattsUnit}
                </div>
                <div className="text-xs font-bold">
                  {inv.surgeOk ? dict.statusOk : dict.statusDanger}
                </div>
              </div>
            </div>

            <FormulaDetails summary={dict.formulaToggleLabel}>
              <p>
                <code>P_cont = Σ P_i</code>; <code>P_surge = P_cont + max(P_i × (m_i - 1))</code>
              </p>
            </FormulaDetails>
          </div>
        </SmartAccordion>

        {/* Accordion 5: ERB% & Survivable Outages */}
        <SmartAccordion autoOpen={erb.chargeBlocked}>
          <summary className="accordion-summary accordion-summary-pill">
            <div className="flex min-w-0 items-start gap-3 sm:items-center">
              <span className="step-badge" aria-hidden="true">
                5
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-bold leading-snug">{dict.erbTitle}</div>
                <div className="text-xs leading-relaxed text-muted">{dict.erbSubtitle}</div>
              </div>
            </div>
            <div className="col-start-1 pl-11 sm:col-auto sm:pl-0">
              <span
                className={
                  erb.erbPct >= 100
                    ? 'status-pill-ok tabular-nums'
                    : erb.chargeBlocked
                      ? 'status-pill-danger tabular-nums'
                      : 'status-pill-warn tabular-nums'
                }
              >
                ERB {erb.erbPct.toFixed(0)}%
              </span>
            </div>
            <span className="accordion-chevron col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1" aria-hidden="true">
              ▾
            </span>
          </summary>

          <div className="accordion-body space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 4, onHours: 2 } })}
                className={
                  e.offHours === 4 && e.onHours === 2 ? 'btn-chip btn-chip-active text-xs sm:text-sm' : 'btn-chip text-xs sm:text-sm'
                }
              >
                {dict.presetCycle42}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 4, onHours: 4 } })}
                className={
                  e.offHours === 4 && e.onHours === 4 ? 'btn-chip btn-chip-active text-xs sm:text-sm' : 'btn-chip text-xs sm:text-sm'
                }
              >
                {dict.presetCycle44}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 6, onHours: 2 } })}
                className={
                  e.offHours === 6 && e.onHours === 2 ? 'btn-chip btn-chip-active text-xs sm:text-sm' : 'btn-chip text-xs sm:text-sm'
                }
              >
                {dict.presetCycle62}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 7, onHours: 3.5 } })}
                className={
                  e.offHours === 7 && e.onHours === 3.5 ? 'btn-chip btn-chip-active text-xs sm:text-sm' : 'btn-chip text-xs sm:text-sm'
                }
              >
                7 / 3.5 {dict.bottleneckUnitHours}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 12, onHours: 4 } })}
                className={
                  e.offHours === 12 && e.onHours === 4 ? 'btn-chip btn-chip-active text-xs sm:text-sm' : 'btn-chip text-xs sm:text-sm'
                }
              >
                12 / 4 {dict.bottleneckUnitHours}
              </button>
            </div>
            <p className="text-xs text-muted">{dict.schedulePresetsNote}</p>

            <div className="grid items-end gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="erb-off" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.offHoursLabel}
                </label>
                <NumericInput
                  id="erb-off"
                  min={0.5}
                  max={48}
                  step={0.5}
                  value={e.offHours}
                  onChange={(offHours) => dispatch({ type: 'PATCH_ENERGY', patch: { offHours } })}
                />
              </div>
              <div>
                <label htmlFor="erb-on" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.onHoursLabel}
                </label>
                <NumericInput
                  id="erb-on"
                  min={0.5}
                  max={48}
                  step={0.5}
                  value={e.onHours}
                  onChange={(onHours) => dispatch({ type: 'PATCH_ENERGY', patch: { onHours } })}
                />
              </div>
              <div>
                <label htmlFor="erb-draw" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.erbDrawLabel}
                </label>
                <NumericInput
                  id="erb-draw"
                  min={1}
                  max={10000}
                  step={5}
                  value={e.erbDrawW}
                  onChange={(erbDrawW) => dispatch({ type: 'PATCH_ENERGY', patch: { erbDrawW } })}
                />
              </div>
            </div>

            <div className="grid items-end gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="erb-cmode" className="mb-1 block text-xs font-semibold text-muted">
                  {dict.chargeModeLabel}
                </label>
                <select
                  id="erb-cmode"
                  value={e.chargeMode}
                  onChange={(ev) =>
                    dispatch({
                      type: 'PATCH_ENERGY',
                      patch: { chargeMode: ev.target.value as 'ac' | 'dc' },
                    })
                  }
                  className="field-input h-12 py-0"
                >
                  <option value="ac">{dict.chargeModeAc}</option>
                  <option value="dc">{dict.chargeModeDc}</option>
                </select>
              </div>
              {e.chargeMode === 'ac' ? (
                <>
                  <div>
                    <label
                      htmlFor="erb-acchg"
                      className="mb-1 block text-xs font-semibold text-muted"
                    >
                      {dict.acChargeWLabel}
                    </label>
                    <NumericInput
                      id="erb-acchg"
                      min={10}
                      max={10000}
                      step={10}
                      value={e.acChargeW}
                      onChange={(acChargeW) =>
                        dispatch({ type: 'PATCH_ENERGY', patch: { acChargeW } })
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="erb-ceff" className="mb-1 block text-xs font-semibold text-muted">
                      {dict.chargeEffLabel}
                    </label>
                    <NumericInput
                      id="erb-ceff"
                      min={0.65}
                      max={0.98}
                      step={0.01}
                      value={e.chargeEff}
                      onChange={(chargeEff) =>
                        dispatch({ type: 'PATCH_ENERGY', patch: { chargeEff } })
                      }
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label htmlFor="erb-dcchg" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.dcChargeWLabel}
                  </label>
                  <NumericInput
                    id="erb-dcchg"
                    min={10}
                    max={10000}
                    step={10}
                    value={e.dcChargeW}
                    onChange={(dcChargeW) =>
                      dispatch({ type: 'PATCH_ENERGY', patch: { dcChargeW } })
                    }
                  />
                </div>
              )}
            </div>

            {/* v2.1B-E: Optional Seasonal Portable Solar Panel Estimator (48–50° N DC) */}
            <div className="surface-elevated space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold">{dict.solarTitle}</span>
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={state.v2.solarEnabled}
                    onChange={(ev) =>
                      dispatch({ type: 'PATCH_V2', patch: { solarEnabled: ev.target.checked } })
                    }
                    className="h-5 w-5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
                  />
                  <span>{dict.solarEnableLabel}</span>
                </label>
              </div>
              {state.v2.solarEnabled && (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="solar-watts" className="mb-1 block text-xs font-semibold text-muted">
                      {dict.solarRatedWLabel}
                    </label>
                    <NumericInput
                      id="solar-watts"
                      min={10}
                      max={2000}
                      step={10}
                      value={state.v2.solarRatedW}
                      onChange={(solarRatedW) =>
                        dispatch({ type: 'PATCH_V2', patch: { solarRatedW } })
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="solar-season" className="mb-1 block text-xs font-semibold text-muted">
                      {dict.solarSeasonLabel}
                    </label>
                    <select
                      id="solar-season"
                      value={state.v2.solarSeason}
                      onChange={(ev) =>
                        dispatch({
                          type: 'PATCH_V2',
                          patch: { solarSeason: ev.target.value as SolarSeason },
                        })
                      }
                      className="input-base"
                    >
                      <option value="winter">{dict.solarSeasonWinter}</option>
                      <option value="shoulder">{dict.solarSeasonShoulder}</option>
                      <option value="summer">{dict.solarSeasonSummer}</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="solar-cloud" className="mb-1 block text-xs font-semibold text-muted">
                      {dict.solarCloudLabel}
                    </label>
                    <select
                      id="solar-cloud"
                      value={state.v2.solarCloudCover}
                      onChange={(ev) =>
                        dispatch({
                          type: 'PATCH_V2',
                          patch: { solarCloudCover: ev.target.value as SolarCloudCover },
                        })
                      }
                      className="input-base"
                    >
                      <option value="clear">{dict.solarCloudClear}</option>
                      <option value="partly_cloudy">{dict.solarCloudPartly}</option>
                      <option value="overcast">{dict.solarCloudOvercast}</option>
                    </select>
                  </div>
                </div>
              )}
              {state.v2.solarEnabled && (
                <>
                  <div className="text-xs text-muted tabular-nums">
                    {dict.solarYieldRangeLabel}:{' '}
                    <strong>
                      {solarEstimate.conservativeWh.toFixed(0)}–{solarEstimate.realisticWh.toFixed(0)}{' '}
                      {dict.whUnit}
                    </strong>{' '}
                    (~{solarEstimate.avgSolarChargeW.toFixed(1)} {dict.wattsUnit})
                  </div>
                  <div className="alert-warn text-xs">{dict.solarColdStationWarn}</div>
                  <div className="surface-elevated space-y-2 p-3">
                    <div className="text-xs font-bold">{dict.solarVocCheckTitle}</div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <div>
                        <label htmlFor="voc-stc" className="mb-1 block text-xs text-muted">
                          {dict.solarVocStcLabel}
                        </label>
                        <NumericInput
                          id="voc-stc"
                          min={5}
                          max={200}
                          value={state.v2.solarVocStcV}
                          onChange={(solarVocStcV) =>
                            dispatch({ type: 'PATCH_V2', patch: { solarVocStcV } })
                          }
                        />
                      </div>
                      <div>
                        <label htmlFor="voc-mppt" className="mb-1 block text-xs text-muted">
                          {dict.solarMpptMaxLabel}
                        </label>
                        <NumericInput
                          id="voc-mppt"
                          min={10}
                          max={500}
                          value={state.v2.solarMpptMaxV}
                          onChange={(solarMpptMaxV) =>
                            dispatch({ type: 'PATCH_V2', patch: { solarMpptMaxV } })
                          }
                        />
                      </div>
                      <div>
                        <label htmlFor="voc-temp" className="mb-1 block text-xs text-muted">
                          {dict.solarColdTempLabel}
                        </label>
                        <NumericInput
                          id="voc-temp"
                          min={-40}
                          max={40}
                          value={state.v2.solarColdTempC}
                          onChange={(solarColdTempC) =>
                            dispatch({ type: 'PATCH_V2', patch: { solarColdTempC } })
                          }
                        />
                      </div>
                    </div>
                    <div
                      className={
                        coldVoc.exceedsMppt
                          ? 'text-xs font-bold text-[var(--danger-text)] tabular-nums'
                          : 'text-xs font-semibold text-[var(--ok-text)] tabular-nums'
                      }
                    >
                      {coldVoc.vocColdV.toFixed(1)} V —{' '}
                      {coldVoc.exceedsMppt ? dict.solarVocDangerMsg : dict.solarVocSafeMsg}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div
                className={
                  erb.erbPct >= 100
                    ? 'alert-ok'
                    : erb.chargeBlocked
                      ? 'alert-danger'
                      : 'alert-warn'
                }
              >
                <div className="text-xs font-semibold">{dict.erbIndexLabel}</div>
                <div className="text-2xl font-extrabold tabular-nums">{erb.erbPct.toFixed(1)}%</div>
              </div>
              <div className="metric-hero">
                <div className="text-xs text-muted">{dict.recoveryRatioLabel}</div>
                <div className="text-xl font-extrabold tabular-nums">
                  {erb.recoveryRatio !== null ? erb.recoveryRatio.toFixed(3) : '—'}
                </div>
              </div>
              <div className="metric-hero">
                <div className="text-xs text-muted">{dict.survivableOutagesLabel}</div>
                <div className="text-sm font-bold leading-snug tabular-nums sm:text-base">
                  {erb.survivableOutages === null
                    ? dict.survivableSustainable
                    : erb.survivableOutages === 0
                      ? dict.lessThanOneCycle
                      : String(erb.survivableOutages)}
                </div>
              </div>
            </div>

            {erb.fullChargeHours !== null && (
              <div className="surface-elevated p-3 text-sm font-semibold tabular-nums">
                {dict.fullChargeTimeLabel}:{' '}
                <span className="text-[var(--accent-primary)]">
                  ~{formatHumanHours(erb.fullChargeHours, dict.bottleneckUnitHours, dict.minutesUnit)}
                </span>
              </div>
            )}

            <div className="surface-elevated space-y-1.5 p-3">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>{dict.erbChartTitle}</span>
                <span className="font-bold tabular-nums">{erb.erbPct.toFixed(0)}% / 100%</span>
              </div>
              <svg
                viewBox="0 0 240 24"
                className="h-5 w-full"
                role="img"
                aria-labelledby="erb-svg-title erb-svg-desc"
              >
                <title id="erb-svg-title">{dict.erbChartTitle}</title>
                <desc id="erb-svg-desc">{`${dict.erbChartTitle}: ${erb.erbPct.toFixed(0)}%`}</desc>
                <rect x="0" y="3" width="240" height="12" rx="6" fill="var(--border-subtle)" />
                <rect
                  x="0"
                  y="3"
                  width={Math.max(4, Math.min(240, (erb.erbPct / 100) * 240))}
                  height="12"
                  rx="6"
                  fill={
                    erb.erbPct >= 100
                      ? 'var(--ok-text)'
                      : erb.chargeBlocked
                        ? 'var(--danger-text)'
                        : 'var(--warn-title)'
                  }
                />
                <line
                  x1="238"
                  y1="1"
                  x2="238"
                  y2="17"
                  stroke="var(--text-primary)"
                  strokeDasharray="2 2"
                  strokeWidth="1.5"
                />
                <text x="234" y="23" fontSize="8" textAnchor="end" fill="var(--text-muted)">
                  100%
                </text>
              </svg>
              <details className="text-xs text-muted">
                <summary className="cursor-pointer font-semibold underline underline-offset-2">
                  {dict.chartPointsToggle}
                </summary>
                <p className="mt-1 tabular-nums">
                  E_off: {erb.energyConsumedWh.toFixed(0)} {whUnit} · E_chg:{' '}
                  {erb.energyChargedWh.toFixed(0)} {whUnit} · ERB: {erb.erbPct.toFixed(1)}%
                </p>
              </details>
            </div>

            <FormulaDetails summary={dict.formulaToggleLabel}>
              <p>
                <code>E_off = drawW × t_off</code>;{' '}
                <code>E_chg = min(P_chg_batt, C_max × capacityWh) × t_on × f_taper</code>
              </p>
              <p className="tabular-nums">
                {e.chemistry}: C_max = {spec.cMaxRate}C, f_taper = {spec.fTaper}; E_off ={' '}
                {erb.energyConsumedWh.toFixed(1)} {whUnit}, E_chg = {erb.energyChargedWh.toFixed(1)}{' '}
                {whUnit}.
              </p>
            </FormulaDetails>
          </div>
        </SmartAccordion>

        <EnergyCableBoilerSection cable={cable} openCableSeq={openCableSeq} />

        <EnergyV2Accordions plan24={plan24} />
      </div>
      )}

      {/* Family 60+ Care Profile, 15-Min Pre-Outage & 5-Minute Power-Return Checklists */}
      <section className="surface-card space-y-3 p-5" aria-label={dict.familyProfileTitle}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">{dict.familyProfileTitle}</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'APPLY_PRESET', presetId: 'family-60plus-care' })}
              className="btn-secondary text-xs sm:text-sm"
            >
              {dict.familyProfileBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}/${dict.locale}/#preset=family-60plus-care`;
                void navigator.clipboard
                  ?.writeText(url)
                  .then(() => {
                    setFamilyCopied(true);
                  })
                  .catch(() => {
                    setFamilyCopied(false);
                  });
              }}
              className="btn-secondary text-xs sm:text-sm"
            >
              {familyCopied ? dict.familyProfileCopied : dict.familyProfileCopyLink}
            </button>
          </div>
        </div>
        <AlertBanner tier="info" badge={dict.alertBadgeInfo} title={dict.preOutageTitle} role="note">
          {dict.preOutageBody}
        </AlertBanner>
        <div id="power-return-card" className="space-y-2.5">
          <AlertBanner tier="warn" badge={dict.alertBadgeWarn} title={dict.powerReturnTitle} role="note">
            <div className="space-y-2.5">
              <p>{dict.powerReturnBody}</p>
              <div className="flex flex-wrap items-center gap-2">
                {!powerReturnTimer.active ? (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'PATCH_ENERGY',
                        patch: { powerReturnStartedAtMs: Date.now() },
                      })
                    }
                    className="btn-primary text-xs sm:text-sm"
                  >
                    {dict.powerReturnTimerBtn}
                  </button>
                ) : (
                  <>
                    <span
                      role="status"
                      aria-live="polite"
                      className={
                        powerReturnTimer.done
                          ? 'status-pill-ok text-xs font-bold tabular-nums'
                          : 'status-pill-warn text-xs font-bold tabular-nums'
                      }
                    >
                      {powerReturnTimer.done
                        ? dict.powerReturnTimerDone
                        : dict.powerReturnTimerActive
                            .replace('{mm}', formatMmSs(powerReturnTimer.remainingSec).slice(0, 2))
                            .replace('{ss}', formatMmSs(powerReturnTimer.remainingSec).slice(3))}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'PATCH_ENERGY',
                          patch: { powerReturnStartedAtMs: null },
                        })
                      }
                      className="btn-secondary text-xs"
                    >
                      {dict.powerReturnTimerReset}
                    </button>
                  </>
                )}
              </div>
            </div>
          </AlertBanner>
        </div>
      </section>

      {/* Tier 1: Red DSNS Electrical Safety Warning — ALWAYS visible (never collapsed) */}
      <AlertBanner
        tier="danger"
        badge={dict.alertBadgeDanger}
        title={dict.dsnsTitle}
        role="note"
      >
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-snug">
          {dict.dsnsBody.split('\n').map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </AlertBanner>
    </div>
  );
}
