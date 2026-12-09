export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Extracts the 10-digit national mobile number from an Indian phone string.
 * Accepts an optional +91 country code and a leading trunk "0"; spaces,
 * hyphens and parentheses are ignored.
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

export function isValidPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(indianNationalMobile(phone));
}

export function isValidIsoDate(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim());
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Normalises an email address for matching/storage: trimmed and lower-cased.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Normalises an Indian phone number for matching/storage to the canonical
 * "+91XXXXXXXXXX" form so that "98765 43210", "09876543210" and
 * "+91 98765 43210" collapse to comparable values.
 */
export function normalizePhone(phone: string): string {
  const national = indianNationalMobile(phone);
  return national ? `+91${national}` : '';
}

export function isValidOtp(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}

