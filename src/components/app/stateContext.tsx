import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import { STORAGE_KEY } from '../../core/config/site.js';
import { CHEMISTRY_DEFAULTS } from '../../core/energy/index.js';
import type { BatteryChemistry, EnergyCoeffMode } from '../../core/energy/types.js';
import type { AppDict } from '../../core/i18n/types.js';
import {
  applyPresetToState,
  createDefaultAppState,
  decodeSnapshotHash,
  importAppStateJson,
  parseHashPreset,
  type ActiveTab,
  type AppStateV1,
  type FontScale,
  type PresetId,
  type ThemeMode,
  type UiMode,
} from '../../core/state/index.js';
import { TARIFF_PRESETS } from '../../core/tariffs/index.js';
import type { TariffRateSet } from '../../core/tariffs/types.js';
import { detectInAppWebView } from './inAppWebView.js';

export interface GuideCardMeta {
  readonly slugKey: string;
  readonly href: string;
  readonly title: string;
  readonly description: string;
  readonly diagramSvg?: string;
}

export type AppAction =
  | { readonly type: 'REPLACE_STATE'; readonly state: AppStateV1 }
  | { readonly type: 'SET_THEME'; readonly theme: ThemeMode }
  | { readonly type: 'SET_TAB'; readonly tab: ActiveTab }
  | { readonly type: 'SET_UI_MODE'; readonly uiMode: UiMode }
  | { readonly type: 'SET_FONT_SCALE'; readonly fontScale: FontScale }
  | { readonly type: 'PATCH_ENERGY'; readonly patch: Partial<AppStateV1['energy']> }
  | { readonly type: 'SET_CHEMISTRY'; readonly chemistry: BatteryChemistry }
  | { readonly type: 'SET_ENERGY_COEFF_MODE'; readonly mode: EnergyCoeffMode }
  | { readonly type: 'RESET_ENERGY_COEFFS' }
  | { readonly type: 'PATCH_CABLE'; readonly patch: Partial<AppStateV1['energy']['cable']> }
  | {
      readonly type: 'UPDATE_INVERTER_LOAD';
      readonly id: string;
      readonly patch: Partial<{ watts: number; surgeMultiplier: number; enabled: boolean }>;
    }
  | { readonly type: 'PATCH_TARIFFS'; readonly patch: Partial<AppStateV1['tariffs']> }
  | { readonly type: 'PATCH_CUSTOM_RATES'; readonly patch: Partial<TariffRateSet> }
  | { readonly type: 'RESET_TARIFF_RATES' }
  | { readonly type: 'PATCH_SYNERGY'; readonly patch: Partial<AppStateV1['tariffs']['synergy']> }
  | { readonly type: 'PATCH_RESOURCES'; readonly patch: Partial<AppStateV1['resources']> }
  | { readonly type: 'PATCH_V2'; readonly patch: Partial<AppStateV1['v2']> }
  | { readonly type: 'APPLY_PRESET'; readonly presetId: PresetId }
  | { readonly type: 'APPLY_SNAPSHOT_HASH'; readonly hash: string }
  | { readonly type: 'DISMISS_ONBOARDING' }
  | { readonly type: 'RESET_ALL'; readonly todayIso: string };

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUtcDtstamp(): string {
  const now = new Date();
  const y = String(now.getUTCFullYear()).padStart(4, '0');
  const mo = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const h = String(now.getUTCHours()).padStart(2, '0');
  const mi = String(now.getUTCMinutes()).padStart(2, '0');
  const s = String(now.getUTCSeconds()).padStart(2, '0');
  return `${y}${mo}${d}T${h}${mi}${s}Z`;
}

