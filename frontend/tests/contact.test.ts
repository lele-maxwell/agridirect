import { linkFor, telLink, whatsappLink } from '../src/features/contact/links';
import { clearPending, keepPending, readPending } from '../src/features/contact/pending';

describe('contact links', () => {
  it('dials a clean number', () => {
    expect(telLink('+237 6 00 00 00 03')).toBe('tel:+237600000003');
  });

  it('opens WhatsApp with the number without a plus and the text encoded', () => {
    const url = whatsappLink('+237000000003', 'Hello, is it still here?');
    expect(url).toBe('https://wa.me/237000000003?text=Hello%2C%20is%20it%20still%20here%3F');
  });

  it('picks the link by channel', () => {
    expect(linkFor('call', '+237000000003', 'x')).toBe('tel:+237000000003');
    expect(linkFor('whatsapp', '+237000000003', 'x')).toContain('wa.me/237000000003');
  });
});

describe('a contact waiting for sign-in', () => {
  it('is found again on the same page only, and can be cleared', () => {
    keepPending({ channel: 'call', name: 'Aïcha', path: '/en/produce/1' });
    expect(readPending('/en/produce/2')).toBeNull();
    expect(readPending('/en/produce/1')).toMatchObject({ channel: 'call', name: 'Aïcha' });
    clearPending();
    expect(readPending('/en/produce/1')).toBeNull();
  });
});
