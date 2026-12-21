import { useMemo, type ReactNode } from 'react';
import { calculateAutonomy } from '../../core/energy/index.js';
import { calculateBottleneck, calculateWaterReserve } from '../../core/resources/index.js';
import type { ActiveTab } from '../../core/state/index.js';
import { useApp } from './stateContext.js';

interface BottleneckStripProps {
  readonly rightControls?: ReactNode;
}

export function BottleneckStrip({ rightControls }: BottleneckStripProps) {
  const { state, dispatch, dict } = useApp();
  const { energy, resources } = state;

  const { electricityHours, connectivityHours, waterDrinkingDays, bottleneck } = useMemo(() => {
    const autonomy = calculateAutonomy({
      capacityWh: energy.capacityWh,
      chemistry: energy.chemistry,
      dod: energy.dod,
      soh: energy.soh,
      tempC: energy.tempC,
      acEff: energy.acEff,
      dcEff: energy.dcEff,
      idleW: energy.idleW,
      dcIdleW: energy.dcIdleW,
      peukertExponent: energy.peukertExponent,
      acLoadW: energy.acLoadW,
      dcLoadW: energy.xponLoadW,
      mode: energy.coeffMode,
    });

    const water = calculateWaterReserve({
      preset: resources.waterPreset,
      viewMode: resources.waterViewMode,
      adults: resources.adults,
      childrenAndNursing: resources.childrenAndNursing,
      petsWeightKg: resources.petsWeightKg ?? 0,
      ambientTempC: resources.ambientTempC,
      sealedBottledL: resources.sealedBottledL,
      tapDrinkingL: resources.tapDrinkingL,
      tapWaterAgeHours: resources.tapWaterAgeHours,
      technicalWaterL: resources.technicalWaterL,
    });

    const elecH = autonomy.ac.conservativeHours;
    const connH = autonomy.dc.realisticHours;
    const waterD = water.drinkingDays;

    const bn = calculateBottleneck({
      electricityHours: elecH,
      connectivityHours: connH,
      waterDrinkingDays: waterD,
    });

    return {
      electricityHours: elecH,
      connectivityHours: connH,
      waterDrinkingDays: waterD,
      bottleneck: bn.bottleneck,
    };
  }, [energy, resources]);

  const jumpToContour = (tab: ActiveTab, headingId: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    dispatch({ type: 'SET_TAB', tab });
    if (tab === 'resources' && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ek:resources-subtab', { detail: 'water' }));
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.getElementById(headingId)?.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    });
  };

  const items = [
    {
      id: 'electricity' as const,
      icon: '#ic-bolt',
      label: dict.bottleneckElectricity,
      value:
        electricityHours !== null
          ? `${electricityHours.toFixed(1)} ${dict.bottleneckUnitHours}`
          : '—',
      targetTab: 'energy' as ActiveTab,
      targetHeadingId: 'station-heading',
    },
    {
      id: 'connectivity' as const,
      icon: '#ic-wifi',
      label: dict.bottleneckConnectivity,
      value:
        connectivityHours !== null
          ? `${connectivityHours.toFixed(1)} ${dict.bottleneckUnitHours}`
          : '—',
      targetTab: 'energy' as ActiveTab,
      targetHeadingId: 'acdc-heading',
    },
    {
      id: 'water' as const,
      icon: '#ic-water',
      label: dict.bottleneckWater,
      value:
        waterDrinkingDays !== null
          ? `${waterDrinkingDays.toFixed(1)} ${dict.bottleneckUnitDays}`
          : '—',
      targetTab: 'resources' as ActiveTab,
      targetHeadingId: 'water-heading',
    },
  ];

  return (
    <section aria-label={dict.bottleneckTitle} className="chrome-bar px-3 py-0.5 sm:px-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="hidden shrink-0 font-bold text-muted sm:inline">
          {dict.bottleneckTitle}:
        </span>

        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
          <div className="grid flex-1 grid-cols-3 gap-1.5 sm:flex sm:flex-none sm:items-center sm:justify-end sm:gap-2">
          {items.map((item) => {
            const isLimiting = bottleneck === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToContour(item.targetTab, item.targetHeadingId)}
                title={isLimiting ? dict.bottleneckLimiting : `${dict.bottleneckTitle}: ${item.label}`}
                className="bottleneck-btn"
              >
                <span
                  className={
                    isLimiting
                      ? 'bottleneck-pill bottleneck-pill-limiting tabular-nums'
                      : 'bottleneck-pill tabular-nums'
                  }
                >
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-90 sm:text-xs">
                    <svg className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true">
                      <use href={item.icon} />
                    </svg>
                    <span>
                      {item.label}
                      <span className="hidden sm:inline">:</span>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold sm:text-sm">
                    {isLimiting && <span className="status-dot-warn" aria-hidden="true" />}
                    <span>{item.value}</span>
                  </span>
                </span>
                {isLimiting && <span className="sr-only"> — {dict.bottleneckLimiting}</span>}
              </button>
            );
          })}
          </div>
          {rightControls && <div className="hidden items-center gap-1.5 sm:flex">{rightControls}</div>}
        </div>
      </div>
    </section>
  );
}