function appReducer(state: AppStateV1, action: AppAction): AppStateV1 {
  switch (action.type) {
    case 'REPLACE_STATE':
      return action.state;
    case 'SET_THEME':
      return { ...state, theme: action.theme };
    case 'SET_TAB':
      return { ...state, activeTab: action.tab };
    case 'SET_UI_MODE':
      return { ...state, uiMode: action.uiMode };
    case 'SET_FONT_SCALE':
      return { ...state, fontScale: action.fontScale };
    case 'PATCH_ENERGY':
      return { ...state, energy: { ...state.energy, ...action.patch } };
    case 'SET_CHEMISTRY': {
      const spec = CHEMISTRY_DEFAULTS[action.chemistry];
      return {
        ...state,
        energy: {
          ...state.energy,
          chemistry: action.chemistry,
          dod: spec.defaultDod,
          soh: spec.defaultSoh,
        },
        // Auto-link Module C off-season storage defaults with Module A chemistry
        resources: {
          ...state.resources,
          storageStartSocPct: spec.offSeasonDefaultSoc,
          storageSelfDischargePerMo: spec.offSeasonSelfDischargePerMo,
        },
      };
    }
    case 'SET_ENERGY_COEFF_MODE':
      return {
        ...state,
        energy: {
          ...state.energy,
          coeffMode: action.mode,
        },
      };
    case 'RESET_ENERGY_COEFFS': {
      const spec = CHEMISTRY_DEFAULTS[state.energy.chemistry];
      return {
        ...state,
        energy: {
          ...state.energy,
          coeffMode: 'basic',
          dod: spec.defaultDod,
          soh: spec.defaultSoh,
          acEff: 0.85,
          dcEff: 0.93,
          idleW: 15,
        },
      };
    }
    case 'PATCH_CABLE':
      return {
        ...state,
        energy: {
          ...state.energy,
          cable: { ...state.energy.cable, ...action.patch },
        },
      };
    case 'UPDATE_INVERTER_LOAD':
      return {
        ...state,
        energy: {
          ...state.energy,
          inverterLoads: state.energy.inverterLoads.map((item) =>
            item.id === action.id ? { ...item, ...action.patch } : item,
          ),
        },
      };
    case 'PATCH_TARIFFS':
      return { ...state, tariffs: { ...state.tariffs, ...action.patch } };
    case 'PATCH_CUSTOM_RATES':
      return {
        ...state,
        tariffs: {
          ...state.tariffs,
          roundingMode: 'custom',
          customRates: { ...state.tariffs.customRates, ...action.patch },
        },
      };
    case 'RESET_TARIFF_RATES':
      return {
        ...state,
        tariffs: {
          ...state.tariffs,
          roundingMode: 'kmu_exact',
          customRates: { ...TARIFF_PRESETS.kmu_exact },
        },
      };
    case 'PATCH_SYNERGY':
      return {
        ...state,
        tariffs: {
          ...state.tariffs,
          synergy: { ...state.tariffs.synergy, ...action.patch },
        },
      };
    case 'PATCH_RESOURCES':
      return { ...state, resources: { ...state.resources, ...action.patch } };
    case 'PATCH_V2':
      return { ...state, v2: { ...state.v2, ...action.patch } };
    case 'APPLY_PRESET':
      return { ...applyPresetToState(state, action.presetId), onboardingDismissed: true };
    case 'APPLY_SNAPSHOT_HASH': {
      const next = decodeSnapshotHash(action.hash, state);
      return next ? { ...next, onboardingDismissed: true } : state;
    }
    case 'DISMISS_ONBOARDING':
      return { ...state, onboardingDismissed: true };
    case 'RESET_ALL':
      return createDefaultAppState(action.todayIso);
  }
}

interface AppContextValue {
  readonly state: AppStateV1;
  readonly dispatch: Dispatch<AppAction>;
  readonly dict: AppDict;
  readonly todayIso: string;
  readonly presetApplied: boolean;
  readonly canUndoPreset: boolean;
  readonly undoPreset: () => void;
  readonly flushStorageNow: () => void;
  readonly lastPresetId: PresetId | null;
  readonly osbbFocusSeq: number;
  readonly storageWriteWarn: boolean;
  readonly showQuickWizard: boolean;
  readonly dismissQuickWizard: () => void;
  readonly requestOpenOsbb: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

interface AppProviderProps {
  readonly dict: AppDict;
  readonly children: ReactNode;
}

export function AppProvider({ dict, children }: AppProviderProps) {
  const [todayIso, setTodayIso] = useState('2026-11-25');
  const [state, dispatch] = useReducer(appReducer, '2026-11-25', (iso) =>
    createDefaultAppState(iso),
  );
  const [presetApplied, setPresetApplied] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<AppStateV1 | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const [lastPresetId, setLastPresetId] = useState<PresetId | null>(null);
  const [osbbFocusSeq, setOsbbFocusSeq] = useState(0);
  const [storageWriteWarn, setStorageWriteWarn] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showQuickWizard, setShowQuickWizard] = useState(false);

  const scheduleToastClear = () => {
    if (undoTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(undoTimerRef.current);
    }
    if (typeof window !== 'undefined') {
      undoTimerRef.current = window.setTimeout(() => {
        setPresetApplied(false);
        setUndoSnapshot(null);
      }, 10_000);
    }
  };

  const wrappedDispatch: Dispatch<AppAction> = (action) => {
    if (action.type === 'APPLY_PRESET' || action.type === 'APPLY_SNAPSHOT_HASH') {
      setUndoSnapshot(latestStateRef.current);
      setPresetApplied(true);
      setShowQuickWizard(false);
      if (action.type === 'APPLY_PRESET') setLastPresetId(action.presetId);
      scheduleToastClear();
    } else if (action.type === 'RESET_ALL') {
      skipNextWriteRef.current = true;
      setPresetApplied(false);
      setUndoSnapshot(null);
      setLastPresetId(null);
      setShowQuickWizard(true);
    }
    dispatch(action);
  };

  const dismissQuickWizard = () => {
    setShowQuickWizard(false);
    dispatch({ type: 'DISMISS_ONBOARDING' });
  };

