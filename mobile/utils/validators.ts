import { INDIAN_STATES_AND_UTS } from '../constants/market';

export const isValidEmail = (value: string): boolean => /^\S+@\S+\.\S+$/.test(value.trim());

export const isValidPhone = (value: string): boolean => {
  const normalized = value.replace(/[\s()-]/g, '');
  return /^(?:\+91|91)?[6-9]\d{9}$/.test(normalized) || /^\+[1-9]\d{7,14}$/.test(normalized);
};

export const isValidIndianPinCode = (value: string): boolean => /^[1-9]\d{5}$/.test(value.trim());

export const isValidGSTIN = (value: string): boolean =>
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value.trim().toUpperCase());

export const isValidIndianState = (value: string): boolean =>
  (INDIAN_STATES_AND_UTS as readonly string[]).includes(value);
