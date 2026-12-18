// Turn what a person types into the +country number the sign-in expects (E.164: + and 8 to 15
// digits). Cameroon is the default: "6 77 00 00 00" and "237677000000" both become +237677000000.
// The server checks the number again; this only saves people a typo round trip.

export function normalizePhone(input: string): string | null {
  const typed = input.trim();
  const digits = typed.replace(/\D/g, '');
  if (digits.length === 0) return null;
  let number: string;
  if (typed.startsWith('+')) number = digits;
  else if (typed.startsWith('00')) number = digits.slice(2);
  else if (digits.length === 9 && /^[62]/.test(digits))
    number = `237${digits}`; // local Cameroon number
  else if (digits.startsWith('237') && digits.length === 12) number = digits;
  else return null;
  return /^[1-9][0-9]{7,14}$/.test(number) ? `+${number}` : null;
}
