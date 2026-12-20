/**
 * Runtime detection for embedded messenger / social In-App WebViews
 * (Telegram, Viber, Facebook, Instagram, generic Android WebView) and
 * touch-friendly Share Sheet fallback.
 */

export function detectInAppWebView(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const w = window as unknown as {
    TelegramWebviewProxy?: unknown;
    TelegramWebview?: unknown;
  };
  if (w.TelegramWebviewProxy !== undefined || w.TelegramWebview !== undefined) {
    return true;
  }
  const ua = navigator.userAgent || '';
  if (/Telegram|Viber|\bFBAN\b|\bFBAV\b|\bInstagram\b|; wv\)/i.test(ua)) {
    return true;
  }
  // iOS WKWebView inside messengers omits the Safari/ token present in real iOS browsers
  if (/iPhone|iPad|iPod/i.test(ua) && /Mobile\//i.test(ua) && !/\bSafari\//i.test(ua)) {
    return true;
  }
  return false;
}

export type ShareOrCopyOutcome = 'shared' | 'copied' | 'failed';

export async function shareOrCopyText(opts: {
  title?: string;
  text: string;
  url?: string;
}): Promise<ShareOrCopyOutcome> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'failed';
  }
  const isTouchMobile =
    window.matchMedia?.('(pointer: coarse)')?.matches === true ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');

  if (isTouchMobile && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: opts.title,
        text: opts.text,
        url: opts.url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'failed';
      }
      // Fall through to clipboard when OS share sheet is blocked or unsupported
    }
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(opts.text);
      return 'copied';
    }
  } catch {
    return 'failed';
  }
  return 'failed';
}
