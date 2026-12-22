/**
 * Cleaning text from forms and addresses before it is checked, shown or sent.
 * Every language keeps its spelling: joiners and direction marks that Sinhala,
 * Persian, Hebrew and other scripts use stay.
 */

/** Control characters, except tab and line breaks. */
const controls = /(?![\t\n\r])\p{Cc}/gu;
/** Overrides, embeddings and isolates: they can show a text in another order than it is written. */
const directionControls = /[\u202A-\u202E\u2066-\u2069]/g;
/** Soft hyphen, joiners, direction marks and zero-width spaces. */
const invisible = /\u00AD|\u061C|[\u200B-\u200F]|\u2060|\uFEFF/g;

/** Old line and page breaks, which stand between words. */
const breaks = /[\v\f]/g;

/** The text without control characters and direction overrides, in composed form and trimmed. */
export function cleanText(text: string): string {
  return text
    .replace(breaks, ' ')
    .replace(controls, '')
    .replace(directionControls, '')
    .normalize('NFC')
    .trim();
}

/** Also removes invisible marks. Only for values without spelling, such as an email address or a phone number. */
export function stripInvisible(text: string): string {
  return cleanText(text.replace(invisible, ''));
}

/** Length in characters (code points), which is how an OpenAPI `maxLength` counts. */
export function textLength(text: string): number {
  return Array.from(text).length;
}
