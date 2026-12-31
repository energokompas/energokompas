import { useState } from 'react';
import type { ResourcesDict } from '../../core/i18n/types.js';
import { evaluateFifoStock } from '../../core/v2/index.js';
import { useApp } from './stateContext.js';

function formatHumanIsoDate(iso: string, locale: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!parts) return iso;
  return locale === 'en' ? iso : `${parts[3]}.${parts[2]}.${parts[1]}`;
}

export function ResourcesFifoSection({ resDict }: { readonly resDict: ResourcesDict }) {
  const { state, dispatch, dict: appDict, todayIso } = useApp();
  const dict = { ...appDict, ...resDict };
  const [fifoLabel, setFifoLabel] = useState('');
  const [fifoQty, setFifoQty] = useState('1');
  const [fifoExpiry, setFifoExpiry] = useState(todayIso);

  const fifo = evaluateFifoStock(state.v2.fifoItems, todayIso);

  return (
    <details className="surface-card overflow-hidden">
      <summary className="accordion-summary">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="font-bold leading-snug">{dict.fifoTitle}</div>
          <div className="text-xs leading-relaxed text-muted">{dict.fifoSubtitle}</div>
        </div>
        <span className="accordion-chevron" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="accordion-body space-y-4">
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_110px_160px_auto]">
          <div>
            <label htmlFor="v2-fifo-name" className="mb-1 block text-xs font-semibold text-muted">
              {dict.fifoNameLabel}
            </label>
            <input
              id="v2-fifo-name"
              type="text"
              maxLength={60}
              value={fifoLabel}
              onChange={(ev) => setFifoLabel(ev.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="v2-fifo-qty" className="mb-1 block text-xs font-semibold text-muted">
              {dict.fifoQtyLabel}
            </label>
            <input
              id="v2-fifo-qty"
              type="text"
              maxLength={24}
              value={fifoQty}
              onChange={(ev) => setFifoQty(ev.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="v2-fifo-exp" className="mb-1 block text-xs font-semibold text-muted">
              {dict.fifoExpiryLabel}
            </label>
            <input
              id="v2-fifo-exp"
              type="date"
              value={fifoExpiry}
              onChange={(ev) => setFifoExpiry(ev.target.value)}
              className="field-input"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const clean = fifoLabel.trim();
              if (!clean || state.v2.fifoItems.length >= 30) return;
              const next = [
                ...state.v2.fifoItems,
                {
                  id: `item-${state.v2.fifoItems.length + 1}-${clean.length}`,
                  label: clean,
                  quantity: fifoQty.trim() || '1',
                  expiryDateIso: fifoExpiry || todayIso,
                },
              ];
              dispatch({ type: 'PATCH_V2', patch: { fifoItems: next } });
              setFifoLabel('');
            }}
            className="btn-primary text-sm"
          >
            {dict.fifoAddBtn}
          </button>
        </div>

        {fifo.items.length === 0 ? (
          <p className="text-xs text-muted">{dict.fifoEmptyHint}</p>
        ) : (
          <ul className="list-none space-y-2 p-0">
            {fifo.items.map((item) => (
              <li
                key={item.id}
                className="surface-elevated flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
              >
                <div>
                  <span className="font-bold">{item.label}</span> ({item.quantity}) ·{' '}
                  <span className="tabular-nums text-muted">
                    {formatHumanIsoDate(item.expiryDateIso, dict.locale)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={
                      item.status === 'EXPIRED'
                        ? 'status-pill-danger'
                        : item.status === 'SOON'
                          ? 'status-pill-warn'
                          : 'status-pill-ok'
                    }
                  >
                    {item.status === 'EXPIRED'
                      ? dict.fifoExpiredBadge
                      : item.status === 'SOON'
                        ? dict.fifoSoonBadge
                        : dict.fifoOkBadge}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'PATCH_V2',
                        patch: {
                          fifoItems: state.v2.fifoItems.filter((x) => x.id !== item.id),
                        },
                      })
                    }
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    {dict.fifoRemoveBtn}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
