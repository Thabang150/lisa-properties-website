export interface ListingImage {
  publicId?: string;
  url: string;
  secureUrl: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
  resourceType?: string;
  isPrimary: boolean;
  position: number;
  altText?: string;
  provider: 'cloudinary' | 'local' | 'legacy';
}

export interface SignedUploadConfiguration {
  provider: 'cloudinary' | 'local';
  cloudName?: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder?: string;
  uploadUrl: string;
  maxImages: number;
  maxFileSizeBytes: number;
  acceptedTypes?: string[];
}

export interface RemovedImage {
  publicId?: string;
  url: string;
  secureUrl?: string;
  provider: 'cloudinary' | 'local' | 'legacy';
}
