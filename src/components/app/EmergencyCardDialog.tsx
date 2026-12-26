import { useEffect, useMemo, useRef } from 'react';
import { calculateAutonomy } from '../../core/energy/index.js';
import { evaluateFridgeOutage } from '../../core/v2/index.js';
import { AlertBanner } from './AlertBanner.js';
import { useApp } from './stateContext.js';

interface EmergencyCardDialogProps {
  readonly onClose: () => void;
}

export function EmergencyCardDialog({ onClose }: EmergencyCardDialogProps) {
  const { state, dict } = useApp();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const emergencySummary = useMemo(() => {
    const e = state.energy;
    const aut = calculateAutonomy({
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
    const fr = evaluateFridgeOutage({
      elapsedHours: state.v2.fridgeElapsedHours,
      fridgeDoorOpened: state.v2.fridgeDoorOpened,
      freezerLoad: state.v2.fridgeFreezerLoad,
      above4CHours: state.v2.fridgeAbove4CHours,
      ambientTempC: state.resources.ambientTempC,
    });
    return { aut, fr };
  }, [state.energy, state.v2, state.resources.ambientTempC]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
      role="presentation"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="emergency-dialog-title"
        className="surface-card max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto border-2 border-[var(--accent-primary)] p-5 shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="emergency-dialog-title" className="text-lg font-extrabold sm:text-xl">
            {dict.emergencyCardTitle}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="btn-primary text-xs sm:text-sm"
          >
            {dict.emergencyCardCloseBtn}
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="metric-hero">
            <div className="text-xs font-semibold text-muted">{dict.acRuntimeLabel}</div>
            <div className="text-2xl font-extrabold tabular-nums">
              {emergencySummary.aut.ac.conservativeHours !== null
                ? `${emergencySummary.aut.ac.conservativeHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                : '-'}
            </div>
          </div>
          <div className="metric-hero-accent">
            <div className="text-xs font-bold text-[var(--accent-primary)]">
              {dict.dcRuntimeLabel}
            </div>
            <div className="text-2xl font-extrabold text-[var(--accent-primary)] tabular-nums">
              {emergencySummary.aut.dc.realisticHours !== null
                ? `${emergencySummary.aut.dc.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                : '-'}
            </div>
          </div>
          <div className="metric-hero">
            <div className="text-xs font-semibold text-muted">{dict.fridgeTimerTitle}</div>
            <div className="text-2xl font-extrabold tabular-nums">
              {emergencySummary.fr.fridgeRemainingHours.toFixed(1)} /{' '}
              {emergencySummary.fr.fridgeLimitHours} {dict.bottleneckUnitHours}
            </div>
          </div>
        </div>
        <div className="alert-danger space-y-1">
          <div className="text-xl font-extrabold tracking-wide tabular-nums sm:text-2xl">
            101 · 102 · 103 · 104 · 112
          </div>
          <div className="text-xs font-semibold">
            {dict.locale === 'en' ? '1549 "STRUM"' : '1549 «СТРУМ»'} · {dict.powerReturnTitle}
          </div>
        </div>
        {state.v2.electricStoveOnly && (
          <AlertBanner tier="warn" badge={dict.alertBadgeWarn} title={dict.electricStoveTitle}>
            <p className="text-xs leading-relaxed">{dict.electricStoveBody}</p>
          </AlertBanner>
        )}
      </section>
    </div>
  );
}
