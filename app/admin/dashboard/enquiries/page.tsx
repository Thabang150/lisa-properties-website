'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { useAuth } from '@/lib/authContext';
import { apiClient, Enquiry } from '@/lib/apiClient';
import { ENQUIRY_STATUSES } from '@/lib/enquiryOptions';

const formatDate = (value?: string | null) => value
  ? new Date(value).toLocaleDateString()
  : '—';

export default function EnquiriesPage() {
  const { token } = useAuth();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    new: 0,
    outstandingFollowUps: 0,
    converted: 0,
  });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [status, setStatus] = useState('');
  const [property, setProperty] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setError('');
    apiClient.getEnquiries({ page, limit: 20, status, property, search, sortBy: 'newest' }, token)
      .then((response) => {
        if (!active) return;
        setEnquiries(response.enquiries);
        setPages(response.pagination.pages);
        setSummary(response.summary);
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load enquiries.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, property, search, status, token]);

  const metrics = [
    { label: 'Total enquiries', value: summary.total },
    { label: 'New', value: summary.new },
    { label: 'Outstanding follow-ups', value: summary.outstandingFollowUps },
    { label: 'Converted', value: summary.converted },
  ];

  return (
    <ProtectedRoute>
      <div>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-charcoal">Enquiries</h1>
            <p className="mt-2 text-gray-600">Track property enquiries and follow-ups.</p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-2xl bg-white p-5 shadow">
              <p className="text-sm text-gray-600">{metric.label}</p>
              <p className="mt-1 text-3xl font-bold text-charcoal">{metric.value}</p>
            </div>
          ))}
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 rounded-2xl bg-white p-5 shadow md:grid-cols-3">
          <div>
            <label htmlFor="enquiry-search" className="mb-1 block text-sm font-medium text-gray-700">Search</label>
            <input
              id="enquiry-search"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              maxLength={100}
              placeholder="Name, phone, email or property"
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="enquiry-property" className="mb-1 block text-sm font-medium text-gray-700">Filter by property</label>
            <input
              id="enquiry-property"
              value={property}
              onChange={(event) => { setProperty(event.target.value); setPage(1); }}
              maxLength={100}
              placeholder="Property title or reference"
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="enquiry-status" className="mb-1 block text-sm font-medium text-gray-700">Filter by status</label>
            <select
              id="enquiry-status"
              value={status}
              onChange={(event) => { setStatus(event.target.value); setPage(1); }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">All statuses</option>
              {ENQUIRY_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
        </div>

        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
        <div className="overflow-x-auto rounded-2xl bg-white shadow">
          <table className="w-full min-w-[760px]">
            <thead className="bg-gray-100 text-left text-sm text-gray-700">
              <tr>
                <th className="px-5 py-4">Enquirer</th>
                <th className="px-5 py-4">Property</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Received</th>
                <th className="px-5 py-4">Follow-up</th>
                <th className="px-5 py-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-gray-500">Loading enquiries…</td></tr>
              ) : enquiries.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-gray-500">No enquiries found.</td></tr>
              ) : enquiries.map((enquiry) => (
                <tr key={enquiry._id} className="border-t border-gray-100">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-charcoal">{enquiry.name}</p>
                    <p className="text-sm text-gray-500">{enquiry.email}</p>
                    <p className="text-sm text-gray-500">{enquiry.phone}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-charcoal">{enquiry.propertyTitle}</p>
                    {enquiry.propertyReference && <p className="text-sm text-gray-500">Ref: {enquiry.propertyReference}</p>}
                  </td>
                  <td className="px-5 py-4 text-sm">{ENQUIRY_STATUSES.find((item) => item.value === enquiry.status)?.label || enquiry.status}</td>
                  <td className="px-5 py-4 text-sm">{formatDate(enquiry.createdAt)}</td>
                  <td className="px-5 py-4 text-sm">{formatDate(enquiry.followUpAt)}</td>
                  <td className="px-5 py-4">
                    <Link href={`/admin/dashboard/enquiries/${enquiry._id}`} className="font-semibold text-gold hover:underline">View enquiry</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1 || loading}
            className="rounded-lg bg-gray-200 px-4 py-2 disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">Page {page} of {pages}</span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(pages, current + 1))}
            disabled={page >= pages || loading}
            className="rounded-lg bg-gray-200 px-4 py-2 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </ProtectedRoute>
  );
}