  const undoPreset = () => {
    if (undoTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    if (undoSnapshot) {
      dispatch({ type: 'REPLACE_STATE', state: undoSnapshot });
    }
    setUndoSnapshot(null);
    setPresetApplied(false);
    setLastPresetId(null);
  };

  const requestOpenOsbb = () => {
    dispatch({ type: 'SET_TAB', tab: 'resources' });
    setOsbbFocusSeq((n) => n + 1);
  };
  const skipNextWriteRef = useRef(false);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const getSafeLocalStorage = (): Storage | null => {
    try {
      return typeof window !== 'undefined' ? window.localStorage : null;
    } catch {
      return null;
    }
  };

  const flushStorageNow = () => {
    try {
      const storage = getSafeLocalStorage();
      if (!storage) {
        setStorageWriteWarn(true);
        return;
      }
      storage.setItem(STORAGE_KEY, JSON.stringify(latestStateRef.current));
      setStorageWriteWarn(false);
    } catch {
      setStorageWriteWarn(true);
    }
  };

  // Atomically hydrate localStorage FIRST, then apply any #preset= hash and scrub via replaceState
  useEffect(() => {
    const localIso = getTodayIsoLocal();
    setTodayIso(localIso);
    let base = createDefaultAppState(localIso, 'high-contrast-light');
    let hasSaved = false;
    try {
      const storage = getSafeLocalStorage();
      const saved = storage ? storage.getItem(STORAGE_KEY) : null;
      if (saved) {
        const parsed = importAppStateJson(saved, localIso);
        if (parsed.ok) {
          base = parsed.state;
          hasSaved = true;
        }
      }
    } catch {
      // Ignore SecurityError / storage access errors -> pure in-memory fallback
    }

    const inWebView = detectInAppWebView();
    const initialPreset = parseHashPreset(window.location.hash);
    if (initialPreset) {
      setUndoSnapshot(base);
      base = { ...applyPresetToState(base, initialPreset), onboardingDismissed: true };
      setPresetApplied(true);
      setLastPresetId(initialPreset);
      scheduleToastClear();
      if (!inWebView) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } else {
      const snapState = decodeSnapshotHash(window.location.hash, base);
      if (snapState) {
        setUndoSnapshot(base);
        base = { ...snapState, onboardingDismissed: true };
        setPresetApplied(true);
        scheduleToastClear();
        if (!inWebView) {
          window.history.replaceState(null, '', window.location.pathname);
        }
      } else if (!hasSaved && !base.onboardingDismissed) {
        setShowQuickWizard(true);
      }
    }

    setHydrated(true);
    dispatch({ type: 'REPLACE_STATE', state: base });

    const onHashChange = () => {
      const nextPreset = parseHashPreset(window.location.hash);
      if (nextPreset) {
        setUndoSnapshot(latestStateRef.current);
        dispatch({ type: 'APPLY_PRESET', presetId: nextPreset });
        setPresetApplied(true);
        setLastPresetId(nextPreset);
        scheduleToastClear();
        if (!inWebView) {
          window.history.replaceState(null, '', window.location.pathname);
        }
        return;
      }
      const nextHash = window.location.hash;
      const testSnap = decodeSnapshotHash(nextHash, latestStateRef.current);
      if (testSnap) {
        setUndoSnapshot(latestStateRef.current);
        dispatch({ type: 'APPLY_SNAPSHOT_HASH', hash: nextHash });
        setPresetApplied(true);
        scheduleToastClear();
        if (!inWebView) {
          window.history.replaceState(null, '', window.location.pathname);
        }
      }
    };

    const onStorageSync = (ev: StorageEvent) => {
      if (ev.key !== STORAGE_KEY || !ev.newValue) return;
      const synced = importAppStateJson(ev.newValue, getTodayIsoLocal());
      if (synced.ok) {
        skipNextWriteRef.current = true;
        dispatch({ type: 'REPLACE_STATE', state: synced.state });
      }
    };

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('storage', onStorageSync);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  // Persist state locally with 200ms debounce (+ immediate flush on pagehide) and sync HTML theme/font attributes
  useEffect(() => {
    if (!hydrated) return;

    if (state.theme === 'oled-dark') {
      document.documentElement.setAttribute('data-theme', 'oled-dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (state.fontScale === 'lg') {
      document.documentElement.setAttribute('data-font-scale', 'lg');
    } else {
      document.documentElement.removeAttribute('data-font-scale');
    }

    if (skipNextWriteRef.current) {
      skipNextWriteRef.current = false;
      return;
    }

    const flushSave = flushStorageNow;

    const timer = window.setTimeout(flushSave, 200);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushSave();
    };
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', flushSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [state, hydrated]);

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch: wrappedDispatch,
        dict,
        todayIso,
        presetApplied,
        canUndoPreset: undoSnapshot !== null,
        undoPreset,
        flushStorageNow,
        lastPresetId,
        osbbFocusSeq,
        storageWriteWarn,
        showQuickWizard,
        dismissQuickWizard,
        requestOpenOsbb,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
