'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/lib/ProtectedRoute';
import { useAuth } from '@/lib/authContext';
import { apiClient, Enquiry } from '@/lib/apiClient';
import { ENQUIRY_STATUSES } from '@/lib/enquiryOptions';

const toDateTimeInput = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function EnquiryDetailPage() {
  const { token } = useAuth();
  const params = useParams();
  const id = params.id as string;
  const [enquiry, setEnquiry] = useState<Enquiry | null>(null);
  const [status, setStatus] = useState<Enquiry['status']>('new');
  const [internalNotes, setInternalNotes] = useState('');
  const [followUpAt, setFollowUpAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!id || !token) return;
    let active = true;
    apiClient.getEnquiry(id, token)
      .then((data) => {
        if (!active) return;
        setEnquiry(data);
        setStatus(data.status);
        setInternalNotes(data.internalNotes || '');
        setFollowUpAt(toDateTimeInput(data.followUpAt));
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load enquiry.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, token]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || saving) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const updated = await apiClient.updateEnquiry(id, {
        status,
        internalNotes,
        followUpAt: followUpAt ? new Date(followUpAt).toISOString() : null,
      }, token);
      setEnquiry(updated);
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save enquiry changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <ProtectedRoute><p className="py-10 text-center text-gray-600">Loading enquiry…</p></ProtectedRoute>;
  }
  if (!enquiry) {
    return (
      <ProtectedRoute>
        <div className="space-y-4">
          <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error || 'Enquiry not found.'}</p>
          <Link href="/admin/dashboard/enquiries" className="font-semibold text-gold hover:underline">Back to enquiries</Link>
        </div>
      </ProtectedRoute>
    );
  }

  const linkedListingId = typeof enquiry.listing === 'string'
    ? enquiry.listing
    : enquiry.listing?._id;
  const phoneLink = enquiry.phone.replace(/[^\d+]/g, '');

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-4xl">
        <Link href="/admin/dashboard/enquiries" className="mb-5 inline-block font-semibold text-gold hover:underline">← Back to enquiries</Link>
        <h1 className="mb-6 text-3xl font-bold text-charcoal">Enquiry details</h1>

        {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
        {saved && <p role="status" className="mb-5 rounded-lg bg-green-50 p-4 text-green-700">Enquiry updated.</p>}

        <div className="mb-6 grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow">
            <h2 className="mb-4 text-xl font-bold text-charcoal">Contact</h2>
            <p className="font-semibold">{enquiry.name}</p>
            <p className="mt-1 text-gray-600">{enquiry.email}</p>
            <p className="text-gray-600">{enquiry.phone}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={`mailto:${encodeURIComponent(enquiry.email)}`} className="rounded-lg bg-charcoal px-4 py-2 text-sm font-semibold text-white hover:bg-gold">Email</a>
              <a href={`tel:${phoneLink}`} className="rounded-lg bg-charcoal px-4 py-2 text-sm font-semibold text-white hover:bg-gold">Call</a>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow">
            <h2 className="mb-4 text-xl font-bold text-charcoal">Property</h2>
            <p className="font-semibold text-charcoal">{enquiry.propertyTitle}</p>
            {enquiry.propertyReference && <p className="mt-1 text-sm text-gray-600">Ref: {enquiry.propertyReference}</p>}
            <p className="mt-3 text-sm text-gray-600">Source: {enquiry.source}</p>
            {linkedListingId && (
              <Link href={`/admin/listings/${linkedListingId}`} className="mt-4 inline-block font-semibold text-gold hover:underline">Open listing</Link>
            )}
          </section>
        </div>

        <section className="mb-6 rounded-2xl bg-white p-6 shadow">
          <h2 className="mb-3 text-xl font-bold text-charcoal">Enquirer message</h2>
          <p className="whitespace-pre-wrap text-gray-700">{enquiry.message}</p>
          <p className="mt-4 text-xs text-gray-500">Received {new Date(enquiry.createdAt).toLocaleString()}</p>
        </section>

        <form onSubmit={handleSave} className="space-y-5 rounded-2xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-charcoal">Lead management</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="enquiry-status" className="mb-2 block text-sm font-medium text-gray-700">Status</label>
              <select id="enquiry-status" value={status} onChange={(event) => setStatus(event.target.value as Enquiry['status'])} className="w-full rounded-lg border border-gray-300 px-4 py-3">
                {ENQUIRY_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="follow-up" className="mb-2 block text-sm font-medium text-gray-700">Follow-up date</label>
              <input id="follow-up" type="datetime-local" value={followUpAt} onChange={(event) => setFollowUpAt(event.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3" />
            </div>
          </div>
          <div>
            <label htmlFor="internal-notes" className="mb-2 block text-sm font-medium text-gray-700">Internal notes <span className="font-normal text-gray-500">(visible to admins only)</span></label>
            <textarea id="internal-notes" rows={6} maxLength={5000} value={internalNotes} onChange={(event) => setInternalNotes(event.target.value)} className="w-full rounded-lg border border-gray-300 px-4 py-3" />
          </div>
          <button type="submit" disabled={saving} className="rounded-lg bg-gold px-6 py-3 font-semibold text-white hover:bg-opacity-90 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      </div>
    </ProtectedRoute>
  );
}
