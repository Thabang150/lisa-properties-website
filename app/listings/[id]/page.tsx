'use client';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, use } from 'react';
import {
  apiClient,
  formatListingPrice,
  getListingImageUrl,
  getListingLocation,
  getListingTitle,
  Listing,
} from '@/lib/apiClient';
import PropertyEnquiryForm from '@/components/enquiries/PropertyEnquiryForm';
import { createWhatsAppEnquiryUrl } from '@/lib/whatsapp.mjs';

const getSafeExternalListingUrl = (value?: string) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

export default function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [listing, setListing] = useState<Listing | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient.getPublicListingById(id)
      .then((data) => {
        if (active) setListing(data);
      })
      .catch(() => {
        if (active) setError('This property could not be found or is no longer available.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-600">Loading property...</div>;
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gray-50 px-4 text-center">
        <p className="text-gray-700">{error || 'This property could not be found.'}</p>
        <Link href="/listings" className="text-gold hover:underline">Back to Listings</Link>
      </div>
    );
  }

  const images = listing.galleryImgs?.length
    ? listing.galleryImgs
    : listing.mainImage
      ? [listing.mainImage]
      : ['/assets/hero-1.webp'];
  const title = getListingTitle(listing);
  const reference = listing.listingReference || listing.property24Id;
  const externalListingUrl = getSafeExternalListingUrl(listing.property24Url);
  const whatsAppUrl = createWhatsAppEnquiryUrl({ title, reference });

  const nextImage = () => setCurrentImageIndex((prev) => prev === images.length - 1 ? 0 : prev + 1);
  const prevImage = () => setCurrentImageIndex((prev) => prev === 0 ? images.length - 1 : prev - 1);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link href="/listings" className="inline-flex items-center text-gold hover:text-charcoal transition-colors mb-8">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back to Listings
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="relative h-96 lg:h-[600px] rounded-2xl overflow-hidden shadow-2xl mb-4">
              <Image
                src={getListingImageUrl(images[currentImageIndex], { width: 1200, height: 800 })}
                alt={`${title} image ${currentImageIndex + 1}`}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              {images.length > 1 && (
                <>
                  <button onClick={prevImage} className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-charcoal p-3 rounded-full transition-all hover:scale-110">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                  </button>
                  <button onClick={nextImage} className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-charcoal p-3 rounded-full transition-all hover:scale-110">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                  </button>
                </>
              )}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-charcoal/80 text-white px-4 py-2 rounded-full text-sm">{currentImageIndex + 1} / {images.length}</div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {images.map((img, index) => (
                <button key={index} onClick={() => setCurrentImageIndex(index)} className={`relative h-20 rounded-lg overflow-hidden ${index === currentImageIndex ? 'ring-4 ring-gold' : 'opacity-60 hover:opacity-100'} transition-all`}>
                  <Image src={getListingImageUrl(img)} alt={`Thumbnail ${index + 1}`} fill className="object-cover" sizes="150px" />
                </button>
              ))}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600 font-medium">{listing.propertyType || 'Property'}</span>
                <span className="text-sm text-gray-500">Ref: {listing.listingReference || listing.property24Id || 'Not specified'}</span>
              </div>
              <p className="mb-1 text-sm font-medium text-gold">
                {listing.listingCategory === 'rental' ? 'For Rent' : listing.listingCategory === 'sale' ? 'For Sale' : ''}
              </p>
              <h1 className="text-3xl md:text-4xl font-bold text-charcoal mb-2">{title}</h1>
              <p className="text-gold text-2xl font-bold mb-2">{formatListingPrice(listing)}</p>
              <p className="text-gray-600 mb-4">{getListingLocation(listing)}</p>
              <p className="text-gray-700 text-lg leading-relaxed">{listing.fullDescription || listing.abbreviated || ''}</p>
            </div>
            <div className="border-t border-b border-gray-200 py-6">
              <div className="grid grid-cols-2 gap-6">
                {[
                  { label: 'Bedrooms', value: listing.bedrooms === undefined ? 'Not specified' : `🛏️ ${listing.bedrooms}` },
                  { label: 'Bathrooms', value: listing.bathrooms === undefined ? 'Not specified' : `🚿 ${listing.bathrooms}` },
                  { label: 'Parking', value: listing.parkingSpaces === undefined ? 'Not specified' : `🚗 ${listing.parkingSpaces}` },
                  { label: 'Erf Size', value: listing.erfSize || 'Not specified' },
                  { label: 'Building Size', value: listing.buildingSize || 'Not specified' },
                ].map(item => (
                  <div key={item.label}>
                    <p className="text-gray-600 text-sm mb-1">{item.label}</p>
                    <p className="text-2xl font-bold text-charcoal">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-lg">
              <h3 className="text-xl font-bold text-charcoal mb-4">Property Details</h3>
              <div className="space-y-3 text-gray-700">
                {[
                  { label: 'Location', value: getListingLocation(listing) },
                  { label: 'Province', value: listing.province || 'Not specified' },
                  { label: 'City', value: listing.city || 'Not specified' },
                  { label: 'Suburb', value: listing.suburb || 'Not specified' },
                  { label: 'Street address', value: listing.streetAddress || 'Not specified' },
                  { label: 'Zoning', value: listing.zoning || 'Not specified' },
                  { label: 'Property Type', value: listing.propertyType || 'Not specified' },
                  { label: 'Listed Date', value: listing.listingDate ? new Date(listing.listingDate).toLocaleDateString() : 'Not specified' },
                ].map(item => (
                  <div key={item.label} className="flex justify-between">
                    <span className="font-medium">{item.label}:</span>
                    <span>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
            {externalListingUrl && (
              <p className="-mt-3 text-right">
                <a
                  href={externalListingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-gray-500 underline underline-offset-2 hover:text-gray-700"
                >
                  Additional listing details
                </a>
              </p>
            )}
            {listing.features?.length ? (
              <div className="bg-white p-6 rounded-2xl shadow-lg">
                <h3 className="text-xl font-bold text-charcoal mb-4">Features & Amenities</h3>
                <div className="grid grid-cols-2 gap-3">
                  {listing.features.map((feature) => (
                    <span key={feature} className="text-sm text-gray-700 border-l-2 border-gold pl-3">{feature}</span>
                  ))}
                </div>
              </div>
            ) : null}
            <PropertyEnquiryForm
              listingId={listing._id}
              propertyTitle={title}
              propertyReference={reference}
            />
            <div className="space-y-4">
              <a href={whatsAppUrl} target="_blank" rel="noopener noreferrer" className="block w-full text-center bg-green-600 text-white py-4 rounded-full text-lg font-semibold transition-colors hover:bg-green-700">Enquire on WhatsApp</a>
              <a href="tel:+27840127473" className="block w-full text-center bg-charcoal text-white py-4 rounded-full text-lg font-semibold hover:bg-gold transition-all duration-300">Call +27 84 012 7473</a>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
