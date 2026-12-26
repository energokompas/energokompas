import {
  CHEMISTRY_DEFAULTS,
  calculateErb,
  calculatePowerbankWh,
  checkCableCompatibility,
  checkInverterLoad,
} from '../../core/energy/index.js';
import {
  calculateColdVocV,
  estimatePortableSolarWh,
  type SolarCloudCover,
  type SolarSeason,
} from '../../core/v2/index.js';
import { EnergyCableBoilerSection } from './EnergyCableBoilerSection.js';
import { EnergyV2Accordions } from './EnergyV2Accordions.js';
import { formatHumanHours } from './formatHours.js';
import { FormulaDetails } from './FormulaDetails.js';
import { NumericInput } from './NumericInput.js';
import { SmartAccordion } from './SmartAccordion.js';
import { useApp } from './stateContext.js';

interface EnergyEngineerSectionsProps {
  readonly usableWh: number;
  readonly openInvSeq: number;
  readonly openCableSeq: number;
}

export function EnergyEngineerSections({
  usableWh,
  openInvSeq,
  openCableSeq,
}: EnergyEngineerSectionsProps) {
  const { state, dispatch, dict } = useApp();
  const e = state.energy;
  const spec = CHEMISTRY_DEFAULTS[e.chemistry];
  const whUnit = dict.whUnit;

  const coldVoc = calculateColdVocV({
    vocStcV: state.v2.solarVocStcV,
    tempC: state.v2.solarColdTempC,
    mpptMaxV: state.v2.solarMpptMaxV,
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
    usableWh,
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
  const inverterAllOk = inv.continuousOk && inv.surgeOk;

  const loadLabel = (key: string): string => {
    if (key === 'loadBoiler') return dict.loadBoiler;
    if (key === 'loadPump') return dict.loadPump;
    if (key === 'loadFridge') return dict.loadFridge;
    if (key === 'boreholePresetBtn') return dict.boreholePresetBtn.replace(/^\+\s*/, '');
    return dict.loadCustom;
  };

  return (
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
              {pb.conservativeWh.toFixed(1)} - {pb.realisticWh.toFixed(1)} {whUnit}
            </span>
          </div>
          <span
            className="accordion-chevron col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1"
            aria-hidden="true"
          >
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
                {pb.conservativeWh.toFixed(2)} - {pb.realisticWh.toFixed(2)} {whUnit}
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
                inverterAllOk ? 'status-pill-ok tabular-nums' : 'status-pill-danger tabular-nums'
              }
            >
              {inv.continuousW}/{e.inverterContinuousW} {dict.wattsUnit} · {inv.worstCaseSurgeW}/
              {e.inverterSurgeW} {dict.wattsUnit}
            </span>
          </div>
          <span
            className="accordion-chevron col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1"
            aria-hidden="true"
          >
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
                        ariaLabel={`${name} (${dict.wattsUnit})`}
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
                        ariaLabel={`${name} (${dict.surgeMultShort})`}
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
          <span
            className="accordion-chevron col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1"
            aria-hidden="true"
          >
            ▾
          </span>
        </summary>

        <div className="accordion-body space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
            <button
              type="button"
              onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 4, onHours: 2 } })}
              className={
                e.offHours === 4 && e.onHours === 2
                  ? 'btn-chip btn-chip-active text-xs sm:text-sm'
                  : 'btn-chip text-xs sm:text-sm'
              }
            >
              {dict.presetCycle42}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 4, onHours: 4 } })}
              className={
                e.offHours === 4 && e.onHours === 4
                  ? 'btn-chip btn-chip-active text-xs sm:text-sm'
                  : 'btn-chip text-xs sm:text-sm'
              }
            >
              {dict.presetCycle44}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 6, onHours: 2 } })}
              className={
                e.offHours === 6 && e.onHours === 2
                  ? 'btn-chip btn-chip-active text-xs sm:text-sm'
                  : 'btn-chip text-xs sm:text-sm'
              }
            >
              {dict.presetCycle62}
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 7, onHours: 3.5 } })
              }
              className={
                e.offHours === 7 && e.onHours === 3.5
                  ? 'btn-chip btn-chip-active text-xs sm:text-sm'
                  : 'btn-chip text-xs sm:text-sm'
              }
            >
              7 / 3.5 {dict.bottleneckUnitHours}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'PATCH_ENERGY', patch: { offHours: 12, onHours: 4 } })}
              className={
                e.offHours === 12 && e.onHours === 4
                  ? 'btn-chip btn-chip-active text-xs sm:text-sm'
                  : 'btn-chip text-xs sm:text-sm'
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
                  <label htmlFor="erb-acchg" className="mb-1 block text-xs font-semibold text-muted">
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
                  onChange={(dcChargeW) => dispatch({ type: 'PATCH_ENERGY', patch: { dcChargeW } })}
                />
              </div>
            )}
          </div>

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
                  <label
                    htmlFor="solar-watts"
                    className="mb-1 block text-xs font-semibold text-muted"
                  >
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
                  <label
                    htmlFor="solar-season"
                    className="mb-1 block text-xs font-semibold text-muted"
                  >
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
                  <label
                    htmlFor="solar-cloud"
                    className="mb-1 block text-xs font-semibold text-muted"
                  >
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
                    {solarEstimate.conservativeWh.toFixed(0)}-{solarEstimate.realisticWh.toFixed(0)}{' '}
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
                    {coldVoc.vocColdV.toFixed(1)} V:{' '}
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
                {erb.recoveryRatio !== null ? erb.recoveryRatio.toFixed(3) : '-'}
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

      <EnergyV2Accordions usableWh={usableWh} effectiveChargeW={erb.effectiveChargeW} />
    </div>
  );
}
