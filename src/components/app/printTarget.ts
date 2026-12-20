import { detectInAppWebView } from './inAppWebView.js';

export type PrintTarget = 'fridge' | 'osbb-share' | 'osbb-gen';
export type PrintBlockedReason = 'ios_pwa' | 'webview';

/**
 * Marks `document.body.dataset.printTarget` so `@media print` renders only the
 * requested A4 surface (`fridge`, `osbb-share`, `osbb-gen`).
 * Guards against silent no-ops inside embedded messenger WebViews and iOS
 * standalone Home Screen PWAs where `window.print()` is often blocked.
 */
export function triggerScopedPrint(
  target: PrintTarget,
  onBlocked?: (reason: PrintBlockedReason) => void,
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (detectInAppWebView()) {
    onBlocked?.('webview');
    return;
  }

  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isStandalone =
    Boolean((navigator as unknown as { standalone?: boolean }).standalone) ||
    window.matchMedia?.('(display-mode: standalone)')?.matches === true;

  if (isIos && isStandalone) {
    onBlocked?.('ios_pwa');
    return;
  }

  const cleanup = () => {
    delete document.body.dataset.printTarget;
    window.removeEventListener('afterprint', cleanup);
  };

  document.body.dataset.printTarget = target;
  window.addEventListener('afterprint', cleanup);
  // Fallback cleanup if a browser closes print preview without firing afterprint
  window.setTimeout(cleanup, 60_000);

  window.requestAnimationFrame(() => {
    window.print();
  });
}
