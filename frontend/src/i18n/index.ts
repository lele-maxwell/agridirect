// English and French texts (i18next). Every visible string is a key in en.json and fr.json.
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en.json';
import fr from './fr.json';

export type Lang = 'en' | 'fr';
export const languages: readonly Lang[] = ['en', 'fr'];

export function isLang(value: string | undefined | null): value is Lang {
  return value === 'en' || value === 'fr';
}

const STORAGE_KEY = 'agridirect.lang';

export function storedLanguage(): Lang | null {
  try {
    const value = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isLang(value) ? value : null;
  } catch {
    return null;
  }
}

export function rememberLanguage(lang: Lang) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, lang);
  } catch {
    // private mode: the language still works for this visit
  }
}

// The saved choice first, then the phone's language, then English.
export function detectLanguage(): Lang {
  const saved = storedLanguage();
  if (saved) return saved;
  const code = getLocales()[0]?.languageCode;
  return code === 'fr' ? 'fr' : 'en';
}

// eslint-disable-next-line import/no-named-as-default-member -- the default export is the shared instance
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr } },
  lng: detectLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  initAsync: false,
});

export function setLanguage(lang: Lang) {
  rememberLanguage(lang);
  // eslint-disable-next-line import/no-named-as-default-member -- same instance
  return i18n.changeLanguage(lang);
}

export default i18n;
