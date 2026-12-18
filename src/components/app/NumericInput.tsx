import { useEffect, useState, type ChangeEvent } from 'react';

interface NumericInputProps {
  readonly id: string;
  readonly value: number;
  readonly onChange: (next: number) => void;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly className?: string;
  readonly ariaLabel?: string;
  readonly steppers?: boolean;
}

export function NumericInput({
  id,
  value,
  onChange,
  min,
  max,
  step = 1,
  className = 'field-input',
  ariaLabel,
  steppers = false,
}: NumericInputProps) {
  const [draft, setDraft] = useState<string>(() => String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const clamp = (n: number): number => {
    let res = n;
    if (min !== undefined && res < min) res = min;
    if (max !== undefined && res > max) res = max;
    return res;
  };

  const handleChange = (ev: ChangeEvent<HTMLInputElement>) => {
    const raw = ev.target.value;
    setDraft(raw);
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) {
      onChange(clamp(parsed));
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const trimmed = draft.trim();
    const parsed = trimmed === '' ? Number.NaN : Number(trimmed);
    const finalVal = Number.isFinite(parsed) ? clamp(parsed) : clamp(value);
    if (finalVal !== value) {
      onChange(finalVal);
    }
    setDraft(String(finalVal));
  };

  const inputEl = (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={draft}
      aria-label={ariaLabel}
      onFocus={() => setFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      className={steppers ? `${className} min-w-0 flex-1 text-center` : className}
    />
  );

  if (!steppers) return inputEl;

  const nudge = (dir: -1 | 1) => {
    const next = clamp(Math.round((value + dir * step) * 1000) / 1000);
    onChange(next);
    setDraft(String(next));
  };

  return (
    <div className="flex items-stretch gap-1">
      <button
        type="button"
        onClick={() => nudge(-1)}
        aria-label={`−${step}`}
        className="btn-secondary min-h-[48px] min-w-[44px] shrink-0 px-2 text-base font-bold"
      >
        −
      </button>
      {inputEl}
      <button
        type="button"
        onClick={() => nudge(1)}
        aria-label={`+${step}`}
        className="btn-secondary min-h-[48px] min-w-[44px] shrink-0 px-2 text-base font-bold"
      >
        +
      </button>
    </div>
  );
}
