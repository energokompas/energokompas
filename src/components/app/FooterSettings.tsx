import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { ALL_RUNTIME_CACHE_NAMES } from '../../core/config/caches.js';
import { STORAGE_KEY } from '../../core/config/site.js';
import {
  encodeSnapshotHash,
  exportAppStateJson,
  importAppStateJson,
} from '../../core/state/index.js';
import { getTodayIsoLocal, useApp } from './stateContext.js';

export function FooterSettings() {
  const { state, dispatch, dict } = useApp();
  const [btnSlot, setBtnSlot] = useState<HTMLElement | null>(null);
  const [panelSlot, setPanelSlot] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearCacheToo, setClearCacheToo] = useState(false);
  const [storageUsageLabel, setStorageUsageLabel] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [snapshotFallbackUrl, setSnapshotFallbackUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const estTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (estTimerRef.current !== null) window.clearTimeout(estTimerRef.current);
    };
  }, []);

  const refreshStorageEstimate = () => {
    if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return;
    void navigator.storage
      .estimate()
      .then((est) => {
        if (typeof est.usage === 'number' && Number.isFinite(est.usage)) {
          const formatted =
            est.usage < 1024 * 1024
              ? `${Math.max(1, Math.round(est.usage / 1024))} KB`
              : `${(est.usage / (1024 * 1024)).toFixed(1)} MB`;
          setStorageUsageLabel(formatted);
        }
      })
      .catch(() => {
        // Ignore storage estimate failures
      });
  };

  useEffect(() => {
    if (open) {
      refreshStorageEstimate();
      window.requestAnimationFrame(() => {
        panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  }, [open]);

  useEffect(() => {
    setBtnSlot(document.getElementById('footer-settings-btn-slot'));
    setPanelSlot(document.getElementById('footer-settings-panel-slot'));
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpen(false);
        setConfirmClear(false);
      }
    };
    const onOpenFromMenu = () => {
      setOpen(true);
      setConfirmClear(false);
      setFeedback(null);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('ek:open-footer-settings', onOpenFromMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('ek:open-footer-settings', onOpenFromMenu);
    };
  }, []);

  const handleExportJson = () => {
    const json = exportAppStateJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `energokompas-backup-${getTodayIsoLocal()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 102_400) {
      setFeedback({ kind: 'err', text: dict.importErrTooLarge });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    try {
      const text = await file.text();
      const res = importAppStateJson(text, getTodayIsoLocal());
      if (res.ok) {
        dispatch({ type: 'REPLACE_STATE', state: res.state });
        setFeedback({ kind: 'ok', text: dict.importSuccess });
      } else {
        const msgMap = {
          TOO_LARGE: dict.importErrTooLarge,
          INVALID_JSON: dict.importErrInvalidJson,
          FORBIDDEN_KEY: dict.importErrForbiddenKey,
          INVALID_SCHEMA: dict.importErrInvalidSchema,
        } as const;
        setFeedback({ kind: 'err', text: msgMap[res.errorCode] });
      }
    } catch {
      setFeedback({ kind: 'err', text: dict.importErrInvalidJson });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClearAll = async () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      const localKeys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith('energokompas:')) localKeys.push(k);
      }
      for (const k of localKeys) window.localStorage.removeItem(k);

      const sessionKeys: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const k = window.sessionStorage.key(i);
        if (k && k.startsWith('energokompas:')) sessionKeys.push(k);
      }
      for (const k of sessionKeys) window.sessionStorage.removeItem(k);
    } catch {
      // Ignore storage access errors
    }
    if (clearCacheToo && typeof window !== 'undefined' && 'caches' in window) {
      try {
        const allKeys = await window.caches.keys();
        const ekCaches = allKeys.filter((k) => k.startsWith('energokompas-'));
        const targets = ekCaches.length > 0 ? ekCaches : ALL_RUNTIME_CACHE_NAMES;
        await Promise.allSettled(targets.map((name) => window.caches.delete(name)));
      } catch {
        await Promise.allSettled(ALL_RUNTIME_CACHE_NAMES.map((name) => window.caches.delete(name)));
      }
    }
    dispatch({ type: 'RESET_ALL', todayIso: getTodayIsoLocal() });
    setConfirmClear(false);
    setClearCacheToo(false);
    setFeedback({ kind: 'ok', text: dict.dataClearedNotice });
    refreshStorageEstimate();
    if (estTimerRef.current !== null) window.clearTimeout(estTimerRef.current);
    estTimerRef.current = window.setTimeout(() => {
      refreshStorageEstimate();
      estTimerRef.current = null;
    }, 450);
  };

  if (!btnSlot || !panelSlot) return null;

  return (
    <>
      {createPortal(
        <button
          type="button"
          onClick={() => {
            setOpen((o) => !o);
            setConfirmClear(false);
            setFeedback(null);
          }}
          aria-expanded={open}
          aria-controls="footer-settings-panel"
          className="btn-secondary w-full text-sm sm:w-auto"
        >
          <svg className="h-4 w-4 shrink-0" aria-hidden="true">
            <use href="#ic-settings" />
          </svg>
          <span>{dict.settingsOpen}</span>
        </button>,
        btnSlot,
      )}

      {open &&
        createPortal(
          <section
            ref={panelRef}
            id="footer-settings-panel"
            aria-label={dict.settingsTitle}
            className="surface-elevated space-y-4 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold sm:text-lg">{dict.settingsTitle}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-secondary px-3 text-xs sm:text-sm"
              >
                {dict.settingsClose}
              </button>
            </div>

            <div className="space-y-1 border-t border-[var(--border-hairline)] pt-3 text-xs text-muted">
              <p>{dict.settingsStorageNote}</p>
              {storageUsageLabel && (
                <p className="font-semibold tabular-nums">
                  {dict.storageEstimatedLabel}: {storageUsageLabel}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleExportJson} className="btn-secondary text-sm">
                {dict.exportJsonBtn}
              </button>

              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}${window.location.pathname}${encodeSnapshotHash(state)}`;
                  if (navigator.clipboard?.writeText) {
                    void navigator.clipboard
                      .writeText(url)
                      .then(() => {
                        setSnapshotFallbackUrl(null);
                        setFeedback({ kind: 'ok', text: dict.snapshotCopiedNote });
                      })
                      .catch(() => {
                        setFeedback(null);
                        setSnapshotFallbackUrl(url);
                      });
                  } else {
                    setFeedback(null);
                    setSnapshotFallbackUrl(url);
                  }
                }}
                className="btn-secondary text-sm"
              >
                {dict.copySnapshotBtn}
              </button>

              <label className="btn-secondary text-sm">
                <span>{dict.importJsonLabel}</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="sr-only"
                />
              </label>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="btn-danger text-sm"
                >
                  {dict.clearAllDataBtn}
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-2.5">
                  <span className="text-xs font-bold text-[var(--danger-text)]">
                    {dict.clearAllConfirm}
                  </span>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--danger-text)]">
                    <input
                      type="checkbox"
                      checked={clearCacheToo}
                      onChange={(e) => setClearCacheToo(e.target.checked)}
                      className="h-4 w-4 accent-[var(--danger-text)]"
                    />
                    <span>{dict.clearCacheAlsoLabel}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleClearAll()}
                    className="btn-danger px-3 text-xs"
                  >
                    {dict.clearAllDataBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClear(false);
                      setClearCacheToo(false);
                    }}
                    className="btn-secondary px-3 text-xs"
                  >
                    {dict.cancelAction}
                  </button>
                </div>
              )}
            </div>

            {snapshotFallbackUrl && (
              <input
                type="text"
                readOnly
                value={snapshotFallbackUrl}
                onFocus={(ev) => ev.currentTarget.select()}
                aria-label={dict.copySnapshotBtn}
                className="field-input h-10 text-xs"
              />
            )}

            {feedback && (
              <p
                role="status"
                aria-live="polite"
                className={
                  feedback.kind === 'ok' ? 'alert-ok m-0 text-sm' : 'alert-danger m-0 text-sm'
                }
              >
                {feedback.text}
              </p>
            )}
          </section>,
          panelSlot,
        )}
    </>
  );
}
