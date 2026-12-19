const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export interface Listing {
  _id: string;
  property24Id?: string;
  property24Url?: string;
  title?: string;
  listingReference?: string;
  listingCategory?: 'sale' | 'rental';
  price?: string;
  numericPrice?: number;
  currency?: string;
  priceQualifier?: string;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  erfSize?: string;
  zoning?: string;
  province?: string;
  city?: string;
  suburb?: string;
  streetAddress?: string;
  displayLocation?: string;
  buildingSize?: string;
  features?: string[];
  propertyType?: string;
  abbreviated?: string;
  fullDescription?: string;
  location?: string;
  galleryImgs?: string[];
  mainImage?: string;
  status?: string;
  listingDate?: string;
  isFeatured?: boolean;
  images?: ListingImage[];
}

export interface ListingImage {
  publicId?: string;
  url?: string;
  secureUrl?: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
  resourceType?: string;
  isPrimary?: boolean;
  position?: number;
  altText?: string;
  provider?: 'cloudinary' | 'local' | 'legacy';
}

export interface Enquiry {
  _id: string;
  listing: string | {
    _id: string;
    title?: string;
    listingReference?: string;
    status?: string;
  };
  propertyReference?: string;
  propertyTitle: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  source: 'website' | 'whatsapp' | 'other';
  status: 'new' | 'contacted' | 'viewing_scheduled' | 'converted' | 'unsuccessful';
  internalNotes: string;
  followUpAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface EnquiriesResponse {
  enquiries: Enquiry[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  summary: {
    total: number;
    new: number;
    outstandingFollowUps: number;
    converted: number;
  };
}

interface ListingsResponse {
  listings: Listing[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export const getListingImageUrl = (
  imageUrl?: string,
  options: { width?: number; height?: number } = {}
) => {
  if (!imageUrl) return '/assets/hero-1.webp';

  if (imageUrl.startsWith('/uploads/')) {
    return `${API_URL.replace(/\/api\/?$/, '')}${imageUrl}`;
  }

  if (imageUrl.includes('/image/upload/')) {
    const transformations = [];
    if (options.width) transformations.push(`w_${options.width}`);
    if (options.height) transformations.push(`h_${options.height}`);
    if (options.width || options.height) transformations.push('c_fill');
    transformations.push('f_auto', 'q_auto');
    return imageUrl.replace('/image/upload/', `/image/upload/${transformations.join(',')}/`);
  }

  return imageUrl;
};

export const getListingLocation = (listing: Pick<Listing,
  'displayLocation' | 'suburb' | 'city' | 'province' | 'location'
>) => listing.displayLocation ||
  [listing.suburb, listing.city, listing.province].filter(Boolean).join(', ') ||
  listing.location ||
  'Location not specified';

export const getListingTitle = (listing: Pick<Listing,
  'title' | 'abbreviated' | 'propertyType'
>) => listing.title || listing.abbreviated || listing.propertyType || 'Property';

export const formatListingPrice = (listing: Pick<Listing,
  'price' | 'numericPrice' | 'currency' | 'priceQualifier'
>) => {
  let displayPrice = listing.price?.trim() || '';
  const amount = listing.numericPrice;
  if (!displayPrice && typeof amount === 'number' && Number.isFinite(amount)) {
    if (listing.currency) {
      try {
        displayPrice = new Intl.NumberFormat('en-ZA', {
          style: 'currency',
          currency: listing.currency,
          maximumFractionDigits: 0,
        }).format(amount);
      } catch {
        displayPrice = new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 0 }).format(amount);
      }
    } else {
      displayPrice = new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 0 }).format(amount);
    }
  }
  if (!displayPrice) return 'Price not specified';
  const qualifier = listing.priceQualifier?.trim();
  return qualifier && !displayPrice.toLowerCase().includes(qualifier.toLowerCase())
    ? `${displayPrice} · ${qualifier}`
    : displayPrice;
};

