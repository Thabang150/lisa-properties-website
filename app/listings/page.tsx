'use client';
import { motion } from 'framer-motion';
import PropertyCard from '@/components/PropertyCard';
import { useEffect, useState } from 'react';
import { apiClient, Listing } from '@/lib/apiClient';
import { LISTING_CATEGORIES, PROPERTY_TYPES } from '@/lib/propertyConfig';

export default function ListingsPage() {
  const [sortBy, setSortBy] = useState('date');
  const [filterBedrooms, setFilterBedrooms] = useState('all');
  const [listingCategory, setListingCategory] = useState('all');
  const [propertyType, setPropertyType] = useState('all');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params: Record<string, string | number> = { page, limit: 12, sortBy };
    if (filterBedrooms !== 'all') params.bedrooms = filterBedrooms;
    if (listingCategory !== 'all') params.listingCategory = listingCategory;
    if (propertyType !== 'all') params.propertyType = propertyType;
    apiClient.getPublicListings(params)
      .then((response) => {
        if (!active) return;
        setListings(response.listings);
        setPages(response.pagination.pages);
        setTotal(response.pagination.total);
      })
      .catch(() => {
        if (active) setError('We could not load property listings. Please try again later.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterBedrooms, listingCategory, page, propertyType, sortBy]);

  const updateFilter = (update: () => void) => {
    update();
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-charcoal text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl md:text-5xl font-bold mb-4">Property Listings</motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-xl text-gray-300">Browse our selection of properties in Johannesburg South</motion.p>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div className="flex items-center gap-4">
            <label htmlFor="bedrooms" className="text-gray-700 font-medium">Bedrooms:</label>
            <select id="bedrooms" value={filterBedrooms} onChange={(e) => updateFilter(() => setFilterBedrooms(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gold">
              <option value="all">All</option>
              {['2', '3', '4', '5'].map(num => <option key={num} value={num}>{num} Bedrooms</option>)}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <label htmlFor="category" className="text-gray-700 font-medium">Listing:</label>
            <select id="category" value={listingCategory} onChange={(e) => updateFilter(() => setListingCategory(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gold">
              <option value="all">All</option>
              {LISTING_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <label htmlFor="property-type" className="text-gray-700 font-medium">Type:</label>
            <select id="property-type" value={propertyType} onChange={(e) => updateFilter(() => setPropertyType(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-lg">
              <option value="all">All types</option>
              {PROPERTY_TYPES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <label htmlFor="sort" className="text-gray-700 font-medium">Sort by:</label>
            <select id="sort" value={sortBy} onChange={(e) => updateFilter(() => setSortBy(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gold">
              <option value="date">Date Listed</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {loading ? (
            <p className="col-span-full text-center text-gray-600">Loading listings...</p>
          ) : error ? (
            <p className="col-span-full text-center text-red-600">{error}</p>
          ) : listings.length === 0 ? (
            <p className="col-span-full text-center text-gray-600">No properties match your filters.</p>
          ) : listings.map((listing, index) => (
            <motion.div key={listing._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
              <PropertyCard listing={listing} />
            </motion.div>
          ))}
        </div>
        {!loading && total > 0 && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="rounded-lg bg-gray-200 px-4 py-2 disabled:opacity-50">Previous</button>
            <span className="text-sm text-gray-600">Page {page} of {pages} · {total} properties</span>
            <button type="button" onClick={() => setPage((current) => Math.min(pages, current + 1))} disabled={page >= pages} className="rounded-lg bg-gray-200 px-4 py-2 disabled:opacity-50">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
