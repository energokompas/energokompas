import { useEffect, useMemo, useRef, useState } from 'react';
import { calculateAutonomy, evaluatePowerReturnTimer } from '../../core/energy/index.js';
import { calculateWaterReserve, evaluateTapWaterTimer } from '../../core/resources/index.js';
import { evaluateFridgeOutage } from '../../core/v2/index.js';
import { AlertBanner } from './AlertBanner.js';
import { useApp } from './stateContext.js';

interface EmergencyCardDialogProps {
  readonly onClose: () => void;
}

export function EmergencyCardDialog({ onClose }: EmergencyCardDialogProps) {
  const { state, dispatch, dict, flushStorageNow } = useApp();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    closeBtnRef.current?.focus();
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const emergencySummary = useMemo(() => {
    const e = state.energy;
    const r = state.resources;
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
    const water = calculateWaterReserve({
      preset: r.waterPreset,
      viewMode: r.waterViewMode,
      adults: r.adults,
      childrenAndNursing: r.childrenAndNursing,
      petsWeightKg: r.petsWeightKg ?? 0,
      ambientTempC: r.ambientTempC,
      sealedBottledL: r.sealedBottledL,
      tapDrinkingL: r.tapDrinkingL,
      tapWaterAgeHours: r.tapWaterAgeHours,
      technicalWaterL: r.technicalWaterL,
    });
    const fr = evaluateFridgeOutage({
      elapsedHours: state.v2.fridgeElapsedHours,
      fridgeDoorOpened: state.v2.fridgeDoorOpened,
      freezerLoad: state.v2.fridgeFreezerLoad,
      above4CHours: state.v2.fridgeAbove4CHours,
      ambientTempC: r.ambientTempC,
    });
    return { aut, water, fr };
  }, [state.energy, state.resources, state.v2]);

  const powerReturnTimer = evaluatePowerReturnTimer({
    startedAtMs: state.energy.powerReturnStartedAtMs ?? null,
    nowMs,
  });
  const tapWaterTimer = evaluateTapWaterTimer({
    filledAtMs: state.resources.tapWaterFilledAtMs,
    nowMs,
  });

  const formatMmSs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const primaryHours =
    state.energy.acLoadW > 0 && state.energy.xponLoadW > 0
      ? emergencySummary.aut.combined.conservativeHours
      : emergencySummary.aut.ac.conservativeHours;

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
        className="surface-card max-h-[92vh] w-full max-w-3xl space-y-4 overflow-y-auto border-2 border-[var(--accent-primary)] p-4 shadow-xl sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="emergency-dialog-title" className="text-lg font-extrabold sm:text-xl">
            {dict.emergencyCardTitle}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/${dict.locale}/print-pack/`}
              onClick={flushStorageNow}
              className="btn-secondary text-xs sm:text-sm"
            >
              {dict.emergencyPrintPackBtn}
            </a>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="btn-primary text-xs sm:text-sm"
            >
              {dict.emergencyCardCloseBtn}
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="metric-hero">
            <div className="text-xs font-semibold text-muted">
              {state.energy.acLoadW > 0 && state.energy.xponLoadW > 0
                ? dict.combinedRuntimeLabel
                : dict.acRuntimeLabel}
            </div>
            <div className="text-xl font-extrabold tabular-nums sm:text-2xl">
              {primaryHours !== null ? `${primaryHours.toFixed(1)} ${dict.bottleneckUnitHours}` : '-'}
            </div>
          </div>

          <div className="metric-hero-accent">
            <div className="text-xs font-bold text-[var(--accent-primary)]">
              {dict.dcRuntimeLabel}
            </div>
            <div className="text-xl font-extrabold text-[var(--accent-primary)] tabular-nums sm:text-2xl">
              {emergencySummary.aut.dc.realisticHours !== null
                ? `${emergencySummary.aut.dc.realisticHours.toFixed(1)} ${dict.bottleneckUnitHours}`
                : '-'}
            </div>
          </div>

          <div className="metric-hero">
            <div className="text-xs font-semibold text-muted">{dict.emergencyWaterStockLabel}</div>
            <div className="text-xl font-extrabold tabular-nums sm:text-2xl">
              {emergencySummary.water.drinkingDays !== null
                ? `${emergencySummary.water.drinkingDays.toFixed(1)} ${dict.bottleneckUnitDays}`
                : '-'}
            </div>
            <div className="text-[11px] text-muted tabular-nums">
              {emergencySummary.water.safeDrinkingStockL.toFixed(0)} {dict.litersUnit}
            </div>
          </div>

          <div className="metric-hero">
            <div className="text-xs font-semibold text-muted">{dict.fridgeTimerTitle}</div>
            <div className="text-xl font-extrabold tabular-nums sm:text-2xl">
              {emergencySummary.fr.fridgeRemainingHours.toFixed(1)} /{' '}
              {emergencySummary.fr.fridgeLimitHours} {dict.bottleneckUnitHours}
            </div>
          </div>
        </div>

        {/* Built-in 1-tap timers for power-return & 24h poured water */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="surface-elevated space-y-2 p-3.5">
            <div className="text-xs font-bold">{dict.powerReturnTitle}</div>
            {!powerReturnTimer.active ? (
              <button
                type="button"
                onClick={() =>
                  dispatch({
                    type: 'PATCH_ENERGY',
                    patch: { powerReturnStartedAtMs: Date.now() },
                  })
                }
                className="btn-secondary w-full text-xs font-bold"
              >
                {dict.powerReturnTimerBtn}
              </button>
            ) : (
              <div className="space-y-1.5">
                <div
                  role="status"
                  aria-live="polite"
                  className={
                    powerReturnTimer.done
                      ? 'status-pill-ok w-full justify-center text-xs font-bold tabular-nums'
                      : 'status-pill-warn w-full justify-center text-xs font-bold tabular-nums'
                  }
                >
                  {powerReturnTimer.done
                    ? dict.powerReturnTimerDone
                    : dict.powerReturnTimerActive
                        .replace('{mm}', formatMmSs(powerReturnTimer.remainingSec).slice(0, 2))
                        .replace('{ss}', formatMmSs(powerReturnTimer.remainingSec).slice(3))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'PATCH_ENERGY', patch: { powerReturnStartedAtMs: null } })
                  }
                  className="btn-secondary w-full text-xs"
                >
                  {dict.powerReturnTimerReset}
                </button>
              </div>
            )}
          </div>

          <div className="surface-elevated space-y-2 p-3.5">
            <div className="text-xs font-bold">{dict.tapWaterTimerTitle}</div>
            {!tapWaterTimer.active ? (
              <button
                type="button"
                onClick={() =>
                  dispatch({
                    type: 'PATCH_RESOURCES',
                    patch: { tapWaterFilledAtMs: Date.now(), tapWaterAgeHours: 0 },
                  })
                }
                className="btn-secondary w-full text-xs font-bold"
              >
                {dict.tapWaterTimerStartBtn}
              </button>
            ) : (
              <div className="space-y-1.5">
                <div
                  role="status"
                  aria-live="polite"
                  className={
                    tapWaterTimer.status === 'expired_24h'
                      ? 'status-pill-danger w-full justify-center text-xs font-bold tabular-nums'
                      : tapWaterTimer.status === 'warn_20h'
                        ? 'status-pill-warn w-full justify-center text-xs font-bold tabular-nums'
                        : 'status-pill-ok w-full justify-center text-xs font-bold tabular-nums'
                  }
                >
                  {tapWaterTimer.status === 'expired_24h'
                    ? dict.tapWaterTimerExpired.replace(
                        '{elapsed}',
                        tapWaterTimer.elapsedHours.toFixed(1),
                      )
                    : tapWaterTimer.status === 'warn_20h'
                      ? dict.tapWaterTimerWarn
                          .replace('{elapsed}', tapWaterTimer.elapsedHours.toFixed(1))
                          .replace('{h}', tapWaterTimer.remainingHours.toFixed(1))
                      : dict.tapWaterTimerFresh.replace(
                          '{h}',
                          tapWaterTimer.remainingHours.toFixed(1),
                        )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'PATCH_RESOURCES',
                      patch: { tapWaterFilledAtMs: null, tapWaterAgeHours: 0 },
                    })
                  }
                  className="btn-secondary w-full text-xs"
                >
                  {dict.tapWaterTimerResetBtn}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="surface-elevated space-y-1.5 p-3.5">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">
            {dict.emergencyChecklistTitle}
          </div>
          <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed sm:text-sm">
            {dict.emergencyChecklistItems.split('\n').map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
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
