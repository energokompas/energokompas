import { evaluatePowerbankPdCompatibility } from '../../core/energy/index.js';
import { calculate24hAbstractPlan } from '../../core/v2/index.js';
import { NumericInput } from './NumericInput.js';
import { SmartAccordion } from './SmartAccordion.js';
import { useApp } from './stateContext.js';

export function EnergyV2Accordions({
  usableWh,
  effectiveChargeW,
}: {
  readonly usableWh: number;
  readonly effectiveChargeW: number;
}) {
  const { state, dispatch, dict } = useApp();

  const plan24 = calculate24hAbstractPlan({
    offSlots: state.v2.abstractOffSlots,
    usableWh,
    offLoadDrawW: state.energy.erbDrawW,
    chargePerHourWh: effectiveChargeW,
    startSocPct: 100,
  });

  const pdCheck = evaluatePowerbankPdCompatibility({
    powerbankMah: state.v2.pdMah,
    maxPortW: state.v2.pdMaxW,
    supports20vPd: state.v2.pd20v,
    supports12vPdo: state.v2.pd12v,
    targetLaptopW: state.v2.pdLaptopW,
    targetRouterW: state.v2.pdRouterW,
  });

  return (
    <>
      {/* Accordion 8 (v2.0): Abstract 24-Hour Outage Energy Planner */}
      <SmartAccordion>
        <summary className="accordion-summary accordion-summary-pill">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <span className="step-badge" aria-hidden="true">
              8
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
        </div>
      </SmartAccordion>

      {/* Accordion 9 (v2.4): USB-C PD / QC Powerbank Compatibility */}
      <SmartAccordion>
        <summary className="accordion-summary">
          <div className="flex min-w-0 items-center gap-3">
            <span className="step-badge" aria-hidden="true">
              9
            </span>
            <div className="min-w-0 flex-1 font-bold leading-snug">{dict.pdCalcTitle}</div>
          </div>
          <span className="accordion-chevron" aria-hidden="true">
            ▾
          </span>
        </summary>
        <div className="accordion-body space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="pd-mah" className="mb-1 block text-xs font-semibold text-muted">
                {dict.pdMahLabel}
              </label>
              <NumericInput
                id="pd-mah"
                min={2000}
                max={100000}
                step={1000}
                value={state.v2.pdMah}
                onChange={(pdMah) => dispatch({ type: 'PATCH_V2', patch: { pdMah } })}
              />
            </div>
            <div>
              <label htmlFor="pd-maxw" className="mb-1 block text-xs font-semibold text-muted">
                {dict.pdMaxWLabel}
              </label>
              <NumericInput
                id="pd-maxw"
                min={5}
                max={240}
                step={5}
                value={state.v2.pdMaxW}
                onChange={(pdMaxW) => dispatch({ type: 'PATCH_V2', patch: { pdMaxW } })}
              />
            </div>
            <div>
              <label htmlFor="pd-lapw" className="mb-1 block text-xs font-semibold text-muted">
                {dict.pdLaptopWLabel}
              </label>
              <NumericInput
                id="pd-lapw"
                min={10}
                max={140}
                step={5}
                value={state.v2.pdLaptopW}
                onChange={(pdLaptopW) => dispatch({ type: 'PATCH_V2', patch: { pdLaptopW } })}
              />
            </div>
            <div>
              <label htmlFor="pd-rtw" className="mb-1 block text-xs font-semibold text-muted">
                {dict.pdRouterWLabel}
              </label>
              <NumericInput
                id="pd-rtw"
                min={3}
                max={36}
                step={1}
                value={state.v2.pdRouterW}
                onChange={(pdRouterW) => dispatch({ type: 'PATCH_V2', patch: { pdRouterW } })}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={state.v2.pd20v}
                onChange={(ev) => dispatch({ type: 'PATCH_V2', patch: { pd20v: ev.target.checked } })}
                className="h-5 w-5"
              />
              <span>{dict.pd20vLabel}</span>
            </label>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={state.v2.pd12v}
                onChange={(ev) => dispatch({ type: 'PATCH_V2', patch: { pd12v: ev.target.checked } })}
                className="h-5 w-5"
              />
              <span>{dict.pd12vLabel}</span>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={pdCheck.laptopCompatible ? 'alert-ok text-xs' : 'alert-warn text-xs'}>
              <strong>{dict.pdLaptopWLabel}:</strong>{' '}
              {pdCheck.laptopCompatible ? dict.pdOkLabel : dict.pdNoLabel}
              {pdCheck.laptopRuntimeHours !== null
                ? ` (~${pdCheck.laptopRuntimeHours.toFixed(1)} ${dict.bottleneckUnitHours})`
                : ''}
            </div>
            <div className={pdCheck.routerCompatible ? 'alert-ok text-xs' : 'alert-warn text-xs'}>
              <strong>{dict.pdRouterWLabel}:</strong>{' '}
              {pdCheck.routerCompatible ? dict.pdOkLabel : dict.pdNoLabel}
              {pdCheck.routerRuntimeHours !== null
                ? ` (~${pdCheck.routerRuntimeHours.toFixed(1)} ${dict.bottleneckUnitHours})`
                : ''}
            </div>
          </div>
        </div>
      </SmartAccordion>
    </>
  );
}
