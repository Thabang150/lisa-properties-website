'use client';
import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { useAuth } from '@/lib/authContext';
import { apiClient } from '@/lib/apiClient';
import Link from 'next/link';
import { LISTING_STATUSES, PROPERTY_TYPES } from '@/lib/propertyConfig';

export default function ListingsPage() {
  const { token } = useAuth();
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [listingCategory, setListingCategory] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [featured, setFeatured] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [actionError, setActionError] = useState('');
  const [savingId, setSavingId] = useState('');

  useEffect(() => {
    if (token) fetchListings();
  }, [page, status, search, listingCategory, propertyType, featured, token]);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const res = await apiClient.getListings(
        { page, status, search, listingCategory, propertyType, isFeatured: featured, limit: 20 },
        token || undefined
      );
      setListings(res.listings || []);
      setTotal(res.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch listings:', error);
      setActionError(error instanceof Error ? error.message : 'Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkStatusChange = async () => {
    if (!bulkStatus || selectedIds.length === 0) return;

    try {
      await apiClient.bulkUpdateStatus(selectedIds, bulkStatus, token!);
      setSelectedIds([]);
      setBulkStatus('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Bulk update failed');
      return;
    }
    fetchListings();
  };

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const updateFeatured = async (listing: any) => {
    setActionError('');
    setSavingId(listing._id);
    try {
      await apiClient.toggleFeatured(listing._id, !listing.isFeatured, token!);
      await fetchListings();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to update featured status');
    } finally {
      setSavingId('');
    }
  };

  const updateStatus = async (listing: any, nextStatus: string) => {
    setActionError('');
    setSavingId(listing._id);
    try {
      await apiClient.updateListing(listing._id, { status: nextStatus }, token!);
      await fetchListings();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to update listing status');
    } finally {
      setSavingId('');
    }
  };

  if (loading && listings.length === 0)
    return <div className="text-center py-8">Loading listings...</div>;

  return (
    <ProtectedRoute>
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-4xl font-bold text-charcoal">Listings</h1>
          <Link href="/admin/listings/create" className="bg-gold text-white px-6 py-2 rounded-lg font-semibold hover:bg-opacity-90">
            ➕ New Listing
          </Link>
        </div>

        {actionError && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</p>}

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Title, reference or location" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gold"
              >
                <option value="">All</option>
                {LISTING_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sale or rental</label>
              <select value={listingCategory} onChange={(e) => { setListingCategory(e.target.value); setPage(1); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                <option value="">All</option><option value="sale">For Sale</option><option value="rental">For Rent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Property type</label>
              <select value={propertyType} onChange={(e) => { setPropertyType(e.target.value); setPage(1); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                <option value="">All</option>{PROPERTY_TYPES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Featured</label>
              <select value={featured} onChange={(e) => { setFeatured(e.target.value); setPage(1); }} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                <option value="">All</option>
                <option value="true">Featured</option>
                <option value="false">Not featured</option>
              </select>
            </div>

            {selectedIds.length > 0 && (
              <div className="flex gap-2">
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gold"
                >
                  <option value="">Change status...</option>
                  {LISTING_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
                <button
                  onClick={handleBulkStatusChange}
                  disabled={!bulkStatus}
                  className="px-4 py-2 bg-gold text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Listings Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === listings.length && listings.length > 0}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? listings.map((l) => l._id) : [])
                    }
                  />
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Property</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Price</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Location</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Type</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Category</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Source</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => (
                <tr key={listing._id} className="border-t hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(listing._id)}
                      onChange={() => toggleSelection(listing._id)}
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-charcoal">{listing.title || listing.abbreviated || 'Untitled property'}</div>
                    <div className="text-xs text-gray-500">{listing.listingReference || listing.property24Id || 'No reference'}</div>
                    {listing.isFeatured && <span className="inline-block mt-1 text-xs font-semibold text-gold">★ Featured</span>}
                  </td>
                  <td className="px-6 py-4 font-semibold text-charcoal">{listing.price}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{listing.displayLocation || listing.location || 'Location not specified'}</td>
                  <td className="px-6 py-4 text-sm">{listing.propertyType || 'Not specified'}</td>
                  <td className="px-6 py-4 text-sm">{listing.listingCategory === 'rental' ? 'Rental' : listing.listingCategory === 'sale' ? 'Sale' : 'Not specified'}</td>
                  <td className="px-6 py-4">
                    <select value={listing.status || 'available'} disabled={savingId === listing._id} onChange={(e) => updateStatus(listing, e.target.value)} className="px-2 py-1 border border-gray-300 rounded-lg text-xs disabled:opacity-50">
                      {LISTING_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </td>
                  <td className="px-6 py-4 text-sm">{listing.source}</td>
                  <td className="px-6 py-4">
                    <div className="flex gap-3">
                      <Link href={`/admin/listings/${listing._id}`} className="text-gold hover:underline font-semibold">Edit</Link>
                      <button type="button" disabled={savingId === listing._id} onClick={() => updateFeatured(listing)} className="text-xs text-gray-700 hover:text-gold disabled:opacity-50">
                        {savingId === listing._id ? 'Saving…' : listing.isFeatured ? 'Unfeature' : 'Feature'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
          >
            Previous
          </button>
          <span className="px-4 py-2">{`Page ${page} of ${Math.ceil(total / 20)}`}</span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= Math.ceil(total / 20)}
            className="px-4 py-2 bg-gray-200 rounded-lg disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </ProtectedRoute>
  );
}
