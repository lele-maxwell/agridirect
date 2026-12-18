import { emptyDraft, stepOk, stepsFor, toRegistration } from '../src/features/sell/register/draft';

const filled = () => ({
  ...emptyDraft('+237677000000'),
  full_name: 'Test Farmer',
  display_name: 'Test Farm',
  town: 'Bafoussam',
});

describe('registration wizard steps', () => {
  it('has 5 steps for a farmer and 6 for a cooperative, the photos last', () => {
    expect(stepsFor('farmer', false)).toEqual(['kind', 'about', 'where', 'verify', 'photos']);
    expect(stepsFor('cooperative', false)).toEqual(['kind', 'about', 'where', 'papers', 'verify', 'photos']);
  });
  it('sends instead of verifying when the phone is already verified', () => {
    expect(stepsFor('farmer', true)).toEqual(['kind', 'about', 'where', 'send', 'photos']);
  });
});

describe('stepOk', () => {
  it('needs names and, when signed out, a usable phone', () => {
    expect(stepOk('about', emptyDraft(), false)).toBe(false);
    expect(stepOk('about', { ...filled(), phone: '12' }, false)).toBe(false);
    expect(stepOk('about', { ...filled(), phone: '' }, true)).toBe(true);
    expect(stepOk('about', filled(), false)).toBe(true);
  });
  it('needs a town, and the cooperative papers', () => {
    expect(stepOk('where', { ...filled(), town: ' ' }, false)).toBe(false);
    expect(stepOk('where', filled(), false)).toBe(true);
    expect(stepOk('papers', filled(), false)).toBe(false);
    const coop = {
      ...filled().coop,
      registration_number: 'SC-12',
      year_registered: '2010',
      members: '40',
      head_office: 'Rue 1, Bafoussam',
    };
    expect(stepOk('papers', { ...filled(), coop }, false)).toBe(true);
  });
});

describe('toRegistration', () => {
  it('builds what the API wants, without the phone', () => {
    const r = toRegistration(filled(), 'fr');
    expect(r).toEqual({
      kind: 'farmer',
      full_name: 'Test Farmer',
      display_name: 'Test Farm',
      region: 'west',
      town: 'Bafoussam',
      language: 'fr',
    });
    expect(JSON.stringify(r)).not.toContain('237');
  });
  it('refuses missing answers and a cooperative without papers', () => {
    expect(toRegistration(emptyDraft(), 'en')).toBeNull();
    expect(toRegistration({ ...filled(), kind: 'cooperative' }, 'en')).toBeNull();
  });
});
