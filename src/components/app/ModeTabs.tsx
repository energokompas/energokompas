import type { KeyboardEvent } from 'react';

export interface ModeTabOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

interface ModeTabsProps<T extends string> {
  readonly label: string;
  readonly caption?: string;
  readonly options: readonly ModeTabOption<T>[];
  readonly value: T;
  readonly onChange: (next: T) => void;
  readonly isModified?: boolean;
  readonly modifiedBadgeLabel?: string;
  readonly resetLabel?: string;
  readonly onReset?: () => void;
}

export function ModeTabs<T extends string>({
  label,
  caption,
  options,
  value,
  onChange,
  isModified = false,
  modifiedBadgeLabel,
  resetLabel,
  onReset,
}: ModeTabsProps<T>) {
  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (index + 1) % options.length;
    else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + options.length) % options.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = options.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const target = options[nextIdx];
      if (target) {
        onChange(target.value);
        const buttons = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
          '[role="tab"]',
        );
        buttons?.[nextIdx]?.focus();
      }
    }
  };

  return (
    <div className="space-y-1.5">
      {caption && <div className="text-xs font-bold text-muted">{caption}</div>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={label}
          className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1"
        >
          {options.map((opt, idx) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => onChange(opt.value)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={
                  active
                    ? 'segmented-item segmented-item-active px-3 py-1.5 text-xs sm:px-3.5 sm:text-sm'
                    : 'segmented-item px-3 py-1.5 text-xs sm:px-3.5 sm:text-sm'
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {isModified && modifiedBadgeLabel && onReset && resetLabel && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="status-pill-warn">{modifiedBadgeLabel}</span>
            <button type="button" onClick={onReset} className="btn-secondary px-3 text-xs">
              {resetLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
