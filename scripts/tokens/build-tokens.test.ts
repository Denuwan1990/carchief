import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { buildTokens, findUndeclaredBreakpoints, validateGeneratedCss } from './lib.mjs';

const tokensPath = fileURLToPath(new URL('../../src/ui/tokens/tokens.json', import.meta.url));
const generatedCssPath = fileURLToPath(new URL('../../src/ui/tokens/tokens.css', import.meta.url));

/** Smallest valid source: one primitive, one semantic reference, one breakpoint. */
function source(extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    primitive: { color: { ink: { $type: 'color', $value: '#101828' } } },
    semantic: { color: { text: { $type: 'color', $value: '{primitive.color.ink}' } } },
    breakpoint: { md: { $type: 'dimension', $value: '768px' } },
    ...extra,
  });
}

function errorsOf(text: string): string[] {
  const result = buildTokens(text);
  return result.ok ? [] : result.errors;
}

describe('buildTokens: successful generation', () => {
  it('emits primitives as --cc-ref-* and semantic references as var()', () => {
    const result = buildTokens(source());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.css).toContain('--cc-ref-color-ink: #101828;');
    expect(result.css).toContain('--cc-color-text: var(--cc-ref-color-ink);');
  });

  it('marks generated CSS and TypeScript as generated files', () => {
    const result = buildTokens(source());
    if (!result.ok) throw new Error(result.errors.join('\n'));
    expect(result.css.startsWith('/* GENERATED FILE')).toBe(true);
    expect(result.ts.startsWith('// GENERATED FILE')).toBe(true);
  });

  it('keeps breakpoints out of CSS custom properties and exports them in em', () => {
    const result = buildTokens(source());
    if (!result.ok) throw new Error(result.errors.join('\n'));
    expect(result.css).not.toContain('--cc-breakpoint');
    expect(result.breakpoints).toEqual({ md: '48em' });
  });

  it('emits responsive overrides inside declared breakpoint media queries', () => {
    const text = source({
      component: {
        button: {
          height: {
            $type: 'dimension',
            $value: '44px',
            $extensions: { 'com.carchief': { responsive: { md: '40px' } } },
          },
        },
      },
    });
    const result = buildTokens(text);
    if (!result.ok) throw new Error(result.errors.join('\n'));
    expect(result.css).toMatch(
      /@media \(width >= 48em\) \{\s*:root \{\s*--cc-button-height: 40px;\s*\}\s*\}/,
    );
  });

  it('splits typography into family, size, line height, weight and tracking in rem', () => {
    const text = source({
      primitive: {
        color: { ink: { $type: 'color', $value: '#101828' } },
        font: { family: { base: { $type: 'fontFamily', $value: ['Inter Variable', 'system-ui'] } } },
      },
      semantic: {
        color: { text: { $type: 'color', $value: '{primitive.color.ink}' } },
        typography: {
          body: {
            $type: 'typography',
            $value: {
              fontFamily: '{primitive.font.family.base}',
              fontSize: '16px',
              lineHeight: '24px',
              fontWeight: 400,
              letterSpacing: '0em',
            },
          },
        },
      },
    });
    const result = buildTokens(text);
    if (!result.ok) throw new Error(result.errors.join('\n'));
    expect(result.css).toContain("--cc-ref-font-family-base: 'Inter Variable', system-ui;");
    expect(result.css).toContain('--cc-type-body-family: var(--cc-ref-font-family-base);');
    expect(result.css).toContain('--cc-type-body-size: 1rem;');
    expect(result.css).toContain('--cc-type-body-line-height: 1.5rem;');
    expect(result.css).toContain('--cc-type-body-weight: 400;');
    expect(result.css).toContain('--cc-type-body-tracking: 0em;');
  });

  it('is deterministic: two builds of the same source are byte-identical', () => {
    const text = readFileSync(tokensPath, 'utf8');
    const first = buildTokens(text);
    const second = buildTokens(text);
    expect(first).toEqual(second);
  });
});

