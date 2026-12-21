#!/usr/bin/env node
// Generates src/ui/tokens/tokens.css and tokens.ts from src/ui/tokens/tokens.json.
//   node scripts/tokens/build-tokens.mjs          write the generated files
//   node scripts/tokens/build-tokens.mjs --check  fail if they are stale, or if any
//                                                 stylesheet uses an undeclared breakpoint
// Only the two generated files are ever written.

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { buildTokens, findUndeclaredBreakpoints } from './lib.mjs';

const { values } = parseArgs({
  options: {
    check: { type: 'boolean', default: false },
    root: { type: 'string', default: fileURLToPath(new URL('../..', import.meta.url)) },
  },
});
const root = resolve(values.root);
const tokensDir = join(root, 'src', 'ui', 'tokens');
const sourcePath = join(tokensDir, 'tokens.json');
const outputs = { css: join(tokensDir, 'tokens.css'), ts: join(tokensDir, 'tokens.ts') };

/** @param {string[]} messages */
function fail(messages) {
  for (const message of messages) process.stderr.write(`tokens: ${message}\n`);
  process.exit(1);
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
function cssFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return cssFiles(path);
    return entry.name.endsWith('.css') && path !== outputs.css ? [path] : [];
  });
}

const source = readFileSync(sourcePath, 'utf8');
const result = buildTokens(source);
if (!result.ok) fail(result.errors);
if (!result.ok) process.exit(1); // narrows the type for the checker; fail() already exited

const again = buildTokens(source);
if (!again.ok || again.css !== result.css || again.ts !== result.ts) {
  fail(['generation is not deterministic: two runs produced different output']);
}

if (values.check) {
  /** @type {string[]} */
  const problems = [];
  for (const [kind, path] of Object.entries(outputs)) {
    const expected = kind === 'css' ? result.css : result.ts;
    const actual = existsSync(path) ? readFileSync(path, 'utf8') : null;
    if (actual !== expected) {
      problems.push(`${relative(root, path)} is out of date. Run npm run tokens:generate.`);
    }
  }
  for (const file of cssFiles(join(root, 'src'))) {
    problems.push(
      ...findUndeclaredBreakpoints(readFileSync(file, 'utf8'), relative(root, file), result.breakpoints),
    );
  }
  if (problems.length > 0) fail(problems);
  process.stdout.write(`tokens: ${result.entries.length} custom properties current; breakpoints valid\n`);
} else {
  for (const [kind, path] of Object.entries(outputs)) {
    const next = kind === 'css' ? result.css : result.ts;
    const current = existsSync(path) ? readFileSync(path, 'utf8') : null;
    if (current !== next) writeFileSync(path, next);
  }
  process.stdout.write(`tokens: wrote ${result.entries.length} custom properties\n`);
}
