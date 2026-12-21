#!/usr/bin/env node
// Localisation gate:
//  1. en.json must match the messages declared in the source (run npm run i18n:extract after changes).
//  2. fr.json and ar.json must have exactly the English keys and the same ICU structure.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = fileURLToPath(new URL('../..', import.meta.url));
const cli = join(root, 'node_modules', '.bin', 'formatjs');
const messagesDir = join(root, 'src', 'i18n', 'messages');

/**
 * @param {string[]} args
 */
function formatjs(args) {
  return spawnSync(cli, args, { cwd: root, encoding: 'utf8' });
}

const scratch = mkdtempSync(join(tmpdir(), 'cc-i18n-'));
try {
  const extractedPath = join(scratch, 'en.json');
  const extract = formatjs([
    'extract',
    'src/**/*.{ts,tsx}',
    '--ignore',
    'src/**/*.{test,stories}.{ts,tsx}',
    '--format',
    'simple',
    '--out-file',
    extractedPath,
  ]);
  if (extract.status !== 0) {
    process.stderr.write(extract.stderr);
    process.exit(1);
  }
  /** @type {unknown} */
  const extracted = JSON.parse(readFileSync(extractedPath, 'utf8'));
  /** @type {unknown} */
  const committed = JSON.parse(readFileSync(join(messagesDir, 'en.json'), 'utf8'));
  if (!isDeepStrictEqual(extracted, committed)) {
    process.stderr.write('i18n: src/i18n/messages/en.json is out of date. Run npm run i18n:extract.\n');
    process.exit(1);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

const verify = formatjs([
  'verify',
  '--source-locale',
  'en',
  '--missing-keys',
  '--extra-keys',
  '--structural-equality',
  join(messagesDir, 'en.json'),
  join(messagesDir, 'fr.json'),
  join(messagesDir, 'ar.json'),
]);
process.stdout.write(verify.stdout);
process.stderr.write(verify.stderr);
if (verify.status !== 0) process.exit(verify.status ?? 1);
process.stdout.write('i18n: en.json is current; fr and ar have every key with matching structure\n');
