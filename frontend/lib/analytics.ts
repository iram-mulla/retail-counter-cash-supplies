export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

const GA_ID_PATTERN = /^G-[A-Za-z0-9]{6,}$/;
const PII_KEY_RE = /(email|phone|name|message|address|gst|password|token|secret|auth)/i;
const URL_KEY_RE = /(url|location|path|query|href|referrer)/i;
const SAFE_KEY_RE = /^[a-z][a-z0-9_]{0,40}$/i;
const SAFE_EVENT_RE = /^[a-z][a-z0-9_]{0,40}$/i;
const PRIVATE_PAGE_PATHS = [
  '/admin',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

export function getGaMeasurementId(): string | undefined {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return id && GA_ID_PATTERN.test(id) ? id : undefined;
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(getGaMeasurementId());
}

/** Only a clean, relative, short pathname is ever sent to GA4. */
export function sanitizePagePath(url: string): string {
  const pathname = url.split('#')[0].split('?')[0];
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\')) return '/';
  if (pathname.length > 100 || /@|\d{7,}/.test(pathname)) return '/';
  return pathname;
}

function safePageLocation(pathname: string): string {
  try {
    const origin = typeof window !== 'undefined' ? window.location?.origin : '';
    if (origin && /^https?:\/\//i.test(origin)) {
      return new URL(pathname, origin).href;
    }
  } catch {
    // Fall back to the pathname alone.
  }
  return pathname;
}

function containsPiiValue(value: string): boolean {
  if (value.length > 100) return true;
  if (/@/.test(value) || /\d{7,}/.test(value.replace(/\D/g, ''))) return true;
  // Reject auth callback / token-bearing URLs even without @ or long digits.
  if (/(token=|#token|auth\/verify-email|auth\/reset-password|code=)/i.test(value)) return true;
  return false;
}

export function trackEvent(name: string, params: AnalyticsParams = {}): void {
  const gaId = getGaMeasurementId();
  if (!gaId) return;
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag !== 'function' || !SAFE_EVENT_RE.test(name)) return;

  // Never send PII, URLs with query/hash, or unsafe keys/values.
  const safe: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    if (!SAFE_KEY_RE.test(key) || PII_KEY_RE.test(key)) continue;
    if (typeof value === 'string') {
      if (URL_KEY_RE.test(key)) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(value)) continue;
        const sanitized = sanitizePagePath(value);
        if (/^\/auth\/(verify-email|reset-password)/i.test(sanitized)) continue;
        safe[key] = sanitized;
      } else if (!containsPiiValue(value)) {
        safe[key] = value;
      }
    } else if (typeof value === 'number') {
      if (Number.isFinite(value) && !/\d{7,}/.test(String(Math.abs(value)))) {
        safe[key] = value;
      }
    } else if (typeof value === 'boolean') {
      safe[key] = value;
    }
  }

  gtag('event', name, safe);
}

export function trackPageView(url: string): void {
  const gaId = getGaMeasurementId();
  if (!gaId) return;
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag !== 'function') return;

  const safePath = sanitizePagePath(url);
  if (PRIVATE_PAGE_PATHS.some((prefix) => safePath === prefix || safePath.startsWith(`${prefix}/`))) {
    return;
  }
  gtag('config', gaId, {
    page_path: safePath,
    page_location: safePageLocation(safePath),
    anonymize_ip: true,
  });
}
