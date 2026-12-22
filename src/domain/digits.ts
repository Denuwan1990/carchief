/**
 * Reading numbers the way people type them. Phones and keyboards set to
 * Arabic, Persian, Bengali and other languages enter their own digits, and
 * large amounts are often typed with separators.
 */

const anyDigit = /\p{Nd}/gu;

/** The value of one decimal digit of any script. Unicode keeps each set of ten in order, from zero to nine. */
function digitValue(character: string): string {
  const codePoint = character.codePointAt(0) ?? 0;
  let value = 0;
  while (value < 9 && /\p{Nd}/u.test(String.fromCodePoint(codePoint - value - 1))) value += 1;
  return String(value);
}

/** The text with the digits of every script written as 0 to 9. */
export function toWesternDigits(text: string): string {
  return text.replace(anyDigit, digitValue);
}

/** How many digits the text holds, in any script. */
export function countDigits(text: string): number {
  return text.match(anyDigit)?.length ?? 0;
}

/**
 * Groups with one kind of separator throughout, three digits in the last
 * group and two or three in the middle ones (15,000 / 15 000 / 1,50,000).
 */
const grouped = /^\d{1,3}(?:([,.'\u2019\u066C\s])\d{2,3}(?:\1\d{2,3})*)?$/u;

/**
 * A whole number from text: null when empty, NaN when it is not clearly a
 * whole number, so 15.5 is asked about rather than guessed.
 */
export function parseWholeNumber(text: string): number | null {
  const plain = toWesternDigits(text.trim());
  if (plain === '') return null;
  if (/^\d+$/.test(plain)) return Number(plain);
  const endsInThree = /[^\d]\d{3}$/u.test(plain);
  return grouped.test(plain) && endsInThree ? Number(plain.replace(/\D/g, '')) : Number.NaN;
}
