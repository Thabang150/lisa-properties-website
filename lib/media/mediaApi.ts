import { ListingImage, SignedUploadConfiguration } from './mediaTypes';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const getSignedUploadConfiguration = async (
  token: string,
  scopeId: string,
  listingId?: string
): Promise<SignedUploadConfiguration> => {
  const response = await fetch(`${API_URL}/uploads/signature`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ scopeId, listingId }),
  });
  if (!response.ok) throw new Error(`Unable to configure upload (${response.status})`);
  return response.json();
};

export const uploadToCloudinary = (
  file: File,
  configuration: SignedUploadConfiguration,
  onProgress: (progress: number) => void
): Promise<ListingImage> =>
  new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    if (configuration.apiKey) formData.append('api_key', configuration.apiKey);
    if (configuration.timestamp) formData.append('timestamp', String(configuration.timestamp));
    if (configuration.signature) formData.append('signature', configuration.signature);
    if (configuration.folder) formData.append('folder', configuration.folder);

    const request = new XMLHttpRequest();
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) {
        const asset = JSON.parse(request.responseText);
        resolve({
          publicId: asset.public_id,
          url: asset.url,
          secureUrl: asset.secure_url,
          width: asset.width,
          height: asset.height,
          format: asset.format,
          bytes: asset.bytes,
          resourceType: asset.resource_type || 'image',
          isPrimary: false,
          position: 0,
          provider: 'cloudinary',
        });
      } else {
        reject(new Error(request.responseText || `Upload failed (${request.status})`));
      }
    });
    request.addEventListener('error', () => reject(new Error('Network error during upload')));
    request.open('POST', configuration.uploadUrl);
    request.send(formData);
  });

export const uploadToLocal = (
  file: File,
  token: string,
  onProgress: (progress: number) => void
): Promise<ListingImage> =>
  new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('image', file);
    const request = new XMLHttpRequest();
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener('load', () => {
      if (request.status >= 200 && request.status < 300) {
        const asset = JSON.parse(request.responseText);
        const url = asset.url;
        const apiOrigin = API_URL.replace(/\/api\/?$/, '');
        resolve({
          url,
          secureUrl: `${apiOrigin}${url}`,
          isPrimary: false,
          position: 0,
          provider: 'local',
        });
      } else {
        reject(new Error(request.responseText || `Upload failed (${request.status})`));
      }
    });
    request.addEventListener('error', () => reject(new Error('Network error during upload')));
    request.open('POST', `${API_URL}/uploads/single`);
    request.setRequestHeader('Authorization', `Bearer ${token}`);
    request.send(formData);
  });
