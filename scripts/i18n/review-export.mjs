#!/usr/bin/env node
// Writes the message catalogues as one CSV for a human translation review.
// French and Arabic were machine-assisted; this file is how a reviewer checks them.
// Usage: node scripts/i18n/review-export.mjs <output.csv>

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const STATUS = 'machine-assisted, not reviewed';

/**
 * ICU argument names in a message (for example count, title), so a reviewer keeps them unchanged.
 * @param {string} message
 */
function icuArguments(message) {
  /** @type {Set<string>} */
  const names = new Set();
  for (const match of message.matchAll(/\{\s*([A-Za-z]\w*)\s*[,}]/g)) if (match[1]) names.add(match[1]);
  return [...names].join(' ');
}

/**
 * @param {{ en: Record<string, string>, fr: Record<string, string>, ar: Record<string, string> }} catalogues
 * @returns {string[][]}
 */
export function reviewRows({ en, fr, ar }) {
  const header = ['key', 'en', 'fr', 'fr_status', 'ar', 'ar_status', 'icu_arguments', 'reviewer_notes'];
  const rows = Object.keys(en)
    .sort()
    .map((key) => {
      const source = en[key] ?? '';
      return [key, source, fr[key] ?? '', STATUS, ar[key] ?? '', STATUS, icuArguments(source), ''];
    });
  return [header, ...rows];
}

/** @param {string[][]} rows */
export function toCsv(rows) {
  /** @param {string} value */
  const cell = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
  return rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isCli) {
  const out = process.argv[2];
  if (!out) {
    process.stderr.write('Usage: node scripts/i18n/review-export.mjs <output.csv>\n');
    process.exit(1);
  }
  const dir = fileURLToPath(new URL('../../src/i18n/messages', import.meta.url));
  /**
   * @param {string} locale
   * @returns {Record<string, string>}
   */
  const read = (locale) => {
    /** @type {unknown} */
    const parsed = JSON.parse(readFileSync(join(dir, `${locale}.json`), 'utf8'));
    return /** @type {Record<string, string>} */ (parsed);
  };
  const rows = reviewRows({ en: read('en'), fr: read('fr'), ar: read('ar') });
  // A byte order mark lets spreadsheet tools open the Arabic text as UTF-8.
  writeFileSync(out, `\uFEFF${toCsv(rows)}`);
  process.stdout.write(`i18n: wrote ${String(rows.length - 1)} messages to ${out}\n`);
}
