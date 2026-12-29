/**
 * Resilient clipboard helper with execCommand fallback and mandatory toast feedback.
 */

export async function copyToClipboard(
  text: string,
  label: string,
  onNotify?: (message: string, tone: 'info' | 'warning') => void,
): Promise<boolean> {
  let ok = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }

  if (!ok && typeof document !== 'undefined') {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch {
      ok = false;
    }
  }

  if (ok) onNotify?.(`Copied ${label}`, 'info');
  else onNotify?.(`Could not copy ${label} — copy manually.`, 'warning');
  return ok;
}
