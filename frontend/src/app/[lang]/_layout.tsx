import { Redirect, Slot, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { AppShell } from '../../components/shell/AppShell';
import i18n, { detectLanguage, isLang, rememberLanguage } from '../../i18n';

// Every page lives under /en or /fr so search engines can index both languages.
export default function LanguageLayout() {
  const { lang } = useLocalSearchParams<{ lang: string }>();
  const valid = isLang(lang);

  if (valid && i18n.language !== lang) void i18n.changeLanguage(lang);

  useEffect(() => {
    if (!isLang(lang)) return;
    rememberLanguage(lang);
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  }, [lang]);

  if (!valid) return <Redirect href={`/${detectLanguage()}`} />;
  return (
    <AppShell>
      <Slot />
    </AppShell>
  );
}
