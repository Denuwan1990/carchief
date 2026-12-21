import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const cli = fileURLToPath(new URL('./build-tokens.mjs', import.meta.url));

const minimalSource = JSON.stringify({
  primitive: { color: { ink: { $type: 'color', $value: '#101828' } } },
  semantic: { color: { text: { $type: 'color', $value: '{primitive.color.ink}' } } },
  breakpoint: { md: { $type: 'dimension', $value: '768px' } },
});

let root = '';
const tokensDir = () => join(root, 'src', 'ui', 'tokens');
const run = (...args: string[]) =>
  spawnSync(process.execPath, [cli, '--root', root, ...args], { encoding: 'utf8' });

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'cc-tokens-'));
  mkdirSync(tokensDir(), { recursive: true });
  writeFileSync(join(tokensDir(), 'tokens.json'), minimalSource);
  writeFileSync(join(tokensDir(), 'global.css'), '.keep { color: var(--cc-color-text); }\n');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('build-tokens command', () => {
  it('writes only tokens.css and tokens.ts and leaves other files untouched', () => {
    const result = run();
    expect(result.status).toBe(0);
    expect(readdirSync(tokensDir()).sort()).toEqual(['global.css', 'tokens.css', 'tokens.json', 'tokens.ts']);
    expect(readFileSync(join(tokensDir(), 'global.css'), 'utf8')).toBe(
      '.keep { color: var(--cc-color-text); }\n',
    );
  });

  it('passes --check when the generated files are current', () => {
    run();
    const result = run('--check');
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });

  it('fails --check when a generated file is stale', () => {
    run();
    writeFileSync(join(tokensDir(), 'tokens.css'), '/* edited by hand */\n');
    const result = run('--check');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('tokens.css is out of date');
  });

  it('fails --check when the generated files are missing', () => {
    const result = run('--check');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('tokens.css is out of date');
  });

  it('fails --check when a stylesheet uses an undeclared breakpoint', () => {
    run();
    writeFileSync(join(tokensDir(), 'Card.module.css'), '@media (width >= 40em) { .a { gap: 0; } }\n');
    const result = run('--check');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('media query uses 40em');
  });

  it('fails without writing anything when the source is invalid', () => {
    writeFileSync(
      join(tokensDir(), 'tokens.json'),
      JSON.stringify({ primitive: { color: { ink: { $type: 'color', $value: 'nope' } } } }),
    );
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('primitive.color.ink: invalid color value');
    expect(readdirSync(tokensDir()).sort()).toEqual(['global.css', 'tokens.json']);
  });
});
