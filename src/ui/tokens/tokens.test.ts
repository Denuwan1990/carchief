import { describe, expect, it } from 'vitest';

import { breakpoints, mediaQueries, tokens } from './tokens';

function resolved(name: string): string {
  const token = tokens.find((t) => t.name === name);
  if (!token) throw new Error(`No token named ${name}`);
  return token.resolved;
}

/** WCAG 2.2 relative luminance of an opaque #RRGGBB colour. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe('colour tokens meet WCAG 2.2 AA contrast', () => {
  const text: [string, string][] = [
    ['--cc-color-text-primary', '--cc-color-surface-page'],
    ['--cc-color-text-secondary', '--cc-color-surface-page'],
    ['--cc-color-text-secondary', '--cc-color-surface-subtle'],
    ['--cc-color-text-tertiary', '--cc-color-surface-page'],
    ['--cc-color-text-inverse', '--cc-color-surface-inverse'],
    ['--cc-color-text-inverse-secondary', '--cc-color-surface-inverse'],
    ['--cc-color-text-brand', '--cc-color-surface-page'],
    ['--cc-color-action-primary-text', '--cc-color-action-primary-bg'],
    ['--cc-color-action-primary-text', '--cc-color-action-primary-bg-hover'],
    ['--cc-color-action-secondary-on-light-text', '--cc-color-action-secondary-on-light-bg'],
    ['--cc-color-action-secondary-on-dark-text', '--cc-color-action-secondary-on-dark-bg'],
    ['--cc-color-status-success-text', '--cc-color-status-success-bg'],
    ['--cc-color-status-warning-text', '--cc-color-status-warning-bg'],
    ['--cc-color-status-error-text', '--cc-color-status-error-bg'],
    ['--cc-color-status-info-text', '--cc-color-status-info-bg'],
    ['--cc-color-status-neutral-text', '--cc-color-status-neutral-bg'],
  ];
  it.each(text)('text %s on %s is at least 4.5:1 (1.4.3)', (fg, bg) => {
    expect(contrast(resolved(fg), resolved(bg))).toBeGreaterThanOrEqual(4.5);
  });

  const nonText: [string, string][] = [
    ['--cc-color-focus-ring-on-light', '--cc-color-surface-page'],
    ['--cc-color-focus-ring-on-light', '--cc-color-focus-gap'],
    ['--cc-color-focus-ring-on-dark', '--cc-color-surface-inverse'],
    ['--cc-color-border-input', '--cc-color-surface-page'],
    ['--cc-color-border-input', '--cc-color-surface-subtle'],
  ];
  it.each(nonText)('%s against %s is at least 3:1 (1.4.11)', (fg, bg) => {
    expect(contrast(resolved(fg), resolved(bg))).toBeGreaterThanOrEqual(3);
  });
});

describe('generated layout tokens', () => {
  it('declares the three approved breakpoints in em', () => {
    expect(breakpoints).toEqual({ md: '48em', lg: '64em', xl: '80em' });
    expect(mediaQueries.lg).toBe('(width >= 64em)');
  });

  it('keeps the 1216px content width and 44px phone controls', () => {
    expect(resolved('--cc-layout-content-max')).toBe('1216px');
    expect(resolved('--cc-layout-reading-max')).toBe('48rem');
    const button = tokens.find((t) => t.name === '--cc-button-height-sm');
    expect(button?.value).toBe('44px');
    expect(button?.responsive).toEqual({ md: '40px' });
  });

  it('restores the approved easing curves', () => {
    expect(resolved('--cc-easing-standard')).toBe('cubic-bezier(0.2, 0, 0, 1)');
    expect(resolved('--cc-easing-enter')).toBe('cubic-bezier(0, 0, 0, 1)');
    expect(resolved('--cc-easing-exit')).toBe('cubic-bezier(0.3, 0, 1, 1)');
  });

  it('orders the z-index layers so the skip link is always on top', () => {
    const order = ['base', 'sticky', 'tray', 'overlay', 'toast', 'skip-link'].map((n) =>
      Number(resolved(`--cc-z-index-${n}`)),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(order.length);
  });
});
