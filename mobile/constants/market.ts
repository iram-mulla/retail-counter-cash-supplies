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
    companyName: 'NEWEDGE STORE PRIVATE LIMITED',
    address: 'Floor No. Ground Floor, Building No. 172/7, Picnic Garden Road, Kolkata, West Bengal 700039',
    phone: 'To be confirmed by administrator',
    email: 'To be confirmed by administrator',
    supportHours: 'Mon–Sat, 09:30 AM – 06:30 PM IST (provisional)',
    gstin: '19AAJCN0973B1ZH',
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

export const STOCK_STATUS_LABELS: Record<
  'in_stock' | 'low_stock' | 'made_to_order' | 'out_of_stock' | 'unverified',
  string
> = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  made_to_order: 'Made to Order',
  out_of_stock: 'Out of Stock',
  unverified: 'Availability Unverified',
};

export const ENQUIRY_STATUS_LABELS: Record<
  'pending' | 'reviewed' | 'quoted' | 'resolved' | 'cancelled',
  string
> = {
  pending: 'Pending Review',
  reviewed: 'Under Review',
  quoted: 'Quote Prepared',
  resolved: 'Resolved',
  cancelled: 'Cancelled',
};

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'rcchs_auth_token',
  ONBOARDING_SEEN: 'rcchs_onboarding_seen',
  RECENT_SEARCHES: 'rcchs_recent_searches',
  COMPARE_IDS: 'rcchs_compare_items',
} as const;

export const CATEGORY_SPEC_HINTS: Record<string, string[]> = {
  'counterfeit-detector-pens': [
    'Detection technology',
    'Supported currency',
    'Usage instructions',
    'Product dimensions',
  ],
  'money-counting-bands': [
    'Material',
    'Length and width',
    'Elasticity',
    'Colour',
    'Currency denomination compatibility',
  ],
  'duplicate-slip-books': [
    'Book dimensions',
    'Number of sheets',
    'Duplicate or triplicate format',
    'Carbonless or carbon-copy paper',
    'Sequential numbering',
    'Perforation and binding',
  ],
  'tamper-evident-deposit-bags': [
    'Bag dimensions',
    'Material and thickness',
    'Tamper-evident sealing mechanism',
    'Sequential serial number',
    'Barcode availability',
    'Tear-off receipt',
    'Additional pockets',
  ],
};
