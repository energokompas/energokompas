function isIosStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes('Macintosh') && window.navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true;
  return isIos && isStandalone;
}

export function triggerScopedPrint(
  target: 'fridge' | 'osbb-share' | 'osbb-gen',
  onIosBlocked?: () => void,
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  let printStarted = false;
  const clear = () => {
    delete document.body.dataset.printTarget;
  };
  const onBefore = () => {
    printStarted = true;
  };
  document.body.dataset.printTarget = target;
  window.addEventListener('beforeprint', onBefore, { once: true });
  window.addEventListener('afterprint', clear, { once: true });
  const mq = typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;
  if (mq && typeof mq.addEventListener === 'function') {
    const onMq = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        printStarted = true;
      } else {
        clear();
        mq.removeEventListener('change', onMq);
      }
    };
    mq.addEventListener('change', onMq);
  }
  window.print();

  if (onIosBlocked) {
    window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBefore);
      if (!printStarted && isIosStandalonePwa()) {
        clear();
        onIosBlocked();
      }
    }, 350);
  }
}
