export const PROPERTY_TYPES = [
  'House',
  'Apartment',
  'Townhouse',
  'Land',
  'Commercial',
  'Farm',
  'Other',
] as const;

export const LISTING_STATUSES = [
  { value: 'available', label: 'Available' },
  { value: 'on-show', label: 'On Show' },
  { value: 'sold', label: 'Sold' },
  { value: 'rented', label: 'Rented' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'pending', label: 'Pending' },
] as const;

export const LISTING_CATEGORIES = [
  { value: 'sale', label: 'For Sale' },
  { value: 'rental', label: 'For Rent' },
] as const;

export const PROPERTY_FEATURE_GROUPS = {
  indoor: ['Air Conditioning', 'Fibre', 'Study'],
  outdoor: ['Garden', 'Pool', 'Borehole'],
  general: ['Garage', 'Covered Parking', 'Security', 'Electric Fence', 'Pet Friendly', 'Staff Accommodation'],
} as const;

export const PROPERTY_FEATURES = [
  ...PROPERTY_FEATURE_GROUPS.indoor,
  ...PROPERTY_FEATURE_GROUPS.outdoor,
  ...PROPERTY_FEATURE_GROUPS.general,
] as const;

export const CURRENCIES = ['ZAR', 'USD', 'EUR', 'GBP'] as const;

export const formatCurrencyAmount = (value: string | number, currency: string) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return '';
  if (!currency) return new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 0 }).format(amount);
  try {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 0 }).format(amount);
  }
};
