/**
 * Shared client-side `.ics` calendar export helper using Web Share API with Blob download fallback.
 */
export async function shareOrDownloadIcs(params: {
  icsContent: string;
  filename: string;
  shareTitle?: string;
}): Promise<void> {
  const blob = new Blob([params.icsContent], { type: 'text/calendar;charset=utf-8' });

  if (params.shareTitle && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], params.filename, { type: 'text/calendar;charset=utf-8' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: params.shareTitle });
        return;
      }
    } catch {
      // Fall back to direct Blob download when share is cancelled or unsupported
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