const parseApiResponse = async (response: Response) => {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data.error === 'string'
      ? data.error
      : data.error?.message || data.message || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
};

export const apiClient = {
  // Auth
  register: async (email: string, password: string, name: string, registrationKey: string) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, registrationKey }),
    });
    return res.json();
  },

  login: async (email: string, password: string) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return res.json();
  },

  getProfile: async (token: string) => {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  // Listings
  getListings: async (
    params?: Record<string, string | number>,
    token?: string
  ): Promise<ListingsResponse> => {
    const query = new URLSearchParams(
      Object.entries(params || {})
        .filter(([, value]) => value !== '' && value !== undefined)
        .map(([key, value]) => [key, String(value)])
    ).toString();
    const res = await fetch(`${API_URL}/listings?${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new Error(`Failed to load listings (${res.status})`);
    return res.json();
  },

  getListingById: async (id: string, token?: string): Promise<Listing> => {
    const res = await fetch(`${API_URL}/listings/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new Error(`Failed to load listing (${res.status})`);
    return res.json();
  },

  getPublicListings: async (params?: Record<string, string | number>): Promise<ListingsResponse> => {
    return apiClient.getListings({ ...(params || {}), visibility: 'public' });
  },

  getPublicListingById: async (id: string): Promise<Listing> => {
    const res = await fetch(`${API_URL}/listings/public/${id}`);
    if (!res.ok) throw new Error(`Failed to load listing (${res.status})`);
    return res.json();
  },

  submitEnquiry: async (data: {
    listingId: string;
    name: string;
    phone: string;
    email: string;
    message: string;
    website?: string;
  }) => {
    const res = await fetch(`${API_URL}/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return parseApiResponse(res);
  },

  getEnquiries: async (
    params: Record<string, string | number>,
    token: string
  ): Promise<EnquiriesResponse> => {
    const query = new URLSearchParams(
      Object.entries(params)
        .filter(([, value]) => value !== '')
        .map(([key, value]) => [key, String(value)])
    ).toString();
    const res = await fetch(`${API_URL}/enquiries?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseApiResponse(res);
  },

  getEnquiry: async (id: string, token: string): Promise<Enquiry> => {
    const res = await fetch(`${API_URL}/enquiries/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseApiResponse(res);
  },

  updateEnquiry: async (
    id: string,
    data: Partial<Pick<Enquiry, 'status' | 'internalNotes' | 'followUpAt'>>,
    token: string
  ): Promise<Enquiry> => {
    const res = await fetch(`${API_URL}/enquiries/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return parseApiResponse(res);
  },

  createListing: async (data: any, token: string) => {
    const res = await fetch(`${API_URL}/listings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return parseApiResponse(res);
  },

  updateListing: async (id: string, data: any, token: string) => {
    const res = await fetch(`${API_URL}/listings/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return parseApiResponse(res);
  },

  deleteListing: async (id: string, token: string) => {
    const res = await fetch(`${API_URL}/listings/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseApiResponse(res);
  },

  bulkUpdateStatus: async (ids: string[], status: string, token: string) => {
    const res = await fetch(`${API_URL}/listings/bulk/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ids, status }),
    });
    return parseApiResponse(res);
  },

  toggleFeatured: async (id: string, isFeatured: boolean, token: string) => {
    const res = await fetch(`${API_URL}/listings/${id}/featured`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isFeatured }),
    });
    return parseApiResponse(res);
  },

  // Sync
  triggerSync: async (token: string) => {
    const res = await fetch(`${API_URL}/sync/sync`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  getSyncLogs: async (params?: any) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_URL}/sync/logs?${query}`);
    return res.json();
  },

  getLatestSyncLog: async () => {
    const res = await fetch(`${API_URL}/sync/logs/latest`);
    return res.json();
  },

  // CSV
  getCSVTemplate: async () => {
    return `${API_URL}/csv/template`;
  },

  importCSV: async (file: File, token: string) => {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_URL}/csv/import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return parseApiResponse(res);
  },
};
