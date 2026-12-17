// The two ways to reach a seller. The number only ever comes from the API's answer to a logged
// request, and these turn it into something the phone can open.
export type Channel = 'call' | 'whatsapp';

/** Keep only digits and a leading plus. */
const clean = (phone: string) => phone.replace(/[^\d+]/g, '');

export const telLink = (phone: string) => `tel:${clean(phone)}`;

/** wa.me wants the number with no plus and no spaces. */
export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${clean(phone).replace(/^\+/, '')}?text=${encodeURIComponent(message)}`;
}

export const linkFor = (channel: Channel, phone: string, message: string) =>
  channel === 'call' ? telLink(phone) : whatsappLink(phone, message);
