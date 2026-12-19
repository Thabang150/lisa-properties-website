'use client';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import {
  formatListingPrice,
  getListingImageUrl,
  getListingLocation,
  getListingTitle,
  Listing,
} from '@/lib/apiClient';

export default function PropertyCard({ listing, priority = false }: { listing: Listing; priority?: boolean }) {
  const image = listing.mainImage || listing.galleryImgs?.[0];
  const title = getListingTitle(listing);

  return (
    <motion.div whileHover={{ y: -8, scale: 1.02 }} transition={{ duration: 0.3 }} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow duration-300">
      <div className="relative h-64 w-full">
        <Image
          src={getListingImageUrl(image, { width: 420, height: 280 })}
          alt={title}
          fill
          priority={priority}
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        {listing.isFeatured && <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-bold text-gold">Featured</span>}
        <div className="absolute top-4 right-4 bg-gold text-white px-4 py-2 rounded-full font-bold">{formatListingPrice(listing)}</div>
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-gray-600 font-medium">{listing.propertyType || 'Property'}</span>
          <span className="text-xs text-gray-500">{listing.listingCategory === 'rental' ? 'For Rent' : listing.listingCategory === 'sale' ? 'For Sale' : ''}</span>
        </div>
        <h3 className="text-lg font-bold text-charcoal mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-2">{getListingLocation(listing)}</p>
        <p className="text-gray-700 mb-4 line-clamp-2">{listing.fullDescription || listing.abbreviated || ''}</p>
        <div className="flex items-center justify-between text-sm text-gray-600 mb-6">
          <div className="flex items-center space-x-4">
            <span>🛏️ {listing.bedrooms ?? '—'}</span>
            <span>🚿 {listing.bathrooms ?? '—'}</span>
            <span>🚗 {listing.parkingSpaces ?? '—'}</span>
          </div>
        </div>
        <Link href={`/listings/${listing._id}`} className="block w-full text-center bg-charcoal text-white py-3 rounded-full hover:bg-gold transition-all duration-300 font-medium">View Details</Link>
        {listing.property24Url && (
          <a href={listing.property24Url} target="_blank" rel="noopener noreferrer" className="block w-full text-center text-sm text-gray-600 mt-3 hover:text-gold">View on Property24</a>
        )}
      </div>
    </motion.div>
  );
}
