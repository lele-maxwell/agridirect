import { normalizePhone } from '../../../auth/phone';

// The number that pays a bundle: a Cameroon Mobile Money number (+237 then 6 and 8 more digits).
// Returns the +237… form, or null when it cannot be one. The server checks the same rule.
export function momoPhone(raw: string): string | null {
  const phone = normalizePhone(raw);
  return phone && /^\+2376\d{8}$/.test(phone) ? phone : null;
}
