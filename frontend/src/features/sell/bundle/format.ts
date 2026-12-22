import { sentAt } from '../requestTime';

const locale = (lang: string) => (lang === 'fr' ? 'fr-FR' : 'en-GB');

// 2000 -> "2,000 XAF" (English) or "2 000 XAF" (French).
export const money = (n: number, lang: string) => `${new Intl.NumberFormat(locale(lang)).format(n)} XAF`;

// The API's time as a day and month, "21 January".
export const dayMonth = (iso: string | null, lang: string) =>
  iso
    ? new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'long' }).format(new Date(sentAt(iso)))
    : '';
