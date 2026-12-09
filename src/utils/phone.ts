/**
 * Indian mobile number helpers for the CareNest clinic.
 * Accepts an optional +91 country code followed by a 10-digit mobile number
 * beginning with 6-9. Spaces, hyphens, parentheses and a leading trunk "0"
 * are ignored.
 */

export function indianNationalMobile(phone: string): string {
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length > 10) {
    digits = digits.slice(1);
  }
  return digits;
}

/** Validates an Indian 10-digit mobile number, with or without the +91 code. */
export function isValidIndianMobile(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(indianNationalMobile(phone));
}

/** Normalises a mobile number to the canonical +91XXXXXXXXXX form. */
export function normalizeIndianMobile(phone: string): string {
  const national = indianNationalMobile(phone);
  return national ? `+91${national}` : '';
}
