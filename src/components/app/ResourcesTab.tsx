import { Suspense, lazy, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { calculateAutonomy } from '../../core/energy/index.js';
import { getCachedResourcesDict, loadResourcesDict } from '../../core/i18n/resources/index.js';
import type { ResourcesDict } from '../../core/i18n/types.js';
import {
  addCalendarMonthsIso,
  calculateBatteryStoragePlan,
  calculateHydroaccumulatorUsableL,
  calculateWaterReserve,
  estimateGeneratorFuel,
  estimateHybridGenStationCycle,
  evaluateTapWaterTimer,
  generateIcsCalendar,
} from '../../core/resources/index.js';
import type {
  GeneratorLoadPct,
  WaterPreset,
  WaterViewMode,
} from '../../core/resources/types.js';
import {
  calculateDewPointAndMoldRisk,
  calculateFuelAndGeneratorPlan,
  evaluateE10Conservation,
  evaluateFridgeOutage,
  type FreezerLoadLevel,
  type FuelType,
} from '../../core/v2/index.js';
import { encodeSnapshotHash } from '../../core/state/index.js';
import { AlertBanner } from './AlertBanner.js';
import { FormulaDetails } from './FormulaDetails.js';
import { shareOrDownloadIcs } from './icsExport.js';
import { ModeTabs } from './ModeTabs.js';
import { NumericInput } from './NumericInput.js';
import { ResourcesFifoSection } from './ResourcesFifoSection.js';
import { ResourcesRoomCoolingSection } from './ResourcesRoomCoolingSection.js';
import { triggerScopedPrint, type PrintBlockedReason } from './printTarget.js';
import { getUtcDtstamp, useApp } from './stateContext.js';

const OsbbToolsHub = lazy(() => import('../osbb/OsbbToolsHub.js'));

function formatHumanIsoDate(iso: string, locale: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!parts) return iso;
  return locale === 'en' ? iso : `${parts[3]}.${parts[2]}.${parts[1]}`;
}

export type ResourceSubtab = 'water' | 'gen' | 'osbb';