describe('buildTokens: validation failures', () => {
  it('rejects a reference to a token that does not exist', () => {
    const text = source({
      semantic: { color: { text: { $type: 'color', $value: '{primitive.color.missing}' } } },
    });
    expect(errorsOf(text)).toContainEqual(
      expect.stringContaining('semantic.color.text: missing reference {primitive.color.missing}'),
    );
  });

  it('rejects circular references', () => {
    const text = source({
      semantic: {
        color: {
          a: { $type: 'color', $value: '{semantic.color.b}' },
          b: { $type: 'color', $value: '{semantic.color.a}' },
        },
      },
    });
    expect(errorsOf(text)).toContainEqual(expect.stringContaining('circular reference'));
  });

  it('rejects an invalid colour value', () => {
    const text = source({
      primitive: { color: { ink: { $type: 'color', $value: 'navy-ish' } } },
    });
    expect(errorsOf(text)).toContainEqual(
      expect.stringContaining('primitive.color.ink: invalid color value'),
    );
  });

  it('rejects an invalid dimension value', () => {
    const text = source({
      component: { gap: { $type: 'dimension', $value: '12 pixels' } },
    });
    expect(errorsOf(text)).toContainEqual(expect.stringContaining('component.gap: invalid dimension value'));
  });

  it('rejects an unsupported token type', () => {
    const text = source({
      component: { blur: { $type: 'gradient', $value: 'linear-gradient(red, blue)' } },
    });
    expect(errorsOf(text)).toContainEqual(
      expect.stringContaining('component.blur: unsupported $type "gradient"'),
    );
  });

  it('rejects a reference whose type does not match', () => {
    const text = source({
      primitive: {
        color: { ink: { $type: 'color', $value: '#101828' } },
        space: { s: { $type: 'dimension', $value: '4px' } },
      },
      semantic: { color: { text: { $type: 'color', $value: '{primitive.space.s}' } } },
    });
    expect(errorsOf(text)).toContainEqual(expect.stringContaining('type mismatch'));
  });

  it('rejects duplicate keys in the JSON source', () => {
    const text =
      '{"primitive":{"color":{"ink":{"$type":"color","$value":"#000000"},' +
      '"ink":{"$type":"color","$value":"#FFFFFF"}}},"breakpoint":{}}';
    expect(errorsOf(text)).toContainEqual(expect.stringContaining('duplicate key "ink" in primitive.color'));
  });

  it('rejects two token paths that produce the same CSS name', () => {
    const text = source({
      semantic: {
        color: {
          text: { $type: 'color', $value: '{primitive.color.ink}' },
          'text-primary': { $type: 'color', $value: '{primitive.color.ink}' },
          'text-': { primary: { $type: 'color', $value: '{primitive.color.ink}' } },
        },
      },
    });
    expect(errorsOf(text).join('\n')).toMatch(/naming|name/);
  });

  it('rejects names that are not lower-case kebab case', () => {
    const text = source({
      semantic: { color: { TextPrimary: { $type: 'color', $value: '{primitive.color.ink}' } } },
    });
    expect(errorsOf(text)).toContainEqual(expect.stringContaining('invalid name "TextPrimary"'));
  });

  it('rejects a responsive override for a breakpoint that is not declared', () => {
    const text = source({
      component: {
        size: {
          $type: 'dimension',
          $value: '4px',
          $extensions: { 'com.carchief': { responsive: { huge: '8px' } } },
        },
      },
    });
    expect(errorsOf(text)).toContainEqual(expect.stringContaining('undeclared breakpoint "huge"'));
  });

  it('rejects source that is not valid JSON', () => {
    expect(errorsOf('{ "primitive": ')).toContainEqual(expect.stringContaining('invalid JSON'));
  });
});

describe('validateGeneratedCss', () => {
  it('accepts the committed generated CSS', () => {
    expect(validateGeneratedCss(readFileSync(generatedCssPath, 'utf8'))).toEqual([]);
  });

  it('reports unbalanced braces and undefined variables', () => {
    const broken = ':root {\n  --cc-a: var(--cc-missing);\n';
    const errors = validateGeneratedCss(broken);
    expect(errors).toContainEqual(expect.stringContaining('unbalanced braces'));
    expect(errors).toContainEqual(expect.stringContaining('--cc-missing'));
  });
});

describe('findUndeclaredBreakpoints', () => {
  const declared = { md: '48em', lg: '64em' };

  it('accepts media queries that use declared breakpoints', () => {
    const css = '@media (width >= 48em) { .a { color: red; } }';
    expect(findUndeclaredBreakpoints(css, 'a.module.css', declared)).toEqual([]);
  });

  it('reports a media query width that is not a declared breakpoint', () => {
    const css = '@media (min-width: 640px) { .a { color: red; } }';
    expect(findUndeclaredBreakpoints(css, 'a.module.css', declared)).toEqual([
      'a.module.css: media query uses 640px, which is not a declared breakpoint (md 48em, lg 64em)',
    ]);
  });
});

describe('the application token source', () => {
  it('builds without errors', () => {
    const result = buildTokens(readFileSync(tokensPath, 'utf8'));
    expect(result.ok ? [] : result.errors).toEqual([]);
  });
});
