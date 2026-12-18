import { clearPending, keepPending, readPending } from '../src/features/contact/pending';

describe('pending sign-in trip', () => {
  afterEach(clearPending);

  it('a contact is not mistaken for a report, and the other way round', () => {
    keepPending({ channel: 'call', name: 'Aïcha', path: '/en/listing/1' });
    expect(readPending('/en/listing/1')?.channel).toBe('call');
    expect(readPending('/en/listing/1', 'report')).toBeNull();
    keepPending({ channel: 'report', reason: 'fake', name: 'Aïcha', path: '/en/listing/1' });
    expect(readPending('/en/listing/1', 'report')?.reason).toBe('fake');
    expect(readPending('/en/listing/1')).toBeNull();
  });

  it('only waits on the page it was started on', () => {
    keepPending({ channel: 'report', reason: 'other', name: 'A B', path: '/en/listing/1' });
    expect(readPending('/en/listing/2', 'report')).toBeNull();
  });
});
