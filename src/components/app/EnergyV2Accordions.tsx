import { calculate24hAbstractPlan } from '../../core/v2/index.js';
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

  return (
    <>
      {/* Accordion 7 (v2.0): Abstract 24-Hour Outage Energy Planner */}
      <SmartAccordion>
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
        </div>
      </SmartAccordion>
    </>
  );
}
