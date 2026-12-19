const WHATSAPP_PHONE = '27840127473';

export const createWhatsAppEnquiryUrl = ({ title, reference }) => {
  const propertyTitle = typeof title === 'string' && title.trim() ? title.trim() : 'a property';
  const propertyReference = typeof reference === 'string' ? reference.trim() : '';
  const referenceText = propertyReference ? ` (Ref: ${propertyReference})` : '';
  const message = `Hi, I'm interested in ${propertyTitle}${referenceText}. Please contact me with more information.`;
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
};
