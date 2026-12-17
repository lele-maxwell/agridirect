// Turns what a seller typed into what the API takes, or says what is missing.
import type { ApiListingInput } from '../../api/types';

export interface FormValues {
  category: string;
  title: string;
  description: string;
  quantity: string;
  unit: string;
  minOrder: string;
  price: string;
  /** Days from today the produce stays available, or 'keep' to leave an existing date. */
  days: string;
}

export type FormProblem = 'title' | 'quantity' | 'minOrder' | 'price';

/** "1 400", "1,5" and "1.5" all work; anything else is not a number. */
export function parseNumber(text: string): number | null {
  const clean = text.trim().replace(/\s/g, '').replace(',', '.');
  if (clean === '' || !/^\d+(\.\d+)?$/.test(clean)) return null;
  return Number(clean);
}

export function dateIn(days: number, from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toInput(
  v: FormValues,
  keepDate: string | null,
  today = new Date(),
): { input: ApiListingInput } | { problem: FormProblem } {
  if (v.title.trim().length < 2) return { problem: 'title' };
  const quantity = parseNumber(v.quantity);
  if (quantity === null || quantity <= 0) return { problem: 'quantity' };
  const minOrder = parseNumber(v.minOrder);
  if (minOrder === null || minOrder <= 0 || minOrder > quantity) return { problem: 'minOrder' };
  const price = v.price.trim() === '' ? null : parseNumber(v.price);
  if (v.price.trim() !== '' && price === null) return { problem: 'price' };
  const available_until = v.days === 'keep' && keepDate ? keepDate : dateIn(Number(v.days) || 30, today);
  return {
    input: {
      category: v.category,
      title: v.title.trim(),
      description: v.description.trim(),
      quantity,
      unit: v.unit,
      min_order_qty: minOrder,
      price,
      available_until,
    },
  };
}
