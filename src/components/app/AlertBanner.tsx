import type { ReactNode } from 'react';

export type AlertTier = 'danger' | 'warn' | 'info';

export interface AlertBannerProps {
  readonly tier: AlertTier;
  readonly badge: string;
  readonly title?: string;
  readonly children: ReactNode;
  readonly detailsLabel?: string;
  readonly detailsContent?: ReactNode;
  readonly role?: 'alert' | 'status' | 'note';
  readonly className?: string;
}

function TierIcon({ tier }: { readonly tier: AlertTier }) {
  if (tier === 'danger') {
    // Octagon (STOP / Life Threat)
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
        <line x1="12" y1="8" x2="12" y2="12.5" />
        <circle cx="12" cy="16" r="0.6" fill="currentColor" />
      </svg>
    );
  }
  if (tier === 'warn') {
    // Triangle (Equipment / Technical Risk)
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        <line x1="12" y1="9" x2="12" y2="13.5" />
        <circle cx="12" cy="17" r="0.6" fill="currentColor" />
      </svg>
    );
  }
  // Circle with "i" (Reference / Legal / Norm)
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="11" x2="12" y2="16.5" />
      <circle cx="12" cy="7.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function AlertBanner({
  tier,
  badge,
  title,
  children,
  detailsLabel,
  detailsContent,
  role,
  className = '',
}: AlertBannerProps) {
  const baseClass =
    tier === 'danger' ? 'alert-danger' : tier === 'warn' ? 'alert-warn' : 'alert-info';
  const titleColor =
    tier === 'danger'
      ? 'text-[var(--danger-title)]'
      : tier === 'warn'
        ? 'text-[var(--warn-title)]'
        : 'text-[var(--info-title)]';
  const badgeBorder =
    tier === 'danger'
      ? 'border-[var(--danger-border)] text-[var(--danger-title)]'
      : tier === 'warn'
        ? 'border-[var(--warn-border)] text-[var(--warn-title)]'
        : 'border-[var(--info-border)] text-[var(--info-title)]';

  const resolvedRole = role ?? (tier === 'danger' ? 'alert' : undefined);

  return (
    <div role={resolvedRole} className={`${baseClass} space-y-2 ${className}`.trim()}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={titleColor}>
          <TierIcon tier={tier} />
        </span>
        <span
          className={`inline-block rounded-md border px-1.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase ${badgeBorder}`}
        >
          {badge}
        </span>
        {title && <strong className={`text-sm font-extrabold ${titleColor}`}>{title}</strong>}
      </div>
      <div className="text-xs leading-relaxed sm:text-sm">{children}</div>
      {tier !== 'danger' && detailsLabel && detailsContent && (
        <details className="pt-0.5 text-xs">
          <summary className="cursor-pointer font-bold underline underline-offset-2">
            {detailsLabel}
          </summary>
          <div className="mt-1.5 leading-relaxed opacity-95">{detailsContent}</div>
        </details>
      )}
    </div>
  );
}
