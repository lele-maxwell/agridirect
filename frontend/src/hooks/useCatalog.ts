// The produce categories and the pilot regions that are on, with their names in the reader's language.
// The built-in lists are the fallback until the first answer arrives (or with no network).
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { getJson } from '../api/client';
import type { ApiCatalog } from '../api/types';
import { categoryKeys } from '../features/listings/types';
import { regions as builtInRegions } from '../features/sell/register/regions';

export interface CatalogOption {
  slug: string;
  label: string;
}

export function useCatalog() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'fr' ? 'fr' : 'en';
  const q = useQuery({
    queryKey: ['catalog'],
    staleTime: 5 * 60_000,
    queryFn: () => getJson<ApiCatalog>('/catalog'),
  });
  // A known slug uses the app's own translation; a new one shows the name the admin gave it.
  const name = (kind: 'category' | 'region', slug: string, fromApi?: string) =>
    t(`${kind}.${kind === 'region' ? slug.replace('-', '') : slug}`, { defaultValue: fromApi ?? slug });
  const categories: CatalogOption[] = q.data
    ? q.data.categories.map((c) => ({ slug: c.slug, label: name('category', c.slug, c.name[lang]) }))
    : categoryKeys.map((slug) => ({ slug, label: name('category', slug) }));
  const regions: CatalogOption[] = q.data
    ? q.data.regions.map((r) => ({ slug: r.slug, label: name('region', r.slug, r.name[lang]) }))
    : builtInRegions.map((slug) => ({ slug, label: name('region', slug) }));
  return {
    categories,
    regions,
    categoryLabel: (slug: string) => categories.find((c) => c.slug === slug)?.label ?? name('category', slug),
    regionLabel: (slug: string) => regions.find((r) => r.slug === slug)?.label ?? name('region', slug),
  };
}
