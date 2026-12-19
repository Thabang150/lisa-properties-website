'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { useAuth } from '@/lib/authContext';
import { apiClient } from '@/lib/apiClient';
import ListingForm from '@/components/listings/ListingForm';
import { ListingImage, RemovedImage } from '@/lib/media/mediaTypes';

export default function CreateListingPage() {
  const { token } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [images, setImages] = useState<ListingImage[]>([]);
  const [removedImages, setRemovedImages] = useState<RemovedImage[]>([]);
  const [pendingImages, setPendingImages] = useState(false);
  const [scopeId] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const [formData, setFormData] = useState<any>({
    title: '',
    listingReference: '',
    listingCategory: 'sale',
    propertyType: 'House',
    status: 'available',
    isFeatured: false,
    numericPrice: '',
    currency: 'ZAR',
    price: '',
    priceQualifier: '',
    province: '',
    city: '',
    suburb: '',
    streetAddress: '',
    displayLocation: '',
    bedrooms: '',
    bathrooms: '',
    parkingSpaces: '',
    erfSize: '',
    buildingSize: '',
    features: [],
    abbreviated: '',
    fullDescription: '',
  });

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
    if (images.length === 0) {
      setError('Please upload at least one image');
      return;
    }
    if (pendingImages) {
      setError('Please finish uploading or remove pending images');
      return;
    }
    setLoading(true);
    try {
      const primary = images.find((image) => image.isPrimary) || images[0];
      await apiClient.createListing({
        ...formData,
        location: formData.displayLocation || [formData.suburb, formData.city, formData.province].filter(Boolean).join(', '),
        bedrooms: formData.bedrooms === '' ? undefined : Number(formData.bedrooms),
        bathrooms: formData.bathrooms === '' ? undefined : Number(formData.bathrooms),
        parkingSpaces: formData.parkingSpaces === '' ? undefined : Number(formData.parkingSpaces),
        numericPrice: Number(formData.numericPrice),
        images,
        galleryImgs: images.map((image) => image.secureUrl || image.url),
        mainImage: primary?.secureUrl || primary?.url,
      }, token!);
      router.push('/admin/listings');
    } catch (err: any) {
      setError(err.message || 'Failed to create listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div>
        <h1 className="text-4xl font-bold text-charcoal mb-6">Create New Listing</h1>
        <ListingForm
          formData={formData}
          onChange={handleChange}
          images={images}
          onImagesChange={setImages}
          onRemovedImagesChange={setRemovedImages}
          onPendingChange={setPendingImages}
          token={token!}
          scopeId={scopeId}
          error={error}
          loading={loading || pendingImages}
          requireTitle
          requireNumericPrice
          submitLabel="Create Listing"
          onSubmit={handleSubmit}
          onCancel={() => router.back()}
        />
      </div>
    </ProtectedRoute>
  );
}
