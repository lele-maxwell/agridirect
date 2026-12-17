import { Redirect } from 'expo-router';

import { detectLanguage } from '../i18n';

// "/" opens the page in the reader's language: /en or /fr.
export default function Root() {
  return <Redirect href={`/${detectLanguage()}`} />;
}
