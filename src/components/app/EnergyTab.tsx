import { Suspense, lazy, useEffect, useState } from 'react';
import {
  CHEMISTRY_DEFAULTS,
  calculateAutonomy,
  calculateUsableEnergyWh,
  evaluatePowerReturnTimer,
} from '../../core/energy/index.js';
import { calculateBottleneck, calculateWaterReserve } from '../../core/resources/index.js';
import type {
  BatteryChemistry,
  EnergyCoeffMode,
} from '../../core/energy/types.js';
import { encodeSnapshotHash, formatParentViberMessage } from '../../core/state/index.js';
import { AlertBanner } from './AlertBanner.js';
import { formatHumanRange } from './formatHours.js';
import { FormulaDetails } from './FormulaDetails.js';
import { shareOrCopyText } from './inAppWebView.js';
import { ModeTabs } from './ModeTabs.js';
import { NumericInput } from './NumericInput.js';
import { useApp } from './stateContext.js';

const EnergyEngineerSections = lazy(() =>
  import('./EnergyEngineerSections.js').then((m) => ({ default: m.EnergyEngineerSections })),
);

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
    if (lastPresetId === 'boiler-ups' || lastPresetId === 'septic-backup') {
      setOpenInvSeq((n) => n + 1);
      window.setTimeout(() => {
        document.getElementById('acc-inverter')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (lastPresetId === 'power-return-5m' || lastPresetId === 'voltage-relay-return') {
      window.setTimeout(() => {
        document.getElementById('power-return-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (lastPresetId === 'solid-fuel-ups') {
      window.setTimeout(() => {
        document.getElementById('acc-boiler')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else if (lastPresetId === 'window-schedule') {
      window.setTimeout(() => {
        document.getElementById('acc-light-window')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    autonomy.combined.realisticHours ?? 0,
    1,
  );
  const acBarPct = Math.min(100, ((autonomy.ac.realisticHours ?? 0) / maxCompareHours) * 100);
  const dcBarPct = Math.min(100, ((autonomy.dc.realisticHours ?? 0) / maxCompareHours) * 100);
  const combinedBarPct = Math.min(
    100,
    ((autonomy.combined.realisticHours ?? 0) / maxCompareHours) * 100,
  );

  const applyQuickStation = (chemistry: BatteryChemistry, capacityWh: number) => {
    setSimpleProfileId(null);
    dispatch({ type: 'SET_CHEMISTRY', chemistry });
    dispatch({
      type: 'PATCH_ENERGY',
      patch: {
        capacityWh,
        chargeMode: chemistry === 'AGM' ? 'dc' : 'ac',
        dcIdleW: chemistry === 'AGM' ? 0 : 4,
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
        dcIdleW: chemistry === 'AGM' ? 0 : 4,
      },
    });
  };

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
        <div className="order-1 min-w-0 space-y-4 lg:sticky lg:top-[84px] lg:order-2">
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

          {/* Executive Hero Summary Dashboard: Instant Plain-Language Answer */}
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
                  <div className="text-xl font-extrabold leading-tight tracking-tight tabular-nums sm:whitespace-nowrap sm:text-2xl">
                    {autonomy.ac.conservativeHours !== null && autonomy.ac.realisticHours !== null
                      ? `${autonomy.ac.conservativeHours.toFixed(1)} - ${autonomy.ac.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                      : '-'}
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
                          {autonomy.ac.conservativeHours.toFixed(2)}-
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
                  <div className="text-xl font-extrabold leading-tight tracking-tight text-[var(--accent-primary)] tabular-nums sm:whitespace-nowrap sm:text-2xl">
                    {autonomy.dc.conservativeHours !== null && autonomy.dc.realisticHours !== null
                      ? `${autonomy.dc.conservativeHours.toFixed(1)} - ${autonomy.dc.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                      : '-'}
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
                          {autonomy.dc.conservativeHours.toFixed(2)}-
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

              {e.acLoadW > 0 &&
                e.xponLoadW > 0 &&
                autonomy.combined.conservativeHours !== null &&
                autonomy.combined.realisticHours !== null && (
                  <div className="metric-hero flex flex-col justify-between gap-2 sm:col-span-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {dict.combinedRuntimeLabel}
                      </span>
                      <span className="text-xs text-muted tabular-nums">
                        {dict.forLoadPrefix} {e.acLoadW + e.xponLoadW} {dict.wattsUnit}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-xl font-extrabold leading-tight tracking-tight tabular-nums sm:text-2xl">
                        {autonomy.combined.conservativeHours.toFixed(1)} -{' '}
                        {autonomy.combined.realisticHours.toFixed(1)} {dict.bottleneckUnitHours}
                      </div>
                      <div className="text-xs text-muted tabular-nums">
                        {formatHumanRange(
                          autonomy.combined.conservativeHours,
                          autonomy.combined.realisticHours,
                          dict.bottleneckUnitHours,
                          dict.minutesUnit,
                        )}
                      </div>
                    </div>
                    <progress
                      className="ek-progress"
                      value={combinedBarPct}
                      max={100}
                      aria-label={dict.combinedRuntimeLabel}
                    />
                    <p className="text-xs leading-relaxed text-muted">{dict.heroCombinedHint}</p>
                  </div>
                )}

              <div className="metric-hero flex flex-col justify-between gap-1.5 sm:col-span-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-muted">{dict.usableEnergyLabel}</span>
                  <span className="text-xs text-muted tabular-nums">
                    {e.chemistry} · {e.capacityWh} {whUnit} · {e.tempC} °C
                  </span>
                </div>
                <div className="text-xl font-extrabold leading-tight tabular-nums sm:text-2xl">
                  {autonomy.usableWhConservative.toFixed(0)} - {autonomy.usableWhRealistic.toFixed(0)}{' '}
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
                      : '-'}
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
                  className="btn-secondary px-2 py-2 text-[11px] xl:text-xs"
                >
                  {dict.jumpChangeLoad}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenInvSeq((n) => n + 1);
                    window.setTimeout(() => scrollSmoothTo('acc-inverter'), 40);
                  }}
                  className="btn-secondary px-2 py-2 text-[11px] xl:text-xs"
                >
                  {dict.jumpCheckFridge}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenCableSeq((n) => n + 1);
                    window.setTimeout(() => scrollSmoothTo('acc-cable'), 40);
                  }}
                  className="btn-secondary px-2 py-2 text-[11px] xl:text-xs"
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
        <div className="order-2 min-w-0 space-y-5 lg:order-1">
          {/* Step 1 & Step 2: Collapsed under explicit edit toggle when Focused Family Card (60+) is active */}
          <details
            className="min-w-0 space-y-6"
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

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-muted">{dict.deviceClassProxyLabel}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                [
                  'mini',
                  dict.deviceClassMiniUps,
                  e.dcIdleW === 0 && e.idleW <= 5,
                  { acEff: 0.85, idleW: 0, dcIdleW: 0 },
                ],
                [
                  'small',
                  dict.deviceClassSmallStation,
                  e.idleW > 5 && e.idleW <= 16 && e.dcIdleW > 0,
                  { acEff: 0.85, idleW: 15, dcIdleW: 4 },
                ],
                [
                  'mid',
                  dict.deviceClassMidStation,
                  e.idleW > 16 && e.idleW <= 25 && e.dcIdleW > 0,
                  { acEff: 0.86, idleW: 18, dcIdleW: 4 },
                ],
                [
                  'inv',
                  dict.deviceClassHomeInverter,
                  e.idleW > 25 && e.dcIdleW === 0,
                  { acEff: 0.88, idleW: 40, dcIdleW: 0 },
                ],
              ] as const
            ).map(([key, label, active, patch]) => (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch })}
                className={
                  active
                    ? 'btn-chip btn-chip-active px-2.5 text-xs font-bold'
                    : 'btn-chip px-2.5 text-xs'
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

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
                max={5000}
                step={10}
                value={Math.min(5000, Math.max(100, e.capacityWh))}
                aria-label={`${dict.capacityWhLabel} slider`}
                onChange={(ev) =>
                  dispatch({ type: 'PATCH_ENERGY', patch: { capacityWh: Number(ev.target.value) } })
                }
                className="ek-slider"
              />
              <div className="flex justify-between text-[11px] text-muted tabular-nums">
                <span>100</span>
                <span>5000 {whUnit}</span>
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
          <div className="min-w-0 space-y-2">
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
                className="btn-chip px-2 text-xs leading-snug"
              >
                {dict.loadBuilderLedChip}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: e.acLoadW + 45 } })}
                className="btn-chip px-2 text-xs leading-snug"
              >
                {dict.loadBuilderLaptopChip}
              </button>
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: e.acLoadW + 120 } })
                }
                className="btn-chip px-2 text-xs leading-snug"
              >
                {dict.loadBuilderBoilerChip}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { acLoadW: 0 } })}
                className="btn-chip px-2 text-xs leading-snug"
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
            <code>t_DC = E_usable / (dcIdleW + dcLoadW / dcEff)</code>;{' '}
            <code>t_comb = E_usable / (idleW + acLoadW / acEff + dcIdleW + dcLoadW / dcEff)</code>
          </p>
          {isSimple &&
            autonomy.ac.conservativeHours !== null &&
            autonomy.ac.realisticHours !== null && (
              <p className="tabular-nums">
                AC: {autonomy.ac.conservativeHours.toFixed(2)}-
                {autonomy.ac.realisticHours.toFixed(2)} {dict.bottleneckUnitHours}
                {autonomy.dc.conservativeHours !== null && autonomy.dc.realisticHours !== null
                  ? ` · DC: ${autonomy.dc.conservativeHours.toFixed(2)}-${autonomy.dc.realisticHours.toFixed(2)} ${dict.bottleneckUnitHours}`
                  : ''}
              </p>
            )}
          <p className="text-xs leading-relaxed text-muted">
            AC: idle {autonomy.appliedCoeffs.idleW.toFixed(1)} {dict.wattsUnit}, eff{' '}
            {autonomy.appliedCoeffs.acEff.toFixed(2)} ({dict.conservativeLabel}:{' '}
            {autonomy.appliedCoeffs.idleWCons.toFixed(1)} {dict.wattsUnit}, eff{' '}
            {autonomy.appliedCoeffs.acEffCons.toFixed(2)}). DC: idle{' '}
            {autonomy.appliedCoeffs.dcIdleW.toFixed(1)} {dict.wattsUnit}, eff{' '}
            {autonomy.appliedCoeffs.dcEff.toFixed(2)} ({dict.conservativeLabel}:{' '}
            {autonomy.appliedCoeffs.dcIdleWCons.toFixed(1)} {dict.wattsUnit}, eff{' '}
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
        <Suspense
          fallback={
            <div
              className="surface-card min-h-[120px] space-y-3 p-6 text-sm text-muted"
              role="status"
              aria-live="polite"
            >
              <div className="h-4 w-40 rounded bg-[var(--bg-elevated)]" aria-hidden="true" />
              <p className="text-xs">{dict.loadingSectionLabel}</p>
            </div>
          }
        >
          <EnergyEngineerSections
            usableWh={usable.usableWh}
            openInvSeq={openInvSeq}
            openCableSeq={openCableSeq}
          />
        </Suspense>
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

      {/* Tier 1: Red DSNS Electrical Safety Warning: ALWAYS visible (never collapsed) */}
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
