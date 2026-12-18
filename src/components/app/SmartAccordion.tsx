import { useEffect, useState, type ReactNode } from 'react';

export function SmartAccordion({
  id,
  autoOpen = false,
  forceOpenSeq = 0,
  children,
}: {
  readonly id?: string;
  readonly autoOpen?: boolean;
  readonly forceOpenSeq?: number;
  readonly children: ReactNode;
}) {
  const [open, setOpen] = useState(autoOpen);
  useEffect(() => {
    if (autoOpen || forceOpenSeq > 0) setOpen(true);
  }, [autoOpen, forceOpenSeq]);
  return (
    <details
      id={id}
      className="accordion-card"
      open={open}
      onToggle={(ev) => setOpen(ev.currentTarget.open)}
    >
      {children}
    </details>
  );
}
