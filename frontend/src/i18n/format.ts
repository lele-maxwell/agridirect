import type { Lang } from './index';

const locale = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-US');

// 1,400 XAF in English, 1 400 XAF in French (narrow no-break space).
export function formatXAF(amount: number, lang: Lang): string {
  return `${new Intl.NumberFormat(locale(lang)).format(amount)} XAF`;
}
