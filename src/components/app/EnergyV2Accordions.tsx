import { useState } from 'react';
import type { EngineerDict } from '../../core/i18n/engineer/types.js';
import { calculate24hAbstractPlan, evaluateLightWindowSchedule } from '../../core/v2/index.js';
import { NumericInput } from './NumericInput.js';
import { SmartAccordion } from './SmartAccordion.js';
import { useApp } from './stateContext.js';

export function EnergyV2Accordions({
  usableWh,
  effectiveChargeW,
  eDict,
}: {
  readonly usableWh: number;
  readonly effectiveChargeW: number;
  readonly eDict: EngineerDict | null;
}) {
  const { state, dispatch, dict, lastPresetId } = useApp();
  const [lwOnH, setLwOnH] = useState(state.energy.onHours);
  const [lwLineKw, setLwLineKw] = useState(5.0);
  const [lwWasherH, setLwWasherH] = useState(1.5);
  const [lwWasherKw, setLwWasherKw] = useState(2.0);
  const [lwBoilerL, setLwBoilerL] = useState(50);
  const [lwBoilerKw, setLwBoilerKw] = useState(2.0);
  const [lwDeltaT, setLwDeltaT] = useState(45);
  const [lwStationH, setLwStationH] = useState(1.0);
  const [lwStationKw, setLwStationKw] = useState(0.6);

  const plan24 = calculate24hAbstractPlan({
    offSlots: state.v2.abstractOffSlots,
    usableWh,
    offLoadDrawW: state.energy.erbDrawW,
    chargePerHourWh: effectiveChargeW,
    startSocPct: 100,
  });

  const lightWindow = evaluateLightWindowSchedule({
    onHours: lwOnH,
    lineLimitKw: lwLineKw,
    washerHours: lwWasherH,
    washerKw: lwWasherKw,
    boilerLiters: lwBoilerL,
    boilerKw: lwBoilerKw,
    boilerDeltaTempC: lwDeltaT,
    stationChargeHours: lwStationH,
    stationChargeKw: lwStationKw,
  });

  return (
    <>
      {/* Accordion 7 (v2.0 + v5.5): Abstract 24-Hour & Light-Window Planner */}
      <SmartAccordion id="acc-light-window" autoOpen={lastPresetId === 'window-schedule'}>
        <summary className="accordion-summary accordion-summary-pill">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <span className="step-badge" aria-hidden="true">
              7
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="font-bold leading-snug">{dict.plan24Title}</div>
              <div className="text-xs leading-relaxed text-muted">{dict.plan24Subtitle}</div>
            </div>
          </div>
          <div className="col-start-1 pl-11 sm:col-auto sm:pl-0">
            <span
              className={
                plan24.deficitSlotsCount > 0
                  ? 'status-pill-danger tabular-nums'
                  : 'status-pill-ok tabular-nums'
              }
            >
              {plan24.deficitSlotsCount > 0
                ? `${plan24.minSocPct.toFixed(0)}% min`
                : `${dict.plan24OkLabel} (${plan24.minSocPct.toFixed(0)}%)`}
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
          <p className="text-xs text-muted">{dict.plan24Hint}</p>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            {state.v2.abstractOffSlots.map((isOff, hourIdx) => (
              <button
                key={hourIdx}
                type="button"
                aria-pressed={isOff}
                onClick={() => {
                  const next = [...state.v2.abstractOffSlots];
                  next[hourIdx] = !isOff;
                  dispatch({ type: 'PATCH_V2', patch: { abstractOffSlots: next } });
                }}
                className={
                  isOff
                    ? 'tap-target rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-1 py-1.5 text-xs font-bold text-[var(--danger-text)] tabular-nums'
                    : 'tap-target rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1 py-1.5 text-xs font-semibold text-[var(--text-primary)] tabular-nums'
                }
              >
                {String(hourIdx).padStart(2, '0')}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="metric-hero">
              <div className="text-xs text-muted">{dict.plan24OffHoursLabel}</div>
              <div className="text-xl font-extrabold tabular-nums">
                {plan24.totalOffHours} {dict.bottleneckUnitHours}
              </div>
            </div>
            <div className="metric-hero">
              <div className="text-xs text-muted">{dict.plan24MinSocLabel}</div>
              <div className="text-xl font-extrabold tabular-nums">
                {plan24.minSocPct.toFixed(0)}%
              </div>
            </div>
          </div>
          {plan24.deficitSlotsCount > 0 && (
            <div className="alert-danger text-sm font-semibold" role="alert">
              {dict.plan24DeficitAlert}
            </div>
          )}

          {eDict && (
            <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold">{eDict.lightWindowTitle}</h3>
                <p className="text-xs text-muted">{eDict.lightWindowSubtitle}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="lw-onh" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowOnHLabel}
                  </label>
                  <NumericInput
                    id="lw-onh"
                    min={0.5}
                    max={24}
                    step={0.5}
                    value={lwOnH}
                    onChange={setLwOnH}
                  />
                </div>
                <div>
                  <label htmlFor="lw-limit" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowLineLimitLabel}
                  </label>
                  <NumericInput
                    id="lw-limit"
                    min={1}
                    max={15}
                    step={0.5}
                    value={lwLineKw}
                    onChange={setLwLineKw}
                  />
                </div>
                <div>
                  <label htmlFor="lw-boilerl" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowBoilerLLabel}
                  </label>
                  <select
                    id="lw-boilerl"
                    value={lwBoilerL}
                    onChange={(ev) => setLwBoilerL(Number(ev.target.value))}
                    className="field-input h-12 py-0"
                  >
                    <option value={0}>0</option>
                    <option value={30}>30</option>
                    <option value={50}>50</option>
                    <option value={80}>80</option>
                    <option value={100}>100</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lw-washh" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowWasherHLabel}
                  </label>
                  <NumericInput
                    id="lw-washh"
                    min={0}
                    max={4}
                    step={0.5}
                    value={lwWasherH}
                    onChange={setLwWasherH}
                  />
                </div>
                <div>
                  <label htmlFor="lw-washkw" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowWasherKwLabel}
                  </label>
                  <NumericInput
                    id="lw-washkw"
                    min={0.2}
                    max={4}
                    step={0.1}
                    value={lwWasherKw}
                    onChange={setLwWasherKw}
                  />
                </div>
                <div>
                  <label htmlFor="lw-boilkw" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowBoilerKwLabel}
                  </label>
                  <NumericInput
                    id="lw-boilkw"
                    min={0.5}
                    max={4}
                    step={0.1}
                    value={lwBoilerKw}
                    onChange={setLwBoilerKw}
                  />
                </div>
                <div>
                  <label htmlFor="lw-dt" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowDeltaTLabel}
                  </label>
                  <NumericInput
                    id="lw-dt"
                    min={10}
                    max={70}
                    step={5}
                    value={lwDeltaT}
                    onChange={setLwDeltaT}
                  />
                </div>
                <div>
                  <label htmlFor="lw-sth" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowStationHLabel}
                  </label>
                  <NumericInput
                    id="lw-sth"
                    min={0}
                    max={12}
                    step={0.5}
                    value={lwStationH}
                    onChange={setLwStationH}
                  />
                </div>
                <div>
                  <label htmlFor="lw-stkw" className="mb-1 block text-xs text-muted">
                    {eDict.lightWindowStationKwLabel}
                  </label>
                  <NumericInput
                    id="lw-stkw"
                    min={0.1}
                    max={5}
                    step={0.1}
                    value={lwStationKw}
                    onChange={setLwStationKw}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="metric-hero p-3">
                  <div className="text-xs text-muted">{eDict.lightWindowBoilerTimeLabel}</div>
                  <div className="text-lg font-extrabold tabular-nums">
                    {lightWindow.boilerHeatHours.toFixed(2)} {dict.bottleneckUnitHours}
                  </div>
                </div>
                <div
                  className={
                    lightWindow.fitsSequentialInWindow ? 'alert-ok p-3' : 'alert-warn p-3'
                  }
                >
                  <div className="text-xs font-semibold">{eDict.lightWindowSeqTotalLabel}</div>
                  <div className="text-lg font-extrabold tabular-nums">
                    {lightWindow.totalSequentialHours.toFixed(2)} / {lwOnH.toFixed(1)}{' '}
                    {dict.bottleneckUnitHours}
                  </div>
                </div>
                <div className={lightWindow.exceedsLineLimit ? 'alert-danger p-3' : 'alert-ok p-3'}>
                  <div className="text-xs font-semibold">{eDict.lightWindowPeakKwLabel}</div>
                  <div className="text-lg font-extrabold tabular-nums">
                    {lightWindow.concurrentPeakKw.toFixed(2)} / {lwLineKw.toFixed(1)}{' '}
                    {dict.locale === 'en' ? 'kW' : 'кВт'}
                  </div>
                </div>
              </div>

              <div className="space-y-1 text-xs font-medium">
                <p
                  className={
                    lightWindow.fitsSequentialInWindow
                      ? 'text-[var(--ok-text)]'
                      : 'text-[var(--warn-title)]'
                  }
                >
                  {lightWindow.fitsSequentialInWindow ? eDict.lightWindowFitsOk : eDict.lightWindowFitsNo}
                </p>
                <p
                  className={
                    lightWindow.exceedsLineLimit ? 'text-[var(--danger-text)]' : 'text-muted'
                  }
                >
                  {lightWindow.exceedsLineLimit ? eDict.lightWindowLineOver : eDict.lightWindowLineOk}
                </p>
              </div>
              <p className="text-[11px] text-muted">{eDict.lightWindowNoPanelNote}</p>
            </div>
          )}
        </div>
      </SmartAccordion>
    </>
  );
}