export function ResourcesTab({
  isHouseScenario = false,
}: {
  readonly isHouseScenario?: boolean;
} = {}) {
  const { state, dispatch, dict: appDict, todayIso, lastPresetId, osbbFocusSeq } = useApp();
  const [rDict, setRDict] = useState<ResourcesDict | null>(() =>
    getCachedResourcesDict(appDict.locale),
  );
  const r = state.resources;
  const chem = state.energy.chemistry;
  const [printSlot, setPrintSlot] = useState<HTMLElement | null>(null);
  const [printBlockedReason, setPrintBlockedReason] = useState<PrintBlockedReason | null>(null);
  const [resSubtab, setResSubtab] = useState<ResourceSubtab>(() =>
    lastPresetId === 'osbb-share' ||
    lastPresetId === 'osbb-gen' ||
    lastPresetId === 'svitlodim-2026' ||
    osbbFocusSeq > 0
      ? 'osbb'
      : lastPresetId === 'room-cooling' ||
          lastPresetId === 'hydroaccumulator' ||
          lastPresetId === 'e10-storage'
        ? 'gen'
        : 'water',
  );
  useEffect(() => {
    let cancelled = false;
    void loadResourcesDict(appDict.locale).then((d) => {
      if (!cancelled) setRDict(d);
    });
    return () => {
      cancelled = true;
    };
  }, [appDict.locale]);
  useEffect(() => {
    setPrintSlot(document.getElementById('ek-print-root'));
    const onSubtabEvent = (ev: Event) => {
      const target = (ev as CustomEvent<ResourceSubtab>).detail;
      if (target === 'water' || target === 'gen' || target === 'osbb') {
        setResSubtab(target);
      }
    };
    window.addEventListener('ek:resources-subtab', onSubtabEvent);
    return () => window.removeEventListener('ek:resources-subtab', onSubtabEvent);
  }, []);
  useEffect(() => {
    if (
      lastPresetId === 'osbb-share' ||
      lastPresetId === 'osbb-gen' ||
      lastPresetId === 'svitlodim-2026'
    ) {
      setResSubtab('osbb');
    } else if (
      lastPresetId === 'room-cooling' ||
      lastPresetId === 'hydroaccumulator' ||
      lastPresetId === 'e10-storage'
    ) {
      setResSubtab('gen');
    } else if (
      lastPresetId === 'family-60plus-care' ||
      lastPresetId === 'boiler-window' ||
      lastPresetId === 'fda-fridge' ||
      lastPresetId === 'water-kmu-261' ||
      lastPresetId === 'summer-akb-storage' ||
      lastPresetId === 'cooking-wh-budget' ||
      lastPresetId === 'high-floor-water' ||
      lastPresetId === 'no-gas-prep' ||
      lastPresetId === 'summer-heat-blackout'
    ) {
      setResSubtab('water');
      if (lastPresetId === 'summer-akb-storage') {
        setStorageAmbientC(32);
      }
      if (!rDict) return;
      const targetId =
        lastPresetId === 'summer-akb-storage'
          ? 'storage-heading'
          : lastPresetId === 'cooking-wh-budget' || lastPresetId === 'no-gas-prep'
            ? 'cooking-wh-card'
            : lastPresetId === 'high-floor-water' || lastPresetId === 'summer-heat-blackout'
              ? 'water-heading'
              : null;
      if (targetId) {
        window.setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({
            behavior: 'smooth',
            block: targetId === 'cooking-wh-card' ? 'center' : 'start',
          });
        }, 60);
      }
    }
  }, [lastPresetId, rDict]);
  useEffect(() => {
    if (osbbFocusSeq > 0) {
      setResSubtab('osbb');
      if (!rDict) return;
      window.setTimeout(() => {
        document.getElementById('osbb-hub-section')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    }
  }, [osbbFocusSeq, rDict]);
  const [icsStatus, setIcsStatus] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [genIcsStatus, setGenIcsStatus] = useState<string | null>(null);
  const [e10Stabilized, setE10Stabilized] = useState(false);
  const [storageAmbientC, setStorageAmbientC] = useState(r.ambientTempC);
  const [boilerTankL, setBoilerTankL] = useState(0);
  const [boilerStep1Ok, setBoilerStep1Ok] = useState(false);
  const [boilerStep2Ok, setBoilerStep2Ok] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const tapWaterTimer = evaluateTapWaterTimer({
    filledAtMs: r.tapWaterFilledAtMs,
    nowMs: nowMs ?? r.tapWaterFilledAtMs ?? 0,
  });

  const e = state.energy;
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

  const storage = calculateBatteryStoragePlan({
    chemistry: chem,
    startDateIso: r.storageStartDateIso,
    startSocPct: r.storageStartSocPct,
    selfDischargePctPerMonth: r.storageSelfDischargePerMo,
    ambientTempC: storageAmbientC,
  });

  const boilerTechReady = boilerTankL > 0 && boilerStep1Ok && boilerStep2Ok;

  const water = calculateWaterReserve({
    preset: r.waterPreset,
    viewMode: r.waterViewMode,
    adults: r.adults,
    childrenAndNursing: r.childrenAndNursing,
    ambientTempC: r.ambientTempC,
    sealedBottledL: r.sealedBottledL,
    tapDrinkingL: r.tapDrinkingL,
    tapWaterAgeHours: r.tapWaterAgeHours,
    technicalWaterL: r.technicalWaterL + (boilerTechReady ? boilerTankL : 0),
    petsWeightKg: r.petsWeightKg,
  });

  const genFuelCalc = estimateGeneratorFuel({
    ratedKw: state.v2.genRatedKw,
    loadPct: state.v2.genLoadPct,
    fuelPriceUahPerL: state.v2.genFuelPrice,
    tankLiters: state.v2.genTankLiters,
    groupTotalLiters: state.v2.genGroupLiters,
  });

  const hybridCycle = estimateHybridGenStationCycle({
    ratedKw: state.v2.genRatedKw,
    directLoadW: state.v2.hybridDirectW,
    chargeLoadPct: 75,
    fuelPriceUahPerL: state.v2.genFuelPrice,
  });

  const hasTapWater = r.tapDrinkingL > 0;
  const humanCheckDate = formatHumanIsoDate(storage.nextCheckDateIso, appDict.locale);

  const fuelGen = calculateFuelAndGeneratorPlan({
    fuelType: state.v2.fuelType,
    storageDateIso: state.v2.fuelStorageDateIso,
    currentDateIso: todayIso,
    fuelLiters: state.v2.fuelLiters,
    engineHoursTotal: state.v2.genEngineHours,
    lastOilChangeHours: state.v2.genLastOilHours,
    oilIntervalHours: state.v2.genOilIntervalHours,
  });

  const fridgeTimer = evaluateFridgeOutage({
    elapsedHours: state.v2.fridgeElapsedHours,
    fridgeDoorOpened: state.v2.fridgeDoorOpened,
    freezerLoad: state.v2.fridgeFreezerLoad,
    above4CHours: state.v2.fridgeAbove4CHours,
    ambientTempC: state.v2.fridgeAmbientTempC,
  });
  if (!rDict) {
    return (
      <div className="surface-card min-h-[120px] p-6 text-sm text-muted" role="status" aria-live="polite">
        {appDict.loadingSectionLabel}
      </div>
    );
  }
  const dict = { ...appDict, ...rDict };
  const intervalLabel = `${dict.inMonthsPrefix} ${storage.checkIntervalMonths} ${dict.paybackMonthsUnit}`;

  const handleExportIcs = async () => {
    const ics = generateIcsCalendar({
      dtstampUtc: getUtcDtstamp(),
      events: [
        {
          stableKey: `battery-storage-${chem.toLowerCase()}`,
          startDateIso: storage.nextCheckDateIso,
          summary: `${dict.icsEventSummaryPrefix} (${chem})`,
          description: `${dict.storageProjectedSocLabel}: ${storage.projectedSocPct.toFixed(1)}%; ${dict.storageTargetRange}: ${storage.targetSocRangePct[0]}-${storage.targetSocRangePct[1]}%; ${dict.storageTempRange}: +${storage.tempRangeC[0]}..+${storage.tempRangeC[1]} C.`,
        },
      ],
    });

    const filename = `energokompas-battery-${storage.nextCheckDateIso}.ics`;
    await shareOrDownloadIcs({
      icsContent: ics,
      filename,
      shareTitle: dict.icsEventSummaryPrefix,
    });
    setIcsStatus(dict.icsExportDone);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {dict.resourcesTitle}
        </h1>
        <p className="text-base leading-relaxed text-muted">{dict.resourcesIntro}</p>
      </header>

      {/* Context-aware layout: 2 columns for Water / Generator, clean full-width for OSBB */}
      <div
        className={
          resSubtab === 'osbb'
            ? 'grid gap-6'
            : 'grid gap-6 lg:grid-cols-[1.22fr_0.98fr] lg:items-start'
        }
      >
        {resSubtab !== 'osbb' && (
          <div className="order-1 lg:sticky lg:top-[84px] lg:order-2">
            {/* Executive Hero Summary Dashboard: Instant Context-Aware Answer */}
            <section className="hero-dashboard space-y-4" aria-labelledby="resources-hero-heading">
              <h2
                id="resources-hero-heading"
                className="text-sm font-bold uppercase tracking-wider text-muted"
              >
                {resSubtab === 'gen' ? dict.resContextGenLabel : dict.summaryHeroTitle}
              </h2>

              {resSubtab === 'gen' ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="metric-hero-accent flex flex-col justify-between gap-1.5">
                    <div className="text-xs font-bold text-[var(--accent-primary)]">
                      {dict.genBurnCostShortLabel}
                    </div>
                    <div className="text-2xl font-extrabold text-[var(--accent-primary)] tabular-nums">
                      ~{genFuelCalc.uahPerHour.toFixed(0)} {dict.uahUnit}/{dict.bottleneckUnitHours}
                    </div>
                    <div className="text-xs text-muted tabular-nums">
                      ~{genFuelCalc.litersPerHour.toFixed(2)} {dict.litersUnit}/
                      {dict.bottleneckUnitHours}
                    </div>
                  </div>
                  <div className="metric-hero flex flex-col justify-between gap-1.5">
                    <div className="text-xs font-semibold text-muted">
                      {dict.genHoursPerTankLabel}
                    </div>
                    <div className="text-2xl font-extrabold tabular-nums">
                      {genFuelCalc.hoursPerTank.toFixed(1)} {dict.bottleneckUnitHours}
                    </div>
                  </div>
                  <div className="metric-hero flex flex-col justify-between gap-1.5 sm:col-span-2">
                    <div className="text-xs font-semibold text-muted">{dict.fuelRotateByLabel}</div>
                    <div className="text-xl font-extrabold tabular-nums">
                      {formatHumanIsoDate(fuelGen.rotateByDateIso, dict.locale)}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="metric-hero-accent flex flex-col justify-between gap-1.5">
                    <div className="text-xs font-bold text-[var(--accent-primary)]">
                      {dict.waterReserveDaysLabel}
                    </div>
                    <div className="text-2xl font-extrabold text-[var(--accent-primary)] tabular-nums">
                      {water.activeReserveDays !== null
                        ? `${water.activeReserveDays.toFixed(1)} ${dict.bottleneckUnitDays}`
                        : '-'}
                    </div>
                  </div>

                  <div className="metric-hero flex flex-col justify-between gap-1.5">
                    <div className="text-xs font-semibold text-muted">{dict.waterDailyNeedLabel}</div>
                    <div className="text-2xl font-extrabold tabular-nums">
                      {water.activeDailyL.toFixed(1)} {dict.litersPerDayUnit}
                    </div>
                  </div>

                  <div className="metric-hero flex flex-col justify-between gap-1.5 sm:col-span-2">
                    <div className="text-xs font-semibold text-muted">{dict.storageNextCheckLabel}</div>
                    <div className="text-xl font-extrabold tabular-nums">
                      {humanCheckDate} · {storage.projectedSocPct.toFixed(0)}%
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        <div className="order-2 min-w-0 space-y-5 lg:order-1">
          {/* 3 Sub-Tabs inside Resources to avoid vertical scrolling ribbon */}
          <div
            role="group"
            aria-label={dict.tabResources}
            className="segmented-shell grid w-full grid-cols-3 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={resSubtab === 'water'}
              onClick={() => setResSubtab('water')}
              className={
                resSubtab === 'water'
                  ? 'segmented-item segmented-item-active px-2.5 text-xs sm:px-4 sm:text-sm'
                  : 'segmented-item px-2.5 text-xs sm:px-4 sm:text-sm'
              }
            >
              {dict.resSubtabWater}
            </button>
            <button
              type="button"
              aria-pressed={resSubtab === 'gen'}
              onClick={() => setResSubtab('gen')}
              className={
                resSubtab === 'gen'
                  ? 'segmented-item segmented-item-active px-2.5 text-xs sm:px-4 sm:text-sm'
                  : 'segmented-item px-2.5 text-xs sm:px-4 sm:text-sm'
              }
            >
              {dict.resSubtabGenHome}
            </button>
            <button
              type="button"
              aria-pressed={resSubtab === 'osbb'}
              onClick={() => setResSubtab('osbb')}
              className={
                resSubtab === 'osbb'
                  ? 'segmented-item segmented-item-active px-2.5 text-xs sm:px-4 sm:text-sm'
                  : 'segmented-item px-2.5 text-xs sm:px-4 sm:text-sm'
              }
            >
              {dict.resSubtabOsbb}
            </button>
          </div>

          {resSubtab === 'water' && (
            <div className="space-y-6">
              {/* Group 1: Water Reserve & Kitchen FIRST above the fold */}
              <h2 className="pt-1 text-xs font-extrabold tracking-wider text-muted uppercase">
                {dict.resGroupWaterFridge}
              </h2>

              {/* 1. Water Reserve Calculator */}
              <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="water-heading">
                <div className="flex items-start gap-3">
                  <span className="step-badge" aria-hidden="true">
                    1
                  </span>
                  <div className="space-y-0.5">
                    <h2 id="water-heading" className="text-lg font-bold sm:text-xl">
                      {dict.waterTitle}
                    </h2>
                    <p className="text-sm leading-relaxed text-muted">{dict.waterSubtitle}</p>
                  </div>
                </div>

        <div className="space-y-4">
          <ModeTabs<WaterPreset>
            label={dict.waterTitle}
            caption={dict.waterNormCaption}
            value={r.waterPreset}
            onChange={(waterPreset) => dispatch({ type: 'PATCH_RESOURCES', patch: { waterPreset } })}
            options={[
              { value: 'kmu_261', label: dict.waterPresetKmu261 },
              { value: 'household_min', label: dict.waterPresetHousehold },
            ]}
          />

          <ModeTabs<WaterViewMode>
            label={dict.waterScopeCaption}
            caption={dict.waterScopeCaption}
            value={r.waterViewMode}
            onChange={(waterViewMode) =>
              dispatch({ type: 'PATCH_RESOURCES', patch: { waterViewMode } })
            }
            options={[
              { value: 'drinking', label: dict.waterViewDrinking },
              { value: 'drinking_cooking', label: dict.waterViewCooking },
              { value: 'full_emergency', label: dict.waterViewFull },
            ]}
            isModified={r.waterViewMode !== 'drinking' || r.waterPreset !== 'household_min'}
            modifiedBadgeLabel={dict.customDeviationBadge}
            resetLabel={dict.resetDefaults}
            onReset={() =>
              dispatch({
                type: 'PATCH_RESOURCES',
                patch: { waterPreset: 'household_min', waterViewMode: 'drinking' },
              })
            }
          />
        </div>

        <div className="grid items-end gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="wt-adults" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterAdultsLabel}
            </label>
            <NumericInput
              id="wt-adults"
              min={0}
              max={50}
              value={r.adults}
              onChange={(v) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { adults: Math.floor(v) } })
              }
            />
          </div>
          <div>
            <label htmlFor="wt-child" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterChildrenLabel}
            </label>
            <NumericInput
              id="wt-child"
              min={0}
              max={50}
              value={r.childrenAndNursing}
              onChange={(v) =>
                dispatch({
                  type: 'PATCH_RESOURCES',
                  patch: { childrenAndNursing: Math.floor(v) },
                })
              }
            />
          </div>
          <div>
            <label htmlFor="wt-temp" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterTempLabel}
            </label>
            <NumericInput
              id="wt-temp"
              min={-20}
              max={55}
              value={r.ambientTempC}
              onChange={(ambientTempC) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { ambientTempC } })
              }
            />
          </div>
        </div>

        {water.heatMultiplier === 2 && (
          <div className="alert-warn text-sm font-semibold" role="status">
            {dict.waterHeatMultiplierActive}
          </div>
        )}

        <div className="grid items-end gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="wt-sealed" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterSealedLabel}
            </label>
            <NumericInput
              id="wt-sealed"
              min={0}
              max={10000}
              step={0.5}
              value={r.sealedBottledL}
              onChange={(sealedBottledL) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { sealedBottledL } })
              }
            />
          </div>
          <div>
            <label htmlFor="wt-tap" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterTapLabel}
            </label>
            <NumericInput
              id="wt-tap"
              min={0}
              max={10000}
              step={0.5}
              value={r.tapDrinkingL}
              onChange={(tapDrinkingL) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { tapDrinkingL } })
              }
            />
          </div>
          <div>
            <label htmlFor="wt-age" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterTapAgeLabel}
            </label>
            {hasTapWater ? (
              <NumericInput
                id="wt-age"
                min={0}
                max={720}
                step={1}
                value={r.tapWaterAgeHours}
                onChange={(tapWaterAgeHours) =>
                  dispatch({ type: 'PATCH_RESOURCES', patch: { tapWaterAgeHours } })
                }
              />
            ) : (
              <input
                id="wt-age"
                type="number"
                inputMode="decimal"
                disabled
                value={0}
                className="field-input cursor-not-allowed opacity-55"
              />
            )}
          </div>
          <div>
            <label htmlFor="wt-tech" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterTechnicalLabel}
            </label>
            <NumericInput
              id="wt-tech"
              min={0}
              max={10000}
              step={1}
              value={r.technicalWaterL}
              onChange={(technicalWaterL) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { technicalWaterL } })
              }
            />
          </div>
        </div>

        {hasTapWater && water.tapWaterExpired24h && (
          <AlertBanner tier="danger" badge={dict.alertBadgeDanger}>
            <span className="font-bold">{dict.waterExpired24hAlert}</span>
          </AlertBanner>
        )}

        {hasTapWater && water.tapWaterNearExpiry20h && (
          <AlertBanner tier="warn" badge={dict.alertBadgeWarn} role="status">
            {dict.waterNear20hAlert}
          </AlertBanner>
        )}

        <div className="surface-elevated space-y-2.5 p-3.5" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold">{dict.tapWaterTimerTitle}</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const ts = Date.now();
                  setNowMs(ts);
                  dispatch({
                    type: 'PATCH_RESOURCES',
                    patch: { tapWaterFilledAtMs: ts, tapWaterAgeHours: 0 },
                  });
                }}
                className="btn-secondary px-3 py-2 text-xs font-bold"
              >
                {dict.tapWaterTimerStartBtn}
              </button>
              {tapWaterTimer.active && (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'PATCH_RESOURCES', patch: { tapWaterFilledAtMs: null } })
                  }
                  className="btn-chip px-3 py-2 text-xs"
                >
                  {dict.tapWaterTimerResetBtn}
                </button>
              )}
            </div>
          </div>
          {!tapWaterTimer.active ? (
            <p className="text-xs text-muted">{dict.tapWaterTimerIdle}</p>
          ) : tapWaterTimer.status === 'expired_24h' ? (
            <div className="alert-danger py-2 px-3 text-xs font-bold">
              {dict.tapWaterTimerExpired.replace(
                '{elapsed}',
                tapWaterTimer.elapsedHours.toFixed(1),
              )}
            </div>
          ) : tapWaterTimer.status === 'warn_20h' ? (
            <div className="alert-warn py-2 px-3 text-xs font-semibold">
              {dict.tapWaterTimerWarn
                .replace('{elapsed}', tapWaterTimer.elapsedHours.toFixed(1))
                .replace('{h}', tapWaterTimer.remainingHours.toFixed(1))}
            </div>
          ) : (
            <p className="text-xs font-semibold text-[var(--ok-text)] tabular-nums">
              {dict.tapWaterTimerFresh.replace('{h}', tapWaterTimer.remainingHours.toFixed(1))}
            </p>
          )}
          {tapWaterTimer.active && r.tapDrinkingL === 0 && (
            <p className="text-xs font-medium text-[var(--warn-title)]">
              {dict.tapWaterTimerZeroVolHint}
            </p>
          )}
          <p className="text-xs leading-relaxed text-muted">
            {dict.tapWaterTimerConditionsHint}
          </p>
        </div>

        <AlertBanner
          tier="info"
          badge={dict.alertBadgeInfo}
          detailsLabel={dict.legalDetailsToggle}
          detailsContent={dict.waterTruckClarityNote}
        >
          {dict.water24hSafetyNote}
        </AlertBanner>

        <div className="grid items-end gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="wt-pets" className="mb-1 block text-xs font-semibold text-muted">
              {dict.waterPetsWeightLabel}
            </label>
            <NumericInput
              id="wt-pets"
              min={0}
              max={200}
              step={1}
              value={r.petsWeightKg}
              onChange={(petsWeightKg) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { petsWeightKg } })
              }
            />
            <p className="mt-1 mb-0 text-[11px] text-muted">
              {dict.waterPetsNote}
              {r.petsWeightKg > 0 && r.ambientTempC >= 30 ? ` ${dict.waterPetsHeatHint}` : ''}
            </p>
          </div>
          <div className="surface-elevated p-3 text-xs tabular-nums">
            <span className="text-muted">{dict.waterContainersLabel}: </span>
            <strong>
              {water.bottles6L} × 6 {dict.litersUnit} · {water.canisters20L} × 20 {dict.litersUnit} (
              {water.totalWeightKg} {dict.kgUnit})
            </strong>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="metric-hero">
            <div className="text-xs text-muted">
              {r.waterViewMode === 'full_emergency'
                ? dict.waterTotalStockLabel
                : dict.waterSafeDrinkingLabel}
            </div>
            <div className="text-xl font-extrabold tabular-nums">
              {r.waterViewMode === 'full_emergency'
                ? `${water.safeDrinkingStockL.toFixed(1)} + ${water.effectiveTechnicalStockL.toFixed(1)} ${dict.litersUnit}`
                : `${water.safeDrinkingStockL.toFixed(1)} ${dict.litersUnit}`}
            </div>
          </div>
          <div className="metric-hero">
            <div className="text-xs text-muted">{dict.waterDailyNeedLabel}</div>
            <div className="text-xl font-extrabold tabular-nums">
              {water.activeDailyL.toFixed(1)} {dict.litersPerDayUnit}
            </div>
          </div>
          <div className="metric-hero-accent">
            <div className="text-xs font-semibold text-[var(--accent-primary)]">
              {dict.waterReserveDaysLabel}
            </div>
            <div className="text-xl font-extrabold text-[var(--accent-primary)] tabular-nums">
              {water.activeReserveDays !== null
                ? `${water.activeReserveDays.toFixed(1)} ${dict.bottleneckUnitDays}`
                : '-'}
            </div>
          </div>
        </div>

        <FormulaDetails summary={dict.formulaToggleLabel}>
          <p className="tabular-nums">
            {dict.waterViewDrinking}: {water.drinkingDailyL.toFixed(1)} {dict.litersPerDayUnit} ·{' '}
            {dict.waterViewCooking}: {water.drinkingAndCookingDailyL.toFixed(1)}{' '}
            {dict.litersPerDayUnit} · {dict.waterViewFull}: {water.fullEmergencyDailyL.toFixed(1)}{' '}
            {dict.litersPerDayUnit} (×{water.heatMultiplier}).
          </p>
        </FormulaDetails>

        {/* All-Electric Apartment (No Gas) Burner Safety Toggle */}
        <div
          id="cooking-wh-card"
          className="space-y-2 border-t border-[var(--border-hairline)] pt-3"
        >
          <label className="tap-target inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={state.v2.electricStoveOnly === true}
              onChange={(ev) =>
                dispatch({
                  type: 'PATCH_V2',
                  patch: { electricStoveOnly: ev.target.checked },
                })
              }
              className="h-5 w-5"
            />
            <span>{dict.electricStoveToggleLabel}</span>
          </label>
          {state.v2.electricStoveOnly && (
            <div className="space-y-2.5">
              <AlertBanner tier="warn" badge={dict.alertBadgeWarn} title={dict.electricStoveTitle}>
                <p className="text-xs leading-relaxed">{dict.electricStoveBody}</p>
              </AlertBanner>
              <AlertBanner tier="info" badge={dict.alertBadgeInfo} title={dict.inductionTitle}>
                <p className="text-xs leading-relaxed">{dict.inductionBody}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{dict.inductionKettleNote}</p>
              </AlertBanner>
            </div>
          )}
        </div>

        {/* v5.5: Emergency Electric Boiler Tank Drain with 2-step Safety Lock */}
        <div className="surface-elevated space-y-2.5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold">{dict.boilerDrainTitle}</span>
            <div className="flex flex-wrap gap-1.5" aria-label={dict.boilerDrainVolumeLabel}>
              {[0, 50, 80, 100].map((vol) => (
                <button
                  key={vol}
                  type="button"
                  aria-pressed={boilerTankL === vol}
                  onClick={() => setBoilerTankL(vol)}
                  className={
                    boilerTankL === vol
                      ? 'btn-chip btn-chip-active px-2.5 text-xs font-bold tabular-nums'
                      : 'btn-chip px-2.5 text-xs tabular-nums'
                  }
                >
                  {vol} {dict.litersUnit}
                </button>
              ))}
            </div>
          </div>
          {boilerTankL > 0 && (
            <div className="space-y-2">
              <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={boilerStep1Ok}
                  onChange={(ev) => setBoilerStep1Ok(ev.target.checked)}
                  className="h-5 w-5"
                />
                <span>{dict.boilerDrainConfirm1Label}</span>
              </label>
              <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={boilerStep2Ok}
                  onChange={(ev) => setBoilerStep2Ok(ev.target.checked)}
                  className="h-5 w-5"
                />
                <span>{dict.boilerDrainConfirm2Label}</span>
              </label>
              {boilerTechReady ? (
                <div className="alert-ok text-xs font-semibold" role="status">
                  {dict.boilerDrainReadyNote.replace('{vol}', String(boilerTankL))}
                </div>
              ) : (
                <AlertBanner tier="danger" badge={dict.alertBadgeDanger}>
                  <span className="text-xs font-bold">{dict.boilerDrainBlockedWarn}</span>
                </AlertBanner>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. Static DSNS / MIA Order No. 1417 §2.11 Memo (Tier 1 Life Threat: NEVER collapsed) */}
      <AlertBanner
        tier="danger"
        badge={dict.alertBadgeDanger}
        title={dict.miaGasTitle}
        role="note"
      >
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-snug">
          {dict.miaGasBody.split('\n').map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </AlertBanner>

      {/* 4. FDA / USDA 4 / 24 / 48 h Fridge Safety Reference + Offline Outage Timer (v2.1B-C) */}
      <section className="surface-card space-y-4 p-5 sm:p-6" aria-label={dict.fdaFridgeTitle}>
        <h2 className="text-lg font-bold">{dict.fdaFridgeTitle}</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
          {dict.fdaFridgeBody.split('\n').map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        <div className="surface-elevated space-y-3 p-4">
          <h3 className="text-sm font-bold">{dict.fridgeTimerTitle}</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="fridge-elapsed" className="mb-1 block text-xs font-semibold text-muted">
                {dict.fridgeElapsedLabel}
              </label>
              <NumericInput
                id="fridge-elapsed"
                min={0}
                max={120}
                step={0.5}
                value={state.v2.fridgeElapsedHours}
                onChange={(fridgeElapsedHours) =>
                  dispatch({ type: 'PATCH_V2', patch: { fridgeElapsedHours } })
                }
              />
            </div>
            <div>
              <label htmlFor="fridge-freezer-load" className="mb-1 block text-xs font-semibold text-muted">
                {dict.fridgeFreezerLoadLabel}
              </label>
              <select
                id="fridge-freezer-load"
                value={state.v2.fridgeFreezerLoad}
                onChange={(ev) =>
                  dispatch({
                    type: 'PATCH_V2',
                    patch: { fridgeFreezerLoad: ev.target.value as FreezerLoadLevel },
                  })
                }
                className="input-base"
              >
                <option value="full">{dict.fridgeFreezerFull}</option>
                <option value="half">{dict.fridgeFreezerHalf}</option>
              </select>
            </div>
            <div>
              <label htmlFor="fridge-above4" className="mb-1 block text-xs font-semibold text-muted">
                {dict.fridgeAbove4CLabel}
              </label>
              <NumericInput
                id="fridge-above4"
                min={0}
                max={48}
                step={0.5}
                value={state.v2.fridgeAbove4CHours}
                onChange={(fridgeAbove4CHours) =>
                  dispatch({ type: 'PATCH_V2', patch: { fridgeAbove4CHours } })
                }
              />
            </div>
            <div>
              <label htmlFor="fridge-amb" className="mb-1 block text-xs font-semibold text-muted">
                {dict.fridgeAmbientHotLabel}
              </label>
              <NumericInput
                id="fridge-amb"
                min={0}
                max={50}
                step={1}
                value={state.v2.fridgeAmbientTempC}
                onChange={(fridgeAmbientTempC) =>
                  dispatch({ type: 'PATCH_V2', patch: { fridgeAmbientTempC } })
                }
              />
            </div>
          </div>

          {fridgeTimer.ambientHotLimitApplied && (
            <div className="alert-warn text-xs font-bold">{dict.fridgeHotLimitBadge}</div>
          )}

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={state.v2.fridgeDoorOpened}
              onChange={(ev) =>
                dispatch({ type: 'PATCH_V2', patch: { fridgeDoorOpened: ev.target.checked } })
              }
              className="h-5 w-5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
            />
            <span>{dict.fridgeDoorOpenedLabel}</span>
          </label>

          <div
            className={
              fridgeTimer.fridgeStatus === 'DISCARD_RISK'
                ? 'alert-danger text-sm font-semibold'
                : fridgeTimer.fridgeStatus === 'CAUTION'
                  ? 'alert-warn text-sm font-semibold'
                  : 'alert-ok text-sm font-semibold'
            }
            role="status"
          >
            <div>
              {fridgeTimer.fridgeStatus === 'DISCARD_RISK'
                ? dict.fridgeStatusDiscard
                : fridgeTimer.fridgeStatus === 'CAUTION'
                  ? dict.fridgeStatusCaution
                  : dict.fridgeStatusSafe}{' '}
              ({fridgeTimer.fridgeRemainingHours.toFixed(1)} / {fridgeTimer.fridgeLimitHours} {dict.bottleneckUnitHours})
            </div>
            <div className="mt-1 text-xs font-normal">
              {dict.fridgeFreezerLeftLabel}: {fridgeTimer.freezerRemainingHours.toFixed(1)} /{' '}
              {fridgeTimer.freezerLimitHours} {dict.bottleneckUnitHours}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted">{dict.fridgeCyclicWarn}</p>
          <p className="text-xs leading-relaxed text-muted">{dict.fridgeDiscardHint}</p>
        </div>
      </section>

      {/* 5. Fridge Printable Card (A4) & Copy Plain-Text Memo */}
      <section
        id="fridge-card-section"
        className="surface-card space-y-4 p-5 sm:p-6"
        aria-label={dict.fridgeCardTitle}
      >
        <div className="space-y-1">
          <h2 className="text-lg font-bold">{dict.fridgeCardTitle}</h2>
          <p className="text-sm text-muted">{dict.fridgeCardSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => triggerScopedPrint('fridge', (reason) => setPrintBlockedReason(reason))}
            className="btn-primary text-sm"
          >
            {dict.fridgeCardPrintBtn}
          </button>
          <button
            type="button"
            onClick={async () => {
              const acTxt =
                autonomy.ac.conservativeHours !== null && autonomy.ac.realisticHours !== null
                  ? `${autonomy.ac.conservativeHours.toFixed(1)}-${autonomy.ac.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                  : '-';
              const dcTxt =
                autonomy.dc.conservativeHours !== null && autonomy.dc.realisticHours !== null
                  ? `${autonomy.dc.conservativeHours.toFixed(1)}-${autonomy.dc.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                  : '-';
              const waterTxt =
                water.drinkingDays !== null
                  ? `${water.safeDrinkingStockL.toFixed(1)} ${dict.litersUnit} (~${water.drinkingDays.toFixed(1)} ${dict.bottleneckUnitDays})`
                  : '-';
              const memo = [
                `${dict.siteName}`,
                `${dict.acRuntimeLabel}: ${acTxt}`,
                `${dict.dcRuntimeLabel}: ${dcTxt}`,
                `${dict.waterSafeDrinkingLabel}: ${waterTxt}`,
                '112 / 101 / 104',
                dict.dsnsTitle,
              ].join('\n');
              try {
                await navigator.clipboard.writeText(memo);
                setCopyStatus(dict.fridgeCardCopied);
              } catch {
                setCopyStatus(null);
              }
            }}
            className="btn-secondary text-sm"
          >
            {dict.fridgeCardCopyBtn}
          </button>
          {copyStatus && (
            <span role="status" aria-live="polite" className="text-xs font-bold text-[var(--ok-text)]">
              {copyStatus}
            </span>
          )}
        </div>

        {printBlockedReason && (
          <AlertBanner tier="warn" badge={dict.alertBadgeWarn}>
            <div className="space-y-2">
              <p>
                {printBlockedReason === 'webview'
                  ? dict.webViewPrintBlockedHint
                  : dict.iosPrintBlockedHint}
              </p>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/${dict.locale}/${encodeSnapshotHash(state)}`;
                  void navigator.clipboard
                    ?.writeText(url)
                    .then(() => setCopyStatus(dict.fridgeCardCopied));
                }}
                className="btn-secondary text-xs"
              >
                {dict.copySnapshotSafariBtn}
              </button>
            </div>
          </AlertBanner>
        )}

        {printSlot &&
          createPortal(
            <div data-print-surface="fridge" className="fridge-print-only hidden space-y-3">
              <h3 className="text-xl font-extrabold">{dict.siteName}</h3>
              <p>
                <strong>{dict.acRuntimeLabel}:</strong>{' '}
                {autonomy.ac.conservativeHours !== null && autonomy.ac.realisticHours !== null
                  ? `${autonomy.ac.conservativeHours.toFixed(1)}-${autonomy.ac.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                  : '-'}
              </p>
              <p>
                <strong>{dict.dcRuntimeLabel}:</strong>{' '}
                {autonomy.dc.conservativeHours !== null && autonomy.dc.realisticHours !== null
                  ? `${autonomy.dc.conservativeHours.toFixed(1)}-${autonomy.dc.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                  : '-'}
              </p>
              <p>
                <strong>{dict.waterSafeDrinkingLabel}:</strong>{' '}
                {water.safeDrinkingStockL.toFixed(1)} {dict.litersUnit} ({water.bottles6L} × 6{' '}
                {dict.litersUnit},{' '}
                {water.drinkingDays !== null
                  ? `≈${water.drinkingDays.toFixed(1)} ${dict.bottleneckUnitDays}`
                  : '-'}
                )
              </p>
              <p className="text-sm">
                <strong>FDA/USDA:</strong> 4 / 24 / 48 {dict.bottleneckUnitHours} ·{' '}
                {dict.powerReturnTitle}
              </p>
              <p className="fridge-emergency-num font-extrabold">101 · 102 · 103 · 104 · 112</p>
              <p className="whitespace-pre-line font-semibold">{dict.fridgeCardPhonesLabel}</p>
              <p className="text-sm font-semibold">
                {dict.locale === 'en' ? '1549 "STRUM"' : '1549 «СТРУМ»'}
              </p>
              <p className="text-sm">{dict.dsnsBody.split('\n')[0]}</p>
              <div className="flex items-center gap-3 pt-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="-2 -2 29 29"
                  width="76"
                  height="76"
                  role="img"
                  aria-label={`QR: https://energokompas.org/${dict.locale}/`}
                >
                  <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
                  <path
                    fill="#000"
                    d="M0,0h7v1h-7zM9,0h1v1h-1zM14,0h1v1h-1zM16,0h1v1h-1zM18,0h7v1h-7zM0,1h1v1h-1zM6,1h1v1h-1zM8,1h2v1h-2zM11,1h2v1h-2zM15,1h2v1h-2zM18,1h1v1h-1zM24,1h1v1h-1zM0,2h1v1h-1zM2,2h3v1h-3zM6,2h1v1h-1zM9,2h3v1h-3zM15,2h2v1h-2zM18,2h1v1h-1zM20,2h3v1h-3zM24,2h1v1h-1zM0,3h1v1h-1zM2,3h3v1h-3zM6,3h1v1h-1zM8,3h2v1h-2zM11,3h4v1h-4zM18,3h1v1h-1zM20,3h3v1h-3zM24,3h1v1h-1zM0,4h1v1h-1zM2,4h3v1h-3zM6,4h1v1h-1zM10,4h1v1h-1zM12,4h1v1h-1zM16,4h1v1h-1zM18,4h1v1h-1zM20,4h3v1h-3zM24,4h1v1h-1zM0,5h1v1h-1zM6,5h1v1h-1zM8,5h1v1h-1zM10,5h1v1h-1zM15,5h2v1h-2zM18,5h1v1h-1zM24,5h1v1h-1zM0,6h7v1h-7zM8,6h1v1h-1zM10,6h1v1h-1zM12,6h1v1h-1zM14,6h1v1h-1zM16,6h1v1h-1zM18,6h7v1h-7zM11,7h1v1h-1zM14,7h1v1h-1zM16,7h1v1h-1zM0,8h5v1h-5zM6,8h9v1h-9zM17,8h1v1h-1zM19,8h1v1h-1zM21,8h1v1h-1zM23,8h1v1h-1zM0,9h1v1h-1zM3,9h3v1h-3zM8,9h2v1h-2zM11,9h2v1h-2zM14,9h1v1h-1zM16,9h1v1h-1zM19,9h1v1h-1zM23,9h1v1h-1zM0,10h3v1h-3zM5,10h3v1h-3zM9,10h1v1h-1zM13,10h1v1h-1zM15,10h3v1h-3zM19,10h1v1h-1zM21,10h1v1h-1zM23,10h2v1h-2zM0,11h1v1h-1zM2,11h1v1h-1zM5,11h1v1h-1zM8,11h5v1h-5zM14,11h1v1h-1zM19,11h1v1h-1zM24,11h1v1h-1zM2,12h2v1h-2zM6,12h4v1h-4zM11,12h3v1h-3zM17,12h2v1h-2zM20,12h1v1h-1zM22,12h3v1h-3zM0,13h2v1h-2zM5,13h1v1h-1zM8,13h1v1h-1zM10,13h2v1h-2zM13,13h1v1h-1zM16,13h1v1h-1zM19,13h1v1h-1zM21,13h1v1h-1zM23,13h1v1h-1zM0,14h1v1h-1zM3,14h1v1h-1zM6,14h1v1h-1zM9,14h2v1h-2zM13,14h9v1h-9zM23,14h2v1h-2zM0,15h1v1h-1zM2,15h1v1h-1zM4,15h2v1h-2zM7,15h1v1h-1zM16,15h5v1h-5zM24,15h1v1h-1zM0,16h1v1h-1zM2,16h1v1h-1zM6,16h3v1h-3zM13,16h2v1h-2zM16,16h5v1h-5zM22,16h1v1h-1zM8,17h2v1h-2zM11,17h1v1h-1zM13,17h1v1h-1zM15,17h2v1h-2zM20,17h2v1h-2zM0,18h7v1h-7zM8,18h3v1h-3zM13,18h2v1h-2zM16,18h1v1h-1zM18,18h1v1h-1zM20,18h1v1h-1zM22,18h3v1h-3zM0,19h1v1h-1zM6,19h1v1h-1zM9,19h1v1h-1zM11,19h1v1h-1zM14,19h1v1h-1zM16,19h1v1h-1zM20,19h2v1h-2zM24,19h1v1h-1zM0,20h1v1h-1zM2,20h3v1h-3zM6,20h1v1h-1zM8,20h1v1h-1zM10,20h11v1h-11zM22,20h2v1h-2zM0,21h1v1h-1zM2,21h3v1h-3zM6,21h1v1h-1zM8,21h1v1h-1zM10,21h3v1h-3zM14,21h1v1h-1zM16,21h3v1h-3zM20,21h5v1h-5zM0,22h1v1h-1zM2,22h3v1h-3zM6,22h1v1h-1zM8,22h1v1h-1zM13,22h1v1h-1zM17,22h1v1h-1zM21,22h2v1h-2zM24,22h1v1h-1zM0,23h1v1h-1zM6,23h1v1h-1zM8,23h4v1h-4zM15,23h2v1h-2zM18,23h4v1h-4zM24,23h1v1h-1zM0,24h7v1h-7zM8,24h1v1h-1zM12,24h3v1h-3zM19,24h6v1h-6z"
                  />
                </svg>
                <p className="text-xs font-semibold">{dict.fridgeQrCaption}</p>
              </div>
            </div>,
            printSlot,
          )}
      </section>

      {/* Group 2: Off-season Battery Storage */}
      <h2 className="pt-1 text-xs font-extrabold tracking-wider text-muted uppercase">
        {dict.resGroupSafetyWarmth}
      </h2>

      {/* 2. Off-season Battery Storage + .ics Export */}
      <section className="surface-card space-y-5 p-5 sm:p-6" aria-labelledby="storage-heading">
        <div className="flex items-start gap-3">
          <span className="step-badge" aria-hidden="true">
            2
          </span>
          <div className="space-y-0.5">
            <h2 id="storage-heading" className="text-lg font-bold sm:text-xl">
              {dict.storageTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted">{dict.storageSubtitle}</p>
          </div>
        </div>

        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="surface-elevated flex items-center justify-between gap-2 p-3">
            <div>
              <div className="text-xs text-muted">{dict.storageLinkedChemistry}</div>
              <div className="font-bold">{chem}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'SET_TAB', tab: 'energy' });
                window.requestAnimationFrame(() => {
                  document.getElementById('station-heading')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                });
              }}
              className="btn-secondary px-2.5 py-1 text-xs"
            >
              {dict.editInEnergyBtn}
            </button>
          </div>
          <div className="surface-elevated p-3">
            <div className="text-xs text-muted">{dict.storageTargetRange}</div>
            <div className="font-bold tabular-nums">
              {storage.targetSocRangePct[0] === storage.targetSocRangePct[1]
                ? `${storage.targetSocRangePct[0]}% (min ${storage.minSafeSocPct}%)`
                : `${storage.targetSocRangePct[0]}-${storage.targetSocRangePct[1]}%`}
            </div>
          </div>
          <div className="surface-elevated p-3">
            <div className="text-xs text-muted">{dict.storageTempRange}</div>
            <div className="font-bold tabular-nums">
              +{storage.tempRangeC[0]}…+{storage.tempRangeC[1]} °C
            </div>
          </div>
        </div>

        <div className="grid items-end gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="st-soc" className="mb-1 block text-xs font-semibold text-muted">
              {dict.storageStartSocLabel}
            </label>
            <NumericInput
              id="st-soc"
              min={10}
              max={100}
              value={r.storageStartSocPct}
              onChange={(storageStartSocPct) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { storageStartSocPct } })
              }
            />
          </div>
          <div>
            <label htmlFor="st-sd" className="mb-1 block text-xs font-semibold text-muted">
              {dict.storageSelfDischargeLabel}
            </label>
            <NumericInput
              id="st-sd"
              min={0.1}
              max={20}
              step={0.1}
              value={r.storageSelfDischargePerMo}
              onChange={(storageSelfDischargePerMo) =>
                dispatch({ type: 'PATCH_RESOURCES', patch: { storageSelfDischargePerMo } })
              }
            />
          </div>
          <div>
            <label htmlFor="st-date" className="mb-1 block text-xs font-semibold text-muted">
              {dict.storageStartDateLabel}
            </label>
            <input
              id="st-date"
              type="date"
              value={r.storageStartDateIso}
              onChange={(ev) =>
                dispatch({
                  type: 'PATCH_RESOURCES',
                  patch: { storageStartDateIso: ev.target.value || r.storageStartDateIso },
                })
              }
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="st-temp" className="mb-1 block text-xs font-semibold text-muted">
              {dict.storageAmbientTempLabel}
            </label>
            <NumericInput
              id="st-temp"
              min={-10}
              max={50}
              step={1}
              value={storageAmbientC}
              onChange={setStorageAmbientC}
            />
          </div>
        </div>

        {storage.highTempDegradationWarn && (
          <AlertBanner tier="warn" badge={dict.alertBadgeWarn}>
            <span className="text-xs font-semibold">{dict.storageSummerWarn}</span>
          </AlertBanner>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="surface-elevated p-3.5">
            <div className="text-xs text-muted">{dict.storageProjectedSocLabel}</div>
            <div className="text-xl font-extrabold tabular-nums">
              {storage.projectedSocPct.toFixed(1)}%
            </div>
          </div>
          <div className="surface-elevated p-3.5">
            <div className="text-xs text-muted">{dict.storageNextCheckLabel}</div>
            <div className="text-xl font-extrabold text-[var(--accent-primary)] tabular-nums">
              {humanCheckDate} · {intervalLabel}
            </div>
          </div>
        </div>

        {storage.needsBmsCalibrationMemo && (
          <p className="surface-elevated p-3 text-xs leading-relaxed text-muted">
            {dict.storageBmsMemo}
          </p>
        )}
        <p className="surface-elevated p-3 text-xs leading-relaxed text-muted">
          {dict.storageOffHint}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={handleExportIcs} className="btn-primary text-sm">
            <svg className="h-5 w-5" aria-hidden="true">
              <use href="#ic-calendar" />
            </svg>
            <span>{dict.icsExportBtn}</span>
          </button>
          {storage.needsBmsCalibrationMemo && (
            <button
              type="button"
              onClick={() => {
                const nextBalIso = addCalendarMonthsIso(r.storageStartDateIso, 3);
                const ics = generateIcsCalendar({
                  dtstampUtc: getUtcDtstamp(),
                  events: [
                    {
                      stableKey: 'lifepo4-bms-balance',
                      startDateIso: nextBalIso,
                      summary: dict.storageBmsBalanceBtn,
                      description: dict.storageBmsMemo,
                    },
                  ],
                });
                void shareOrDownloadIcs({
                  icsContent: ics,
                  filename: `energokompas-bms-${nextBalIso}.ics`,
                  shareTitle: dict.storageBmsBalanceBtn,
                }).then(() => setIcsStatus(dict.icsExportDone));
              }}
              className="btn-secondary text-sm"
            >
              {dict.storageBmsBalanceBtn}
            </button>
          )}
          {icsStatus && (
            <span role="status" aria-live="polite" className="text-xs font-bold text-[var(--ok-text)]">
              {icsStatus}
            </span>
          )}
        </div>

        <FormulaDetails summary={dict.formulaToggleLabel}>
          <p className="tabular-nums">
            {storage.startSocPct}% − {storage.selfDischargePctPerMonth}% ×{' '}
            {storage.checkIntervalMonths} = <strong>{storage.projectedSocPct.toFixed(1)}%</strong>{' '}
            (min {storage.minSafeSocPct}%).
          </p>
        </FormulaDetails>
      </section>
        </div>
      )}

      {resSubtab === 'gen' && (
        <div className="space-y-6">
      {/* Group 3: Generator, Fuel & Home */}
      <h2 className="pt-1 text-xs font-extrabold tracking-wider text-muted uppercase">
        {dict.resGroupGenFuel}
      </h2>

      {/* 6-7b: Generator/E10, FIFO & Room Cooling */}
      <div className="space-y-4">
      {/* 6 (v2.0): E10 Fuel Rotation & Generator Engine Hours */}
      <details className="surface-card overflow-hidden">
        <summary className="accordion-summary">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="font-bold leading-snug">{dict.genFuelTitle}</div>
            <div className="text-xs leading-relaxed text-muted">{dict.genFuelSubtitle}</div>
          </div>
          <span className="accordion-chevron" aria-hidden="true">▾</span>
        </summary>
        <div className="accordion-body space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="v2-fuel-type" className="mb-1 block text-xs font-semibold text-muted">
                {dict.fuelTypeLabel}
              </label>
              <select
                id="v2-fuel-type"
                value={state.v2.fuelType}
                onChange={(ev) =>
                  dispatch({ type: 'PATCH_V2', patch: { fuelType: ev.target.value as FuelType } })
                }
                className="field-select"
              >
                <option value="E10">{dict.fuelTypeE10}</option>
                <option value="E0_A98">{dict.fuelTypeA98}</option>
                <option value="DIESEL">{dict.fuelTypeDiesel}</option>
              </select>
            </div>
            <div>
              <label htmlFor="v2-fuel-date" className="mb-1 block text-xs font-semibold text-muted">
                {dict.fuelStorageDateLabel}
              </label>
              <input
                id="v2-fuel-date"
                type="date"
                value={state.v2.fuelStorageDateIso}
                onChange={(ev) => {
                  if (ev.target.value) {
                    dispatch({ type: 'PATCH_V2', patch: { fuelStorageDateIso: ev.target.value } });
                  }
                }}
                className="field-input"
              />
            </div>
            <div className="metric-hero">
              <div className="text-xs text-muted">{dict.fuelRotateByLabel}</div>
              <div className="text-lg font-extrabold tabular-nums">
                {formatHumanIsoDate(fuelGen.rotateByDateIso, dict.locale)}
              </div>
            </div>
          </div>

          {fuelGen.rotationDue && (
            <div className="alert-danger text-sm font-semibold" role="alert">
              {dict.fuelRotationDueAlert}
            </div>
          )}

          <p className="surface-elevated p-3 text-xs leading-relaxed text-muted">
            {dict.fuelE10LawNote}
          </p>

          {/* v3.2 Spring Conservation E10 (Law No. 4777-IX) */}
          {(() => {
            const storedEpoch = Date.parse(`${state.v2.fuelStorageDateIso}T00:00:00Z`);
            const nowEpoch = Date.parse(`${todayIso}T00:00:00Z`);
            const daysStored =
              Number.isFinite(storedEpoch) && Number.isFinite(nowEpoch)
                ? Math.max(0, Math.floor((nowEpoch - storedEpoch) / 86_400_000))
                : 0;
            const month1 = Number(todayIso.slice(5, 7)) || 4;
            const e10Cons = evaluateE10Conservation({
              fuelType: state.v2.fuelType,
              daysStored,
              month1Based: month1,
              stabilized: e10Stabilized,
            });
            return (
              <div className="surface-elevated space-y-2 border border-[var(--border-hairline)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-xs">{dict.e10SpringModeLabel}</strong>
                  <span
                    className={
                      e10Cons.phaseRisk === 'HIGH'
                        ? 'status-pill-danger text-xs'
                        : e10Cons.phaseRisk === 'MEDIUM'
                          ? 'status-pill-warn text-xs'
                          : 'status-pill-ok text-xs'
                    }
                  >
                    {e10Cons.storageWindowDays[0]}-{e10Cons.storageWindowDays[1]}{' '}
                    {dict.bottleneckUnitDays} (
                    {e10Cons.phaseRisk === 'HIGH'
                      ? dict.riskHighLabel
                      : e10Cons.phaseRisk === 'MEDIUM'
                        ? dict.riskMediumLabel
                        : dict.riskLowLabel}
                    )
                  </span>
                </div>
                <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={e10Stabilized}
                    onChange={(ev) => setE10Stabilized(ev.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>{dict.e10StabilizedLabel}</span>
                </label>
                <p className="text-xs text-muted">{dict.e10SpringSeasonWarn}</p>
                <p className="text-xs leading-relaxed text-muted">{dict.e10SpringChecklist}</p>
                <button
                  type="button"
                  onClick={() => {
                    const nextRunIso = addCalendarMonthsIso(todayIso, 2);
                    const ics = generateIcsCalendar({
                      dtstampUtc: getUtcDtstamp(),
                      events: [
                        {
                          stableKey: 'generator-spring-30m-run',
                          startDateIso: nextRunIso,
                          summary: dict.e10SpringIcsSummary,
                          description: dict.e10SpringChecklist,
                        },
                      ],
                    });
                    void shareOrDownloadIcs({
                      icsContent: ics,
                      filename: `energokompas-gen-run-${nextRunIso}.ics`,
                      shareTitle: dict.e10SpringIcsSummary,
                    }).then(() => setGenIcsStatus(dict.icsExportDone));
                  }}
                  className="btn-secondary text-xs"
                >
                  {dict.e10SpringIcsBtn}
                </button>
              </div>
            );
          })()}

          <div className="surface-elevated space-y-3 p-3">
            <div className="text-xs font-bold">{dict.genCalcTitle}</div>
            <div className="grid gap-2 sm:grid-cols-5">
              <div>
                <label htmlFor="gen-kw" className="mb-1 block text-xs text-muted">
                  {dict.genRatedKwLabel}
                </label>
                <NumericInput
                  id="gen-kw"
                  min={0.5}
                  max={30}
                  step={0.5}
                  value={state.v2.genRatedKw}
                  onChange={(genRatedKw) => dispatch({ type: 'PATCH_V2', patch: { genRatedKw } })}
                />
              </div>
              <div>
                <label htmlFor="gen-load" className="mb-1 block text-xs text-muted">
                  {dict.genLoadPctLabel}
                </label>
                <select
                  id="gen-load"
                  value={state.v2.genLoadPct}
                  onChange={(ev) =>
                    dispatch({
                      type: 'PATCH_V2',
                      patch: { genLoadPct: Number(ev.target.value) as GeneratorLoadPct },
                    })
                  }
                  className="field-select"
                >
                  <option value={25}>25%</option>
                  <option value={50}>50%</option>
                  <option value={75}>75%</option>
                </select>
              </div>
              <div>
                <label htmlFor="gen-price" className="mb-1 block text-xs text-muted">
                  {dict.genFuelPriceLabel}
                </label>
                <NumericInput
                  id="gen-price"
                  min={1}
                  max={300}
                  step={1}
                  value={state.v2.genFuelPrice}
                  onChange={(genFuelPrice) =>
                    dispatch({ type: 'PATCH_V2', patch: { genFuelPrice } })
                  }
                />
              </div>
              <div>
                <label htmlFor="gen-tank" className="mb-1 block text-xs text-muted">
                  {dict.genTankLitersLabel}
                </label>
                <NumericInput
                  id="gen-tank"
                  min={1}
                  max={200}
                  step={1}
                  value={state.v2.genTankLiters}
                  onChange={(genTankLiters) =>
                    dispatch({ type: 'PATCH_V2', patch: { genTankLiters } })
                  }
                />
              </div>
              <div>
                <label htmlFor="gen-grp" className="mb-1 block text-xs text-muted">
                  {dict.genGroupLitersLabel}
                </label>
                <NumericInput
                  id="gen-grp"
                  min={0}
                  max={500}
                  step={5}
                  value={state.v2.genGroupLiters}
                  onChange={(genGroupLiters) =>
                    dispatch({ type: 'PATCH_V2', patch: { genGroupLiters } })
                  }
                />
              </div>
            </div>
            <div className="text-xs font-semibold tabular-nums">
              {dict.genBurnRateLabel}: {genFuelCalc.litersPerHour.toFixed(2)}{' '}
              {dict.litersUnit}/{dict.bottleneckUnitHours} ·{' '}
              {genFuelCalc.hoursPerTank.toFixed(1)} {dict.bottleneckUnitHours} ·{' '}
              {genFuelCalc.uahPerKwh !== null ? genFuelCalc.uahPerKwh.toFixed(1) : '-'}{' '}
              {dict.uahPerKwhUnit}
            </div>
            {genFuelCalc.exceedsGarage40L && (
              <AlertBanner tier="warn" badge={dict.alertBadgeWarn}>
                <span className="font-semibold">{dict.genMia1417GarageWarn}</span>
              </AlertBanner>
            )}
            {genFuelCalc.exceedsGroup100L && (
              <AlertBanner tier="danger" badge={dict.alertBadgeDanger}>
                <span className="font-bold">{dict.genMia67Warn}</span>
              </AlertBanner>
            )}
            <details className="text-xs text-muted">
              <summary className="cursor-pointer font-semibold underline underline-offset-2">
                {dict.legalDetailsToggle}
              </summary>
              <p className="mt-1 leading-relaxed">{dict.genLimitsBreakdown}</p>
            </details>

            <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2">
              <div className="text-xs font-bold">{dict.hybridTitle}</div>
              <div className="grid items-end gap-2 sm:grid-cols-4">
                <div>
                  <label htmlFor="hyb-w" className="mb-1 block text-xs text-muted">
                    {dict.hybridDirectLoadLabel}
                  </label>
                  <NumericInput
                    id="hyb-w"
                    min={50}
                    max={3000}
                    step={50}
                    value={state.v2.hybridDirectW}
                    onChange={(hybridDirectW) =>
                      dispatch({ type: 'PATCH_V2', patch: { hybridDirectW } })
                    }
                  />
                </div>
                <div className="text-xs tabular-nums">
                  <div className="text-muted">{dict.hybridDirectCostLabel}</div>
                  <strong>
                    ~{hybridCycle.directUahPerKwh.toFixed(1)} {dict.uahPerKwhUnit}
                  </strong>
                </div>
                <div className="text-xs tabular-nums">
                  <div className="text-muted">{dict.hybridCycleCostLabel}</div>
                  <strong className="text-[var(--ok-text)]">
                    ~{hybridCycle.hybridUahPerKwh.toFixed(1)} {dict.uahPerKwhUnit}
                  </strong>
                </div>
                <div className="text-xs tabular-nums">
                  <div className="text-muted">{dict.hybridSavingLabel}</div>
                  <strong className="text-[var(--accent-primary)]">
                    {hybridCycle.savingPct > 0 ? `-${hybridCycle.savingPct.toFixed(0)}%` : '0%'}
                  </strong>
                </div>
              </div>
              <p className="text-[11px] text-muted tabular-nums">
                {dict.hybridCvNote}: ~{hybridCycle.full100CycleUahPerKwh.toFixed(1)}{' '}
                {dict.uahPerKwhUnit} (
                {hybridCycle.full100SavingPct > 0
                  ? `-${hybridCycle.full100SavingPct.toFixed(0)}%`
                  : '0%'}
                )
              </p>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2">
              <div className="text-xs font-bold">{dict.coTitle}</div>
              <p className="text-xs leading-relaxed text-muted">{dict.coBody}</p>
              <button
                type="button"
                onClick={() => {
                  const nextCoDate = addCalendarMonthsIso(todayIso, 1);
                  const ics = generateIcsCalendar({
                    dtstampUtc: getUtcDtstamp(),
                    events: [
                      {
                        stableKey: 'co-detector-monthly-test',
                        startDateIso: nextCoDate,
                        summary: dict.coIcsSummary,
                        description: dict.coIcsDesc,
                      },
                    ],
                  });
                  void shareOrDownloadIcs({
                    icsContent: ics,
                    filename: `energokompas-co-test-${nextCoDate}.ics`,
                    shareTitle: dict.coIcsSummary,
                  });
                }}
                className="btn-secondary text-xs"
              >
                {dict.coIcsBtn}
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="v2-gen-h" className="mb-1 block text-xs font-semibold text-muted">
                {dict.genHoursLabel}
              </label>
              <NumericInput
                id="v2-gen-h"
                min={0}
                max={10000}
                value={state.v2.genEngineHours}
                onChange={(genEngineHours) => dispatch({ type: 'PATCH_V2', patch: { genEngineHours } })}
              />
            </div>
            <div>
              <label htmlFor="v2-gen-oil" className="mb-1 block text-xs font-semibold text-muted">
                {dict.genLastOilLabel}
              </label>
              <NumericInput
                id="v2-gen-oil"
                min={0}
                max={10000}
                value={state.v2.genLastOilHours}
                onChange={(genLastOilHours) =>
                  dispatch({ type: 'PATCH_V2', patch: { genLastOilHours } })
                }
              />
            </div>
            <div>
              <label htmlFor="v2-gen-int" className="mb-1 block text-xs font-semibold text-muted">
                {dict.genOilIntervalLabel}
              </label>
              <NumericInput
                id="v2-gen-int"
                min={10}
                max={500}
                value={state.v2.genOilIntervalHours}
                onChange={(genOilIntervalHours) =>
                  dispatch({ type: 'PATCH_V2', patch: { genOilIntervalHours } })
                }
              />
            </div>
          </div>

          {fuelGen.oilChangeDue && (
            <div className="alert-warn text-sm font-semibold" role="status">
              {dict.genOilDueAlert}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const ics = generateIcsCalendar({
                  dtstampUtc: getUtcDtstamp(),
                  events: [
                    {
                      stableKey: `fuel-rotation-${state.v2.fuelType.toLowerCase()}`,
                      startDateIso: fuelGen.rotateByDateIso,
                      summary: `${dict.fuelRotateByLabel} (${state.v2.fuelType})`,
                      description: dict.fuelE10LawNote,
                    },
                  ],
                });
                void shareOrDownloadIcs({
                  icsContent: ics,
                  filename: `energokompas-fuel-${fuelGen.rotateByDateIso}.ics`,
                  shareTitle: `${dict.fuelRotateByLabel} (${state.v2.fuelType})`,
                }).then(() => setGenIcsStatus(dict.icsExportDone));
              }}
              className="btn-secondary text-sm"
            >
              {dict.genIcsBtn}
            </button>
            {genIcsStatus && (
              <span role="status" className="text-xs font-bold text-[var(--ok-text)]">
                {genIcsStatus}
              </span>
            )}
          </div>
        </div>
      </details>

      {/* 7b (v2.1B-D): Winter Room Cooling Estimator (+5°C / 0°C) */}
      <ResourcesRoomCoolingSection resDict={rDict} forceOpen={lastPresetId === 'room-cooling'} />

      {/* Secondary / House-specific tools collapsed in Simple Apartment mode */}
      {(() => {
        const dew = calculateDewPointAndMoldRisk({
          indoorTempC: state.v2.dewIndoorTempC ?? 20,
          relativeHumidityPct: state.v2.dewRhPct ?? 60,
          surfaceTempC: state.v2.dewSurfaceTempC ?? 14,
        });
        const statusText =
          dew.status === 'CONDENSATION'
            ? dict.dewCondStatus
            : dew.status === 'MOLD_RISK'
              ? dict.dewMoldStatus
              : dew.status === 'CAUTION'
                ? dict.dewCautionStatus
                : dict.dewSafeStatus;
        const hydro = calculateHydroaccumulatorUsableL({
          tankLiters: state.v2.hydroTankL ?? 100,
          prechargeBar: state.v2.hydroPrechargeBar ?? 1.35,
          cutInBar: state.v2.hydroCutInBar ?? 1.5,
          cutOutBar: state.v2.hydroCutOutBar ?? 3.0,
        });
        const indoorT = state.v2.dewIndoorTempC ?? 20;
        const prechargeVal = state.v2.hydroPrechargeBar ?? 1.35;
        const uncheckedAir = prechargeVal <= 0.6;
        const rareContent = (
          <div className="space-y-4">
            {/* 7 (v2.0): Generic Household FIFO Stock Expiry Tracker */}
            <ResourcesFifoSection resDict={rDict} />

            {/* 7b-2 (v3.2): Dew Point & ISO 13788 Mold-Risk Calculator */}
            <section className="surface-card space-y-3 p-5" aria-label={dict.dewTitle}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold">{dict.dewTitle}</h3>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'PATCH_V2',
                      patch: { dewIndoorTempC: 20, dewRhPct: 65, dewSurfaceTempC: 13 },
                    })
                  }
                  className="btn-chip px-2.5 text-xs"
                >
                  {dict.dewPanelPresetBtn}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'PATCH_V2',
                      patch: { dewSurfaceTempC: Math.round((indoorT - 3) * 2) / 2 },
                    })
                  }
                  className="btn-chip px-2.5 text-xs"
                >
                  {dict.dewProxyDryBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'PATCH_V2',
                      patch: { dewSurfaceTempC: Math.round((indoorT - 6) * 2) / 2 },
                    })
                  }
                  className="btn-chip px-2.5 text-xs"
                >
                  {dict.dewProxyColdCornerBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'PATCH_V2',
                      patch: { dewSurfaceTempC: Math.round((indoorT - 9) * 2) / 2 },
                    })
                  }
                  className="btn-chip px-2.5 text-xs"
                >
                  {dict.dewProxyCondBtn}
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="dew-tin" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.dewIndoorTempLabel}
                  </label>
                  <NumericInput
                    id="dew-tin"
                    min={0}
                    max={40}
                    step={0.5}
                    value={indoorT}
                    onChange={(dewIndoorTempC) =>
                      dispatch({ type: 'PATCH_V2', patch: { dewIndoorTempC } })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="dew-rh" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.dewRhLabel}
                  </label>
                  <NumericInput
                    id="dew-rh"
                    min={5}
                    max={100}
                    step={1}
                    value={state.v2.dewRhPct ?? 60}
                    onChange={(dewRhPct) => dispatch({ type: 'PATCH_V2', patch: { dewRhPct } })}
                  />
                </div>
                <div>
                  <label htmlFor="dew-tsurf" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.dewSurfTempLabel}
                  </label>
                  <NumericInput
                    id="dew-tsurf"
                    min={-20}
                    max={40}
                    step={0.5}
                    value={state.v2.dewSurfaceTempC ?? 14}
                    onChange={(dewSurfaceTempC) =>
                      dispatch({ type: 'PATCH_V2', patch: { dewSurfaceTempC } })
                    }
                  />
                </div>
              </div>
              <div
                className={
                  dew.status === 'CONDENSATION' || dew.status === 'MOLD_RISK'
                    ? 'alert-danger text-xs sm:text-sm font-semibold tabular-nums'
                    : dew.status === 'CAUTION'
                      ? 'alert-warn text-xs sm:text-sm font-semibold tabular-nums'
                      : 'alert-ok text-xs sm:text-sm font-semibold tabular-nums'
                }
                role="status"
              >
                <div>{statusText}</div>
                <div className="mt-1 text-xs font-normal">
                  {dict.dewPointOutLabel}: {dew.dewPointC.toFixed(1)} °C · {dict.dewSurfRhLabel}:{' '}
                  {dew.surfaceRhPct.toFixed(0)}%
                </div>
              </div>
              <p className="text-xs text-muted">{dict.dewVentHint}</p>
            </section>

            {/* 7b-3 (v3.2): Borehole Hydroaccumulator Usable Reserve (Boyle-Mariotte) */}
            <section
              id="hydro-section"
              className="surface-card space-y-3 p-5"
              aria-label={dict.hydroTitle}
            >
              <h3 className="text-base font-bold">{dict.hydroTitle}</h3>
              <label className="tap-target inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={uncheckedAir}
                  onChange={(ev) =>
                    dispatch({
                      type: 'PATCH_V2',
                      patch: {
                        hydroPrechargeBar: ev.target.checked
                          ? 0.5
                          : Math.round((state.v2.hydroCutInBar ?? 1.5) * 0.9 * 100) / 100,
                      },
                    })
                  }
                  className="h-5 w-5"
                />
                <span>{dict.hydroUncheckedAirLabel}</span>
              </label>
              <div className="grid items-end gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor="hy-tank" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.hydroTankLabel}
                  </label>
                  <NumericInput
                    id="hy-tank"
                    min={10}
                    max={5000}
                    step={10}
                    value={state.v2.hydroTankL ?? 100}
                    onChange={(hydroTankL) => dispatch({ type: 'PATCH_V2', patch: { hydroTankL } })}
                  />
                </div>
                <div>
                  <label htmlFor="hy-pre" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.hydroPrechargeLabel}
                  </label>
                  <NumericInput
                    id="hy-pre"
                    min={0}
                    max={8}
                    step={0.05}
                    value={prechargeVal}
                    onChange={(hydroPrechargeBar) =>
                      dispatch({ type: 'PATCH_V2', patch: { hydroPrechargeBar } })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="hy-in" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.hydroCutInLabel}
                  </label>
                  <NumericInput
                    id="hy-in"
                    min={0.5}
                    max={8}
                    step={0.1}
                    value={state.v2.hydroCutInBar ?? 1.5}
                    onChange={(hydroCutInBar) =>
                      dispatch({ type: 'PATCH_V2', patch: { hydroCutInBar } })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="hy-out" className="mb-1 block text-xs font-semibold text-muted">
                    {dict.hydroCutOutLabel}
                  </label>
                  <NumericInput
                    id="hy-out"
                    min={1}
                    max={10}
                    step={0.1}
                    value={state.v2.hydroCutOutBar ?? 3.0}
                    onChange={(hydroCutOutBar) =>
                      dispatch({ type: 'PATCH_V2', patch: { hydroCutOutBar } })
                    }
                  />
                </div>
              </div>
              <div className="metric-hero-accent space-y-1 text-sm font-bold tabular-nums">
                <div className="text-xs font-normal text-muted">{dict.hydroUsableLabel}</div>
                <div>
                  {hydro.usableL.toFixed(1)} {dict.litersUnit} ({hydro.usablePct.toFixed(1)}%)
                </div>
                <div className="text-xs font-normal text-muted">
                  {dict.hydroRangeLabel}: {hydro.minUsableAtCutInL.toFixed(1)}-
                  {hydro.maxTotalDrainL.toFixed(1)} {dict.litersUnit}
                </div>
              </div>
              {hydro.prechargeStatus === 'LOW_PRESSURE_RISK' && (
                <AlertBanner tier="warn" badge={dict.alertBadgeWarn}>
                  {dict.hydroFlatBladderWarn}
                </AlertBanner>
              )}
              {hydro.prechargeStatus === 'OVER_PRECHARGE' && (
                <AlertBanner tier="warn" badge={dict.alertBadgeWarn}>
                  {dict.hydroOverPreWarn}
                </AlertBanner>
              )}
            </section>
          </div>
        );

        if (state.uiMode === 'simple' && !isHouseScenario) {
          return (
            <details
              className="surface-card overflow-hidden"
              open={lastPresetId === 'hydroaccumulator'}
            >
              <summary className="accordion-summary">
                <span className="font-bold leading-snug">{dict.resRareToolsSummary}</span>
                <span className="accordion-chevron" aria-hidden="true">
                  ▾
                </span>
              </summary>
              <div className="accordion-body">{rareContent}</div>
            </details>
          );
        }
        return rareContent;
      })()}
      </div>
        </div>
      )}

      {/* 7c (v2.5): Unified Lazy OSBB Hub (inside For HOA sub-tab, full-width without extra wrapper) */}
      {resSubtab === 'osbb' && (
        <section id="osbb-hub-section" className="space-y-4" aria-label={dict.resContextOsbbLabel}>
          <Suspense
            fallback={
              <div className="surface-card min-h-[96px] space-y-2 p-4 text-xs text-muted" role="status" aria-live="polite">
                <div className="h-4 w-44 rounded bg-[var(--bg-elevated)]" aria-hidden="true" />
                <p>{dict.loadingSectionLabel}</p>
              </div>
            }
          >
            <OsbbToolsHub
              initialSubTab={lastPresetId === 'osbb-gen' ? 'gen' : 'share'}
            />
          </Suspense>
        </section>
      )}

      {resSubtab === 'water' && (() => {
        const newTabLabel =
          dict.locale === 'en'
            ? 'opens in a new tab'
            : dict.locale === 'ru'
              ? 'открывается в новой вкладке'
              : 'відкривається у новій вкладці';
        const waterSources =
          dict.locale === 'en'
            ? [
                { href: 'https://dsns.gov.ua', label: 'State Emergency Service of Ukraine (dsns.gov.ua)' },
                {
                  href: 'https://zakon.rada.gov.ua/laws/show/z0252-15',
                  label: 'MIA Order No. 1417: Fire Safety Rules (zakon.rada.gov.ua)',
                },
                {
                  href: 'https://moz.gov.ua',
                  label: 'Ministry of Health / DSanPiN 2.2.4-171-10 (moz.gov.ua)',
                },
                { href: 'https://www.fsis.usda.gov', label: 'USDA / FDA Food Safety (4 / 24 / 48 h)' },
              ]
            : dict.locale === 'ru'
              ? [
                  { href: 'https://dsns.gov.ua', label: 'ГСЧС Украины (dsns.gov.ua)' },
                  {
                    href: 'https://zakon.rada.gov.ua/laws/show/z0252-15',
                    label: 'Приказ МВД № 1417: Правила пожарной безопасности (zakon.rada.gov.ua)',
                  },
                  {
                    href: 'https://moz.gov.ua',
                    label: 'МОЗ Украины / ДСанПиН 2.2.4-171-10 (moz.gov.ua)',
                  },
                  { href: 'https://www.fsis.usda.gov', label: 'USDA / FDA Food Safety (4 / 24 / 48 ч)' },
                ]
              : [
                  { href: 'https://dsns.gov.ua', label: 'ДСНС України (dsns.gov.ua)' },
                  {
                    href: 'https://zakon.rada.gov.ua/laws/show/z0252-15',
                    label: 'Наказ МВС № 1417: Правила пожежної безпеки (zakon.rada.gov.ua)',
                  },
                  {
                    href: 'https://moz.gov.ua',
                    label: 'МОЗ України / ДСанПіН 2.2.4-171-10 (moz.gov.ua)',
                  },
                  { href: 'https://www.fsis.usda.gov', label: 'USDA / FDA Food Safety (4 / 24 / 48 год)' },
                ];
        return (
          <section className="surface-card space-y-2.5 p-5" aria-label={dict.officialSourcesTitle}>
            <h2 className="text-base font-bold">{dict.officialSourcesTitle}</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm">
              {waterSources.map((src) => (
                <li key={src.href}>
                  <a href={src.href} target="_blank" rel="noopener noreferrer nofollow">
                    <span>{src.label}</span>
                    <span className="sr-only"> ({newTabLabel})</span>{' '}
                    <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })()}
        </div>
      </div>
    </div>
  );
}
