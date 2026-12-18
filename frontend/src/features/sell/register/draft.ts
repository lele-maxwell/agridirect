// What the registration wizard knows while the seller is still answering: the steps in order, the
// check for each step, the draft kept on this device across the trip to the code page, and the
// registration the API wants. No network here.
import { deviceStore } from '../../../auth/storage';
import { normalizePhone } from '../../../auth/phone';
import type { ApiRegistration } from '../../../api/types';
import { emptyCoop, toCooperative, type CoopDraft } from '../CoopFields';

export type Kind = 'farmer' | 'cooperative';
export type StepId = 'kind' | 'about' | 'where' | 'papers' | 'verify' | 'send' | 'photos';

export interface Draft {
  kind: Kind;
  full_name: string;
  display_name: string;
  phone: string;
  region: string;
  town: string;
  coop: CoopDraft;
  /** Set just before the trip to the code page: on coming back the app sends the registration. */
  ready: boolean;
}

export const emptyDraft = (phone = ''): Draft => ({
  kind: 'farmer',
  full_name: '',
  display_name: '',
  phone,
  region: 'west',
  town: '',
  coop: emptyCoop(),
  ready: false,
});

/** The steps for this seller, in order. The photo step comes last, after the registration exists. */
export function stepsFor(kind: Kind, signedIn: boolean): StepId[] {
  return [
    'kind',
    'about',
    'where',
    ...(kind === 'cooperative' ? (['papers'] as const) : []),
    signedIn ? 'send' : 'verify',
    'photos',
  ];
}

const long = (v: string) => v.trim().length >= 2;

/** Is this step filled in well enough to go on? (The server checks everything again.) */
export function stepOk(step: StepId, d: Draft, signedIn: boolean): boolean {
  switch (step) {
    case 'about':
      return long(d.full_name) && long(d.display_name) && (signedIn || normalizePhone(d.phone) !== null);
    case 'where':
      return long(d.town) && d.region.length > 0;
    case 'papers':
      return toCooperative(d.coop) !== null;
    default:
      return true;
  }
}

export function toRegistration(d: Draft, language: 'en' | 'fr'): ApiRegistration | null {
  const papers = d.kind === 'cooperative' ? toCooperative(d.coop) : null;
  if (!long(d.full_name) || !long(d.display_name) || !long(d.town)) return null;
  if (d.kind === 'cooperative' && !papers) return null;
  return {
    kind: d.kind,
    full_name: d.full_name.trim(),
    display_name: d.display_name.trim(),
    region: d.region,
    town: d.town.trim(),
    language,
    ...(papers ? { cooperative: papers } : null),
  };
}

const DRAFT_KEY = 'agridirect.register.draft';
const FINISH_KEY = 'agridirect.register.finish';

export function readDraft(): Draft | null {
  const raw = deviceStore.get(DRAFT_KEY);
  if (!raw) return null;
  try {
    return { ...emptyDraft(), ...(JSON.parse(raw) as Partial<Draft>) };
  } catch {
    return null;
  }
}
export const saveDraft = (d: Draft) => deviceStore.set(DRAFT_KEY, JSON.stringify(d));
export const clearDraft = () => deviceStore.remove(DRAFT_KEY);

/** After the registration is sent the seller still sees the photo step once. */
export const photosPending = () => deviceStore.get(FINISH_KEY) !== null;
export const markPhotosPending = () => deviceStore.set(FINISH_KEY, '1');
export const clearPhotosPending = () => deviceStore.remove(FINISH_KEY);
