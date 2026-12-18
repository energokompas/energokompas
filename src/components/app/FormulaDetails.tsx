import type { ReactNode } from 'react';

interface FormulaDetailsProps {
  readonly summary: string;
  readonly children: ReactNode;
}

export function FormulaDetails({ summary, children }: FormulaDetailsProps) {
  return (
    <details className="formula-disclosure">
      <summary className="formula-summary">
        <span>{summary}</span>
        <span className="asis-chevron" aria-hidden="true">
          ▾
        </span>
      </summary>
      <div className="space-y-1.5 border-t border-[var(--border-hairline)] px-3.5 py-2.5 text-xs leading-relaxed text-muted">
        {children}
      </div>
    </details>
  );
}
