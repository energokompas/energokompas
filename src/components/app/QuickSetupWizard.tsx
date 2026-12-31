import { useState } from 'react';
import { useApp } from './stateContext.js';

type HomeKind = 'apt_gas' | 'apt_electric' | 'house' | 'osbb';
type GearKind = 'powerbank' | 's500' | 's1000' | 's2000' | 'inv5000' | 'planning';

export function QuickSetupWizard({
  onSelectScenario,
}: {
  readonly onSelectScenario: (scenario: 'apt' | 'house' | 'parents' | 'osbb') => void;
}) {
  const { state, dispatch, dict, dismissQuickWizard, requestOpenOsbb } = useApp();
  const [home, setHome] = useState<HomeKind>('apt_gas');
  const [internet, setInternet] = useState(true);
  const [boiler, setBoiler] = useState(false);
  const [fridge, setFridge] = useState(false);
  const [pump, setPump] = useState(false);
  const [care60, setCare60] = useState(false);
  const [gear, setGear] = useState<GearKind>('s1000');

  const handleApply = () => {
    if (home === 'osbb') {
      dismissQuickWizard();
      onSelectScenario('osbb');
      requestOpenOsbb();
      return;
    }

    const gearMap: Record<
      GearKind,
      { cap: number; chem: 'LiFePO4' | 'NMC'; dcIdle: number; idleW: number; acEff: number }
    > = {
      powerbank: { cap: 75, chem: 'NMC', dcIdle: 0, idleW: 0, acEff: 0.85 },
      s500: { cap: 512, chem: 'LiFePO4', dcIdle: 4, idleW: 15, acEff: 0.85 },
      s1000: { cap: 1024, chem: 'LiFePO4', dcIdle: 4, idleW: 18, acEff: 0.86 },
      s2000: { cap: 2048, chem: 'LiFePO4', dcIdle: 4, idleW: 18, acEff: 0.86 },
      inv5000: { cap: 5120, chem: 'LiFePO4', dcIdle: 0, idleW: 40, acEff: 0.88 },
      planning: { cap: 1024, chem: 'LiFePO4', dcIdle: 4, idleW: 18, acEff: 0.86 },
    };
    const chosen = gearMap[gear];
    const acW = (boiler ? 120 : 0) + (fridge ? 90 : 0) + (pump ? 150 : 0) + (care60 ? 20 : 15);
    const dcW = internet ? 12 : 0;

    dispatch({ type: 'SET_CHEMISTRY', chemistry: chosen.chem });
    dispatch({
      type: 'PATCH_ENERGY',
      patch: {
        capacityWh: chosen.cap,
        dcIdleW: chosen.dcIdle,
        idleW: chosen.idleW,
        acEff: chosen.acEff,
        acLoadW: gear === 'powerbank' ? 0 : acW,
        xponLoadW: dcW,
        erbDrawW: Math.max(10, (gear === 'powerbank' ? 0 : acW) + dcW),
      },
    });
    dispatch({
      type: 'PATCH_V2',
      patch: {
        electricStoveOnly: home === 'apt_electric',
      },
    });
    if (care60) {
      dispatch({ type: 'SET_FONT_SCALE', fontScale: 'lg' });
      dispatch({ type: 'SET_UI_MODE', uiMode: 'simple' });
      onSelectScenario('parents');
    } else if (home === 'house') {
      dispatch({ type: 'SET_UI_MODE', uiMode: 'simple' });
      onSelectScenario('house');
    } else {
      dispatch({ type: 'SET_UI_MODE', uiMode: 'simple' });
      onSelectScenario('apt');
    }
    if (state.activeTab !== 'energy') {
      dispatch({ type: 'SET_TAB', tab: 'energy' });
    }
    dismissQuickWizard();
  };

  return (
    <section
      aria-label={dict.wizardTitle}
      className="surface-card space-y-3 border border-[var(--accent-primary)]/40 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-sm font-extrabold sm:text-base">{dict.wizardTitle}</p>
          <p className="text-xs text-muted">{dict.wizardSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={dismissQuickWizard}
          className="btn-secondary shrink-0 px-3 text-xs"
        >
          {dict.wizardSkipBtn}
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-muted">{dict.wizardStep1Label}</div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['apt_gas', dict.wizardOptAptGas],
                ['apt_electric', dict.wizardOptAptNoGas],
                ['house', dict.wizardOptHouse],
                ['osbb', dict.wizardOptOsbb],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={home === id}
                onClick={() => setHome(id)}
                className={
                  home === id ? 'btn-chip btn-chip-active px-2.5 text-xs' : 'btn-chip px-2.5 text-xs'
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-muted">{dict.wizardStep2Label}</div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                [internet, setInternet, dict.wizardLoadInternet],
                [boiler, setBoiler, dict.wizardLoadBoiler],
                [fridge, setFridge, dict.wizardLoadFridge],
                [pump, setPump, dict.wizardLoadPump],
                [care60, setCare60, dict.wizardLoadCare60],
              ] as const
            ).map(([checked, setter, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={checked}
                onClick={() => setter(!checked)}
                className={
                  checked ? 'btn-chip btn-chip-active px-2.5 text-xs' : 'btn-chip px-2.5 text-xs'
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-muted">{dict.wizardStep3Label}</div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['powerbank', dict.wizardGearPowerbank],
                ['s500', dict.wizardGearStation500],
                ['s1000', dict.wizardGearStation1000],
                ['s2000', dict.wizardGearStation2000],
                ['inv5000', dict.wizardGearInverter5000],
                ['planning', dict.wizardGearPlanning],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={gear === id}
                onClick={() => setGear(id)}
                className={
                  gear === id ? 'btn-chip btn-chip-active px-2.5 text-xs' : 'btn-chip px-2.5 text-xs'
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={handleApply} className="btn-primary px-4 text-xs sm:text-sm">
          {dict.wizardApplyBtn}
        </button>
      </div>
    </section>
  );
}
