'use client';

import PropertyImageManager from '@/components/media/PropertyImageManager';
import { ListingImage, RemovedImage } from '@/lib/media/mediaTypes';
import {
  CURRENCIES,
  formatCurrencyAmount,
  LISTING_CATEGORIES,
  LISTING_STATUSES,
  PROPERTY_FEATURE_GROUPS,
  PROPERTY_TYPES,
} from '@/lib/propertyConfig';

export type ListingFormData = Record<string, any>;

interface ListingFormProps {
  formData: ListingFormData;
  onChange: (name: string, value: any) => void;
  images: ListingImage[];
  onImagesChange: (images: ListingImage[]) => void;
  onRemovedImagesChange: (images: RemovedImage[]) => void;
  onPendingChange: (pending: boolean) => void;
  token: string;
  scopeId: string;
  listingId?: string;
  error?: string;
  loading?: boolean;
  requireTitle?: boolean;
  requireNumericPrice?: boolean;
  submitLabel: string;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
}

const fieldClass = 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gold';
const labelClass = 'block text-sm font-medium text-gray-700 mb-2';

export default function ListingForm({
  formData,
  onChange,
  images,
  onImagesChange,
  onRemovedImagesChange,
  onPendingChange,
  token,
  scopeId,
  listingId,
  error,
  loading,
  requireTitle = false,
  requireNumericPrice = false,
  submitLabel,
  onSubmit,
  onCancel,
}: ListingFormProps) {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    onChange(event.target.name, event.target.value);
  };

  const toggleFeature = (feature: string) => {
    const current = Array.isArray(formData.features) ? formData.features : [];
    onChange('features', current.includes(feature)
      ? current.filter((item: string) => item !== feature)
      : [...current, feature]);
  };
  const generatedPrice = formatCurrencyAmount(formData.numericPrice, formData.currency || '');
  const displayPrice = generatedPrice || formData.price || '';

  return (
    <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-lg p-6 md:p-8 max-w-5xl">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">{error}</div>}

      <section className="mb-8">
        <h2 className="text-lg font-bold text-charcoal border-b pb-3 mb-5">1. Property Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label className={labelClass}>Property title {requireTitle && <span className="text-red-600">*</span>}</label>
            <input name="title" value={formData.title || ''} onChange={handleChange} className={fieldClass} placeholder="e.g. Modern family home in Mondeor" required={requireTitle} />
          </div>
          <div>
            <label className={labelClass}>Listing reference</label>
            <input name="listingReference" value={formData.listingReference || ''} onChange={handleChange} className={fieldClass} placeholder="Optional unique reference" />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>External listing URL <span className="font-normal text-gray-500">(optional)</span></label>
            <input
              name="property24Url"
              type="url"
              maxLength={2048}
              value={formData.property24Url || ''}
              onChange={handleChange}
              className={fieldClass}
              placeholder="https://..."
              autoComplete="url"
            />
          </div>
          <div>
            <label className={labelClass}>Sale or rental</label>
            <select name="listingCategory" value={formData.listingCategory || ''} onChange={handleChange} className={fieldClass}>
              <option value="">Not specified</option>
              {LISTING_CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Property type</label>
            <select name="propertyType" value={formData.propertyType || ''} onChange={handleChange} className={fieldClass}>
              <option value="">Not specified</option>
              {PROPERTY_TYPES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass}>Listing status</label>
            <select name="status" value={formData.status || 'available'} onChange={handleChange} className={fieldClass}>
              {LISTING_STATUSES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-3 md:col-span-2">
            <input type="checkbox" checked={Boolean(formData.isFeatured)} onChange={(event) => onChange('isFeatured', event.target.checked)} className="h-4 w-4" />
            <span className="text-sm font-medium text-gray-700">Featured listing</span>
          </label>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-bold text-charcoal border-b pb-3 mb-5">2. Pricing</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div><label className={labelClass}>Numeric price {requireNumericPrice && <span className="text-red-600">*</span>}</label><input name="numericPrice" type="number" min="0" step="1" value={formData.numericPrice ?? ''} onChange={handleChange} className={fieldClass} required={requireNumericPrice} /></div>
          <div><label className={labelClass}>Currency</label><select name="currency" value={formData.currency || ''} onChange={handleChange} className={fieldClass}><option value="">Not specified</option>{CURRENCIES.map((item) => <option key={item}>{item}</option>)}</select></div>
          <div className="md:col-span-2"><label className={labelClass}>Display price</label><input name="price" value={displayPrice} readOnly className={`${fieldClass} bg-gray-50`} placeholder="Enter a numeric price to preview" /><p className="mt-1 text-xs text-gray-500">Generated from the numeric price and currency.</p></div>
          <div className="md:col-span-4"><label className={labelClass}>Price qualifier</label><input name="priceQualifier" value={formData.priceQualifier || ''} onChange={handleChange} className={fieldClass} placeholder="e.g. Negotiable or per month" /></div>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-bold text-charcoal border-b pb-3 mb-5">3. Location</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div><label className={labelClass}>Province</label><input name="province" value={formData.province || ''} onChange={handleChange} className={fieldClass} /></div>
          <div><label className={labelClass}>City</label><input name="city" value={formData.city || ''} onChange={handleChange} className={fieldClass} /></div>
          <div><label className={labelClass}>Suburb</label><input name="suburb" value={formData.suburb || ''} onChange={handleChange} className={fieldClass} /></div>
          <div><label className={labelClass}>Street address</label><input name="streetAddress" value={formData.streetAddress || ''} onChange={handleChange} className={fieldClass} /></div>
          <div className="md:col-span-2"><label className={labelClass}>Display location</label><input name="displayLocation" value={formData.displayLocation || formData.location || ''} onChange={handleChange} className={fieldClass} placeholder="Public-facing location" /></div>
          <input type="hidden" name="location" value={formData.location || formData.displayLocation || ''} />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-bold text-charcoal border-b pb-3 mb-5">4. Specifications</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-5">
          <div><label className={labelClass}>Bedrooms</label><input name="bedrooms" type="number" min="0" value={formData.bedrooms ?? ''} onChange={handleChange} className={fieldClass} /></div>
          <div><label className={labelClass}>Bathrooms</label><input name="bathrooms" type="number" min="0" step="0.5" value={formData.bathrooms ?? ''} onChange={handleChange} className={fieldClass} /></div>
          <div><label className={labelClass}>Parking</label><input name="parkingSpaces" type="number" min="0" value={formData.parkingSpaces ?? ''} onChange={handleChange} className={fieldClass} /></div>
          <div><label className={labelClass}>Erf size</label><input name="erfSize" value={formData.erfSize || ''} onChange={handleChange} className={fieldClass} placeholder="m²" /></div>
          <div><label className={labelClass}>Building size</label><input name="buildingSize" value={formData.buildingSize || ''} onChange={handleChange} className={fieldClass} placeholder="m²" /></div>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-bold text-charcoal border-b pb-3 mb-5">5. Features</h2>
        <div className="space-y-5">
          {Object.entries(PROPERTY_FEATURE_GROUPS).map(([group, features]) => (
            <fieldset key={group}>
              <legend className="mb-2 text-sm font-semibold capitalize text-gray-700">{group}</legend>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {features.map((feature) => (
                  <label key={feature} className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={(formData.features || []).includes(feature)} onChange={() => toggleFeature(feature)} />{feature}</label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-bold text-charcoal border-b pb-3 mb-5">6. Description</h2>
        <div className="space-y-5">
          <div><label className={labelClass}>Short description</label><input name="abbreviated" value={formData.abbreviated || ''} onChange={handleChange} className={fieldClass} /></div>
          <div><label className={labelClass}>Full description</label><textarea name="fullDescription" value={formData.fullDescription || ''} onChange={handleChange} rows={6} className={fieldClass} /></div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-charcoal border-b pb-3 mb-5">7. Images</h2>
        <PropertyImageManager token={token} listingId={listingId} scopeId={scopeId} value={images} onChange={onImagesChange} onRemovedImagesChange={onRemovedImagesChange} onPendingChange={onPendingChange} />
      </section>

      <div className="flex gap-4 mt-8">
        <button type="submit" disabled={loading} className="flex-1 bg-gold text-white py-3 rounded-lg font-semibold hover:bg-opacity-90 disabled:opacity-50">{loading ? 'Saving...' : submitLabel}</button>
        <button type="button" onClick={onCancel} className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-opacity-90">Cancel</button>
      </div>
    </form>
  );
}
