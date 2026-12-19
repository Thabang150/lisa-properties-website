import assert from 'node:assert/strict';
import test from 'node:test';
import { createWhatsAppEnquiryUrl } from './whatsapp.mjs';

test('creates a prefilled WhatsApp message with the property title and reference', () => {
  const url = new URL(createWhatsAppEnquiryUrl({
    title: 'Family home',
    reference: 'LP-104',
  }));
  assert.equal(url.origin + url.pathname, 'https://wa.me/27840127473');
  assert.equal(
    url.searchParams.get('text'),
    "Hi, I'm interested in Family home (Ref: LP-104). Please contact me with more information."
  );
});
