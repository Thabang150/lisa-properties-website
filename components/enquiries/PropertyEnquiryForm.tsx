'use client';

import { useRef, useState } from 'react';
import { apiClient } from '@/lib/apiClient';

interface PropertyEnquiryFormProps {
  listingId: string;
  propertyTitle: string;
  propertyReference?: string;
}

const initialForm = { name: '', phone: '', email: '', message: '' };
const inputClass = 'w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold';

export default function PropertyEnquiryForm({
  listingId,
  propertyTitle,
  propertyReference,
}: PropertyEnquiryFormProps) {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const submitting = useRef(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || submitted) return;

    submitting.current = true;
    setLoading(true);
    setError('');
    const website = String(new FormData(event.currentTarget).get('website') || '');
    try {
      await apiClient.submitEnquiry({ ...form, listingId, website });
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error
        ? submitError.message
        : 'Your enquiry could not be sent. Please try again.');
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <section id="property-enquiry" className="rounded-2xl bg-white p-6 shadow-lg md:p-8">
      <h2 className="mb-2 text-2xl font-bold text-charcoal">Enquire about this property</h2>
      <p className="mb-6 text-sm text-gray-600">
        {propertyTitle}{propertyReference ? ` · Ref: ${propertyReference}` : ''}
      </p>
      {submitted ? (
        <p role="status" className="rounded-lg bg-green-50 p-4 font-medium text-green-700">
          Thank you. Your enquiry has been sent to our team.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
            <label htmlFor={`website-${listingId}`}>Leave this field empty</label>
            <input id={`website-${listingId}`} name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <div>
            <label htmlFor={`enquiry-name-${listingId}`} className="mb-1 block text-sm font-medium text-gray-700">Full name</label>
            <input
              id={`enquiry-name-${listingId}`}
              autoComplete="name"
              maxLength={100}
              minLength={2}
              required
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              className={inputClass}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`enquiry-phone-${listingId}`} className="mb-1 block text-sm font-medium text-gray-700">Phone number</label>
              <input
                id={`enquiry-phone-${listingId}`}
                type="tel"
                autoComplete="tel"
                maxLength={30}
                required
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor={`enquiry-email-${listingId}`} className="mb-1 block text-sm font-medium text-gray-700">Email address</label>
              <input
                id={`enquiry-email-${listingId}`}
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor={`enquiry-message-${listingId}`} className="mb-1 block text-sm font-medium text-gray-700">Message</label>
            <textarea
              id={`enquiry-message-${listingId}`}
              rows={5}
              minLength={10}
              maxLength={5000}
              required
              value={form.message}
              onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
              className={inputClass}
              placeholder="Tell us what you would like to know about this property."
            />
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading || submitted}
            className="w-full rounded-full bg-gold px-6 py-3 font-semibold text-white transition hover:bg-opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Sending enquiry…' : 'Send enquiry'}
          </button>
        </form>
      )}
    </section>
  );
}
