import { MARKET_CONFIG } from '../constants/market';

export const formatINR = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return 'Price on request';
  }
  return new Intl.NumberFormat(MARKET_CONFIG.locale, {
    style: 'currency',
    currency: MARKET_CONFIG.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatIndianDate = (date: string | Date): string => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(MARKET_CONFIG.locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: MARKET_CONFIG.timeZone,
  }).format(parsed);
};

export const formatIndianDateTime = (date: string | Date): string => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(MARKET_CONFIG.locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: MARKET_CONFIG.timeZone,
  }).format(parsed);
};

export const formatPhone = (phone?: string): string => {
  if (!phone) return 'Not provided';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return phone;
};

export const formatBusinessAddress = (address: {
  businessAddress?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}): string =>
  [
    address.businessAddress,
    address.city,
    address.state,
    address.postalCode,
    address.country,
  ]
    .filter(Boolean)
    .join(', ') || 'Not provided';
