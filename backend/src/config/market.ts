export const MARKET_CONFIG = {
  country: 'IN',
  countryName: 'India',
  currency: 'INR',
  currencySymbol: '₹',
  locale: 'en-IN',
  timeZone: 'Asia/Kolkata',
  defaultLanguage: 'en',
  phoneCountryCode: '+91',
  contacts: {
    address: 'To be updated by administrator',
    phone: 'To be updated',
    email: 'To be updated',
    gstin: 'Not provided',
  },
} as const;

export const INDIAN_STATES_AND_UTS = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

export const isValidPhone = (value: string): boolean => {
  const normalized = value.replace(/[\s()-]/g, '');
  return /^(?:\+91|91)?[6-9]\d{9}$/.test(normalized) || /^\+[1-9]\d{7,14}$/.test(normalized);
};

export const isValidIndianPinCode = (value: string): boolean => /^[1-9]\d{5}$/.test(value);

export const isValidGSTIN = (value: string): boolean =>
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value.toUpperCase());
