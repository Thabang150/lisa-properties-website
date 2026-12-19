const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export interface Listing {
  _id: string;
  property24Id?: string;
  property24Url?: string;
  price: string;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  erfSize?: string;
  zoning?: string;
  propertyType: string;
  abbreviated?: string;
  fullDescription?: string;
  location?: string;
  galleryImgs?: string[];
  mainImage?: string;
  status: string;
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
  getListings: async (params?: Record<string, string | number>): Promise<ListingsResponse> => {
    const query = new URLSearchParams(
      Object.entries(params || {}).map(([key, value]) => [key, String(value)])
    ).toString();
    const res = await fetch(`${API_URL}/listings?${query}`);
    if (!res.ok) throw new Error(`Failed to load listings (${res.status})`);
    return res.json();
  },

  getListingById: async (id: string): Promise<Listing> => {
    const res = await fetch(`${API_URL}/listings/${id}`);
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

  createListing: async (data: any, token: string) => {
    const res = await fetch(`${API_URL}/listings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return res.json();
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
    return res.json();
  },

  deleteListing: async (id: string, token: string) => {
    const res = await fetch(`${API_URL}/listings/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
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
    return res.json();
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
    return res.json();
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
    return res.json();
  },
};
