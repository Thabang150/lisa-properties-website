'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { useAuth } from '@/lib/authContext';
import { apiClient } from '@/lib/apiClient';
import ListingForm from '@/components/listings/ListingForm';
import { ListingImage, RemovedImage } from '@/lib/media/mediaTypes';

export default function EditListingPage() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<any>(null);
  const [images, setImages] = useState<ListingImage[]>([]);
  const [removedImages, setRemovedImages] = useState<RemovedImage[]>([]);
  const [pendingImages, setPendingImages] = useState(false);

  useEffect(() => {
    if (!id || !token) return;
    apiClient.getListingById(id, token)
      .then((data: any) => {
        setFormData({
          ...data,
          listingCategory: data.listingCategory || '',
          propertyType: data.propertyType || '',
          currency: data.currency || (/R\s*[\d,.]/i.test(data.price || '') ? 'ZAR' : ''),
          features: Array.isArray(data.features) ? data.features : [],
          displayLocation: data.displayLocation || data.location || '',
        });
        if (Array.isArray(data.images) && data.images.length) {
          setImages([...data.images].sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0)).map((image: any, position: number) => ({
            publicId: image.publicId,
            url: image.url || image.secureUrl || '',
            secureUrl: image.secureUrl || image.url || '',
            width: image.width,
            height: image.height,
            format: image.format,
            bytes: image.bytes,
            resourceType: image.resourceType,
            isPrimary: Boolean(image.isPrimary),
            position,
            altText: image.altText,
            provider: image.provider || 'legacy',
          })));
        } else {
          const legacyUrls = data.galleryImgs?.length ? data.galleryImgs : data.mainImage ? [data.mainImage] : [];
          setImages(legacyUrls.map((url: string, position: number) => ({
            url,
            secureUrl: url,
            isPrimary: position === 0,
            position,
            provider: url.startsWith('/uploads/') ? 'local' : 'legacy',
          })));
        }
      })
      .catch(() => setError('Failed to load listing'))
      .finally(() => setLoading(false));
  }, [id, token]);

  const handleChange = (name: string, value: any) => {
    setFormData((previous: any) => ({
      ...previous,
      [name]: value,
      ...(name === 'displayLocation' ? { location: value } : {}),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const primary = images.find((image) => image.isPrimary) || images[0];
      await apiClient.updateListing(id, {
        ...formData,
        location: formData.displayLocation || [formData.suburb, formData.city, formData.province].filter(Boolean).join(', ') || formData.location,
        numericPrice: formData.numericPrice === '' || formData.numericPrice == null
          ? undefined
          : Number(formData.numericPrice),
        bedrooms: formData.bedrooms === '' ? undefined : Number(formData.bedrooms),
        bathrooms: formData.bathrooms === '' ? undefined : Number(formData.bathrooms),
        parkingSpaces: formData.parkingSpaces === '' ? undefined : Number(formData.parkingSpaces),
        images,
        removedImages,
        galleryImgs: images.map((image) => image.secureUrl || image.url),
        mainImage: primary?.secureUrl || primary?.url,
      }, token!);
      router.push('/admin/listings');
    } catch (err: any) {
      setError(err.message || 'Failed to update listing');
    } finally {
      setLoading(false);
    }
  };

  if (!formData && loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <ProtectedRoute>
      <div>
        <h1 className="text-4xl font-bold text-charcoal mb-6">Edit Listing</h1>
        {formData && (
          <ListingForm
            formData={formData}
            onChange={handleChange}
            images={images}
            onImagesChange={setImages}
            onRemovedImagesChange={setRemovedImages}
            onPendingChange={setPendingImages}
            token={token!}
            scopeId={id}
            listingId={id}
            error={error}
            loading={loading || pendingImages}
            requireTitle={false}
            requireNumericPrice={false}
            submitLabel="Save Changes"
            onSubmit={handleSubmit}
            onCancel={() => router.back()}
          />
        )}
      </div>
    </ProtectedRoute>
  );
}
