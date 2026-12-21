// Design token generator: validates src/ui/tokens/tokens.json and renders
// CSS custom properties plus a typed TypeScript description of every token.
// Pure functions only; file access lives in build-tokens.mjs.

/** @typedef {'color' | 'dimension' | 'number' | 'fontWeight' | 'fontFamily' | 'duration' | 'cubicBezier' | 'shadow' | 'typography' | 'string'} TokenType */
/**
 * @typedef {object} Token
 * @property {string} path            Dot path, e.g. semantic.color.text.primary
 * @property {string} tier            First path segment
 * @property {TokenType} type
 * @property {unknown} value          Raw $value from the source
 * @property {string | undefined} description
 * @property {Record<string, unknown>} responsive  Breakpoint name to override value
 */
/**
 * @typedef {object} CssEntry
 * @property {string} name      Custom property name, e.g. --cc-color-text-primary
 * @property {string} path      Source token path (with the typography part for split tokens)
 * @property {string} tier
 * @property {TokenType} type
 * @property {string} value     CSS value as emitted (may contain var())
 * @property {string} resolved  Fully resolved CSS value, for documentation
 * @property {string | undefined} description
 * @property {Record<string, string>} responsive
 */
/**
 * @typedef {{ ok: true, css: string, ts: string, breakpoints: Record<string, string>, entries: CssEntry[] }
 *   | { ok: false, errors: string[] }} BuildResult
 */

export const SUPPORTED_TYPES = /** @type {const} */ ([
  'color',
  'dimension',
  'number',
  'fontWeight',
  'fontFamily',
  'duration',
  'cubicBezier',
  'shadow',
  'typography',
  'string',
]);
const TIERS = ['primitive', 'semantic', 'component', 'layout', 'breakpoint'];
const EXTENSION = 'com.carchief';
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REFERENCE = /^\{([^{}]+)\}$/;
const GENERIC_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
  'math',
  'emoji',
]);
const TYPOGRAPHY_PARTS = /** @type {const} */ ([
  ['fontFamily', 'family', 'fontFamily'],
  ['fontSize', 'size', 'dimension'],
  ['lineHeight', 'line-height', 'dimension'],
  ['fontWeight', 'weight', 'fontWeight'],
  ['letterSpacing', 'tracking', 'dimension'],
]);
const HEADER_TEXT =
  'GENERATED FILE. Do not edit by hand. Source: src/ui/tokens/tokens.json. Regenerate with: npm run tokens:generate';

/* ------------------------------------------------------------------ */
/* Duplicate key detection (JSON.parse silently keeps the last value). */

/**
 * @param {string} text
 * @returns {string[]}
 */
export function findDuplicateKeys(text) {
  /** @type {string[]} */
  const errors = [];
  /** @type {{ keys: Set<string>, path: string[], isObject: boolean, pendingKey: string | null }[]} */
  const stack = [];
  let i = 0;
  /** @type {string | null} */
  let lastString = null;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"') {
      let j = i + 1;
      let value = '';
      while (j < text.length && text[j] !== '"') {
        if (text[j] === '\\') {
          value += text.slice(j, j + 2);
          j += 2;
        } else {
          value += text.charAt(j);
          j += 1;
        }
      }
      lastString = value;
      i = j + 1;
      continue;
    }
    const top = stack.at(-1);
    if (ch === ':' && top?.isObject && lastString !== null) {
      if (top.keys.has(lastString)) {
        errors.push(`duplicate key "${lastString}" in ${top.path.join('.') || '(root)'}`);
      }
      top.keys.add(lastString);
      top.pendingKey = lastString;
    } else if (ch === '{' || ch === '[') {
      const parentPath = top
        ? [...top.path, ...(top.isObject && top.pendingKey !== null ? [top.pendingKey] : [])]
        : [];
      stack.push({ keys: new Set(), path: parentPath, isObject: ch === '{', pendingKey: null });
    } else if (ch === '}' || ch === ']') {
      stack.pop();
    }
    if (ch !== ' ' && ch !== '\n' && ch !== '\r' && ch !== '\t') lastString = ch === ':' ? lastString : null;
    i += 1;
  }
  return errors;
}

/* ------------------------------------------------------------------ */
/* Reading the token tree.                                             */

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {Record<string, unknown>} root
 * @param {string[]} errors
 * @returns {Token[]}
 */
function collectTokens(root, errors) {
  /** @type {Token[]} */
  const tokens = [];
  for (const key of Object.keys(root)) {
    if (key.startsWith('$')) continue;
    if (!TIERS.includes(key)) errors.push(`${key}: unknown tier (expected one of ${TIERS.join(', ')})`);
  }
  /**
   * @param {unknown} node
   * @param {string[]} path
   * @param {string | undefined} inheritedType
   */
  const walk = (node, path, inheritedType) => {
    const at = path.join('.');
    if (!isObject(node)) {
      errors.push(`${at}: expected a group or a token object`);
      return;
    }
    const groupType = typeof node.$type === 'string' ? node.$type : inheritedType;
    if ('$value' in node) {
      const type = groupType;
      if (type === undefined) {
        errors.push(`${at}: missing $type`);
        return;
      }
      if (!SUPPORTED_TYPES.includes(/** @type {TokenType} */ (type))) {
        errors.push(`${at}: unsupported $type "${type}"`);
        return;
      }
      const ext = isObject(node.$extensions) ? node.$extensions[EXTENSION] : undefined;
      const responsive = isObject(ext) && isObject(ext.responsive) ? ext.responsive : {};
      tokens.push({
        path: at,
        tier: path[0] ?? '',
        type: /** @type {TokenType} */ (type),
        value: node.$value,
        description: typeof node.$description === 'string' ? node.$description : undefined,
        responsive,
      });
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      if (!NAME.test(key)) {
        errors.push(`${at}: invalid name "${key}" (use lower-case kebab case)`);
        continue;
      }
      walk(child, [...path, key], groupType);
    }
  };
  for (const tier of TIERS) {
    if (tier in root) walk(root[tier], [tier], undefined);
  }
  return tokens;
}

/* ------------------------------------------------------------------ */
/* Value validation.                                                   */

const COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const DIMENSION = /^(?:0|-?\d+(?:\.\d+)?(?:px|rem|em|%))$/;
const DURATION = /^\d+(?:\.\d+)?ms$/;

/**
 * @param {unknown} value
 * @returns {string | null} the referenced path, or null
 */
function referenceOf(value) {
  if (typeof value !== 'string') return null;
  const match = REFERENCE.exec(value);
  return match?.[1] ?? null;
}

/**
 * Validates a literal (non-reference) value. Returns a problem description or null.
 * @param {TokenType} type
 * @param {unknown} value
 * @returns {string | null}
 */
function literalProblem(type, value) {
  switch (type) {
    case 'color':
      return typeof value === 'string' && COLOR.test(value) ? null : 'invalid color value';
    case 'dimension':
      return typeof value === 'string' && DIMENSION.test(value) ? null : 'invalid dimension value';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) ? null : 'invalid number value';
    case 'fontWeight':
      return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 1000
        ? null
        : 'invalid fontWeight value (integer 1 to 1000)';
    case 'fontFamily':
      return (typeof value === 'string' && value.trim() !== '') ||
        (Array.isArray(value) &&
          value.length > 0 &&
          value.every((v) => typeof v === 'string' && v.trim() !== ''))
        ? null
        : 'invalid fontFamily value';
    case 'duration':
      return typeof value === 'string' && DURATION.test(value)
        ? null
        : 'invalid duration value (milliseconds)';
    case 'cubicBezier':
      return Array.isArray(value) &&
        value.length === 4 &&
        value.every((v) => typeof v === 'number' && Number.isFinite(v)) &&
        [value[0], value[2]].every((x) => x >= 0 && x <= 1)
        ? null
        : 'invalid cubicBezier value';
    case 'shadow': {
      if (!isObject(value)) return 'invalid shadow value';
      const { color, offsetX, offsetY, blur, spread } = value;
      if (typeof color !== 'string' || !COLOR.test(color)) return 'invalid shadow color';
      return [offsetX, offsetY, blur, spread].every((d) => typeof d === 'string' && DIMENSION.test(d))
        ? null
        : 'invalid shadow dimension';
    }
    case 'typography':
      return isObject(value) ? null : 'invalid typography value';
    case 'string':
      return typeof value === 'string' ? null : 'invalid string value';
  }
}

/* ------------------------------------------------------------------ */
/* Names and CSS rendering.                                            */

/**
 * @param {string} path
 * @returns {string | null} custom property name, or null for build-time-only tokens
 */
export function cssNameOf(path) {
  const [tier, ...rest] = path.split('.');
  if (tier === 'breakpoint') return null;
  if (tier === 'primitive') return `--cc-ref-${rest.join('-')}`;
  if (tier === 'layout') return `--cc-layout-${rest.join('-')}`;
  if (rest[0] === 'typography') return `--cc-type-${rest.slice(1).join('-')}`;
  return `--cc-${rest.join('-')}`;
}

/** @param {number} n */
const trim = (n) => String(Number(n.toFixed(4)));

/** @param {string} px */
function pxToRem(px) {
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(px);
  return match?.[1] === undefined ? px : `${trim(Number(match[1]) / 16)}rem`;
}

/**
 * @param {TokenType} type
 * @param {unknown} value literal value, already validated
 * @param {boolean} typographyMetric font size and line height are emitted in rem
 */
function literalCss(type, value, typographyMetric = false) {
  switch (type) {
    case 'fontFamily': {
      const list = Array.isArray(value) ? value : [value];
      return list
        .map((name) => (GENERIC_FAMILIES.has(String(name)) ? String(name) : `'${String(name)}'`))
        .join(', ');
    }
    case 'cubicBezier':
      return `cubic-bezier(${/** @type {number[]} */ (value).join(', ')})`;
    case 'shadow': {
      const s = /** @type {Record<string, string>} */ (value);
      return `${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${s.color}`;
    }
    case 'dimension':
      return typographyMetric ? pxToRem(String(value)) : String(value);
    default:
      return String(value);
  }
}

/* ------------------------------------------------------------------ */
/* Build.                                                              */

/**
 * @param {string} text tokens.json contents
 * @returns {BuildResult}
 */
export function buildTokens(text) {
  /** @type {string[]} */
  const errors = [];
  /** @type {unknown} */
  let root;
  try {
    root = JSON.parse(text);
  } catch (error) {
    return { ok: false, errors: [`invalid JSON: ${error instanceof Error ? error.message : String(error)}`] };
  }
  errors.push(...findDuplicateKeys(text));
  if (!isObject(root)) return { ok: false, errors: ['invalid JSON: the root must be an object'] };

  const tokens = collectTokens(root, errors);
  const byPath = new Map(tokens.map((t) => [t.path, t]));

  // Breakpoints (build-time only).
  /** @type {Record<string, string>} */
  const breakpoints = {};
  for (const t of tokens.filter((x) => x.tier === 'breakpoint')) {
    const value = String(t.value);
    if (t.type !== 'dimension' || !/^\d+(?:\.\d+)?px$/.test(value)) {
      errors.push(`${t.path}: breakpoints must be dimension tokens in px`);
      continue;
    }
    breakpoints[t.path.split('.').slice(1).join('-')] = `${trim(parseFloat(value) / 16)}em`;
  }
  const breakpointOrder = Object.keys(breakpoints).sort(
    (a, b) => parseFloat(breakpoints[a] ?? '0') - parseFloat(breakpoints[b] ?? '0'),
  );

  /**
   * Resolve a reference to its final literal value, detecting cycles.
   * @param {string} target
   * @param {string[]} chain
   * @returns {{ token: Token, value: unknown } | null}
   */
  const resolve = (target, chain) => {
    if (chain.includes(target)) {
      errors.push(`${chain[0]}: circular reference ${[...chain, target].join(' -> ')}`);
      return null;
    }
    const token = byPath.get(target);
    if (!token) {
      errors.push(`${chain.at(-1)}: missing reference {${target}}`);
      return null;
    }
    const next = referenceOf(token.value);
    return next === null ? { token, value: token.value } : resolve(next, [...chain, target]);
  };

  /**
   * Validate a value (literal or reference) for an expected type and return its CSS.
   * @param {string} owner path used in messages
   * @param {TokenType} type expected type
   * @param {unknown} value
   * @param {boolean} metric
   * @returns {{ css: string, resolved: string } | null}
   */
  const valueCss = (owner, type, value, metric) => {
    const ref = referenceOf(value);
    if (ref !== null) {
      const hit = resolve(ref, [owner]);
      if (!hit) return null;
      if (hit.token.type !== type) {
        errors.push(`${owner}: type mismatch, {${ref}} is ${hit.token.type} but ${type} is expected`);
        return null;
      }
      const name = cssNameOf(ref);
      if (name === null) {
        errors.push(`${owner}: {${ref}} is a build-time token and cannot be referenced`);
        return null;
      }
      const target = valueCss(ref, type, hit.value, metric);
      return target ? { css: `var(${name})`, resolved: target.resolved } : null;
    }
    if (type === 'fontFamily' && Array.isArray(value) && value.some((v) => referenceOf(v) !== null)) {
      const parts = value.map((v, index) => valueCss(`${owner}[${index}]`, 'fontFamily', v, metric));
      if (parts.some((p) => p === null)) return null;
      const ok = /** @type {{ css: string, resolved: string }[]} */ (parts);
      return { css: ok.map((p) => p.css).join(', '), resolved: ok.map((p) => p.resolved).join(', ') };
    }
    const problem = literalProblem(type, value);
    if (problem) {
      errors.push(`${owner}: ${problem}: ${JSON.stringify(value)}`);
      return null;
    }
    const css = literalCss(type, value, metric);
    return { css, resolved: css };
  };

  /** @type {CssEntry[]} */
  const entries = [];
  for (const token of tokens) {
    const base = cssNameOf(token.path);
    if (base === null) continue;
    for (const bp of Object.keys(token.responsive)) {
      if (!(bp in breakpoints))
        errors.push(`${token.path}: undeclared breakpoint "${bp}" in responsive overrides`);
    }
    if (token.type === 'typography') {
      const tokenValue = referenceOf(token.value) === null ? token.value : null;
      if (!isObject(tokenValue)) {
        errors.push(`${token.path}: typography tokens need an object value`);
        continue;
      }
      for (const [field, suffix, partType] of TYPOGRAPHY_PARTS) {
        if (!(field in tokenValue)) {
          errors.push(`${token.path}: typography is missing ${field}`);
          continue;
        }
        const metric = field === 'fontSize' || field === 'lineHeight';
        const out = valueCss(`${token.path}.${field}`, partType, tokenValue[field], metric);
        if (!out) continue;
        /** @type {Record<string, string>} */
        const responsive = {};
        for (const [bp, override] of Object.entries(token.responsive)) {
          if (isObject(override) && field in override) {
            const r = valueCss(`${token.path}.${field}@${bp}`, partType, override[field], metric);
            if (r) responsive[bp] = r.css;
          }
        }
        entries.push({
          name: `${base}-${suffix}`,
          path: `${token.path}.${field}`,
          tier: token.tier,
          type: partType,
          value: out.css,
          resolved: out.resolved,
          description: token.description,
          responsive,
        });
      }
      continue;
    }
    const out = valueCss(token.path, token.type, token.value, false);
    if (!out) continue;
    /** @type {Record<string, string>} */
    const responsive = {};
    for (const [bp, override] of Object.entries(token.responsive)) {
      const r = valueCss(`${token.path}@${bp}`, token.type, override, false);
      if (r) responsive[bp] = r.css;
    }
    entries.push({
      name: base,
      path: token.path,
      tier: token.tier,
      type: token.type,
      value: out.css,
      resolved: out.resolved,
      description: token.description,
      responsive,
    });
  }

  // Naming conflicts: two source paths must never produce the same custom property.
  /** @type {Map<string, string>} */
  const seen = new Map();
  for (const entry of entries) {
    const previous = seen.get(entry.name);
    if (previous !== undefined) {
      errors.push(`naming conflict: ${previous} and ${entry.path} both produce ${entry.name}`);
    }
    seen.set(entry.name, entry.path);
  }

  // Languages whose script must never be letter-spaced (cursive joining).
  const rootExt = isObject(root.$extensions) ? root.$extensions[EXTENSION] : undefined;
  /** @type {unknown[]} */
  const declaredLanguages =
    isObject(rootExt) && Array.isArray(rootExt.zeroLetterSpacingLanguages)
      ? rootExt.zeroLetterSpacingLanguages
      : [];
  /** @type {string[]} */
  const zeroTracking = [];
  for (const lang of declaredLanguages) {
    if (typeof lang === 'string' && /^[a-z]{2,3}$/.test(lang)) zeroTracking.push(lang);
    else
      errors.push(
        `$extensions.${EXTENSION}.zeroLetterSpacingLanguages: invalid language code ${JSON.stringify(lang)}`,
      );
  }

  if (errors.length > 0) return { ok: false, errors: [...new Set(errors)] };

  const css = renderCss(entries, breakpoints, breakpointOrder, zeroTracking);
  const outputErrors = validateGeneratedCss(css);
  if (outputErrors.length > 0) return { ok: false, errors: outputErrors.map((e) => `generated CSS: ${e}`) };
  return { ok: true, css, ts: renderTs(entries, breakpoints, breakpointOrder), breakpoints, entries };
}

/**
 * @param {CssEntry[]} entries
 * @param {Record<string, string>} breakpoints
 * @param {string[]} order
 * @param {string[]} zeroTrackingLanguages
 */
function renderCss(entries, breakpoints, order, zeroTrackingLanguages) {
  const lines = [`/* ${HEADER_TEXT} */`, '', ':root {'];
  for (const e of entries) lines.push(`  ${e.name}: ${e.value};`);
  lines.push('}');
  for (const bp of order) {
    const overrides = entries.filter((e) => bp in e.responsive);
    if (overrides.length === 0) continue;
    lines.push('', `@media (width >= ${breakpoints[bp]}) {`, '  :root {');
    for (const e of overrides) lines.push(`    ${e.name}: ${e.responsive[bp]};`);
    lines.push('  }', '}');
  }
  const tracking = entries.filter((e) => e.name.startsWith('--cc-type-') && e.name.endsWith('-tracking'));
  if (zeroTrackingLanguages.length > 0 && tracking.length > 0) {
    const selector = zeroTrackingLanguages.map((lang) => `[lang|='${lang}']`).join(',\n');
    lines.push('', `${selector} {`);
    for (const e of tracking) lines.push(`  ${e.name}: 0em;`);
    lines.push('}');
  }
  return `${lines.join('\n')}\n`;
}

/**
 * @param {CssEntry[]} entries
 * @param {Record<string, string>} breakpoints
 * @param {string[]} order
 */
function renderTs(entries, breakpoints, order) {
  const list = entries.map((e) => {
    /** @type {Record<string, unknown>} */
    const item = {
      name: e.name,
      path: e.path,
      tier: e.tier,
      type: e.type,
      value: e.value,
      resolved: e.resolved,
    };
    if (e.description !== undefined) item.description = e.description;
    if (Object.keys(e.responsive).length > 0) item.responsive = e.responsive;
    return `  ${JSON.stringify(item)},`;
  });
  const bps = order.map((bp) => `  ${JSON.stringify(bp)}: ${JSON.stringify(breakpoints[bp])},`);
  const media = order.map(
    (bp) => `  ${JSON.stringify(bp)}: ${JSON.stringify(`(width >= ${breakpoints[bp]})`)},`,
  );
  return [
    `// ${HEADER_TEXT}`,
    '',
    `export type TokenType = ${SUPPORTED_TYPES.map((t) => `'${t}'`).join(' | ')};`,
    '',
    'export interface DesignToken {',
    '  /** CSS custom property name. */',
    '  readonly name: string;',
    '  /** Source path in tokens.json. */',
    '  readonly path: string;',
    '  readonly tier: string;',
    '  readonly type: TokenType;',
    '  /** Value as emitted in tokens.css (may reference another token). */',
    '  readonly value: string;',
    '  /** Fully resolved value, for documentation. */',
    '  readonly resolved: string;',
    '  readonly description?: string;',
    '  /** Overrides by breakpoint name. */',
    '  readonly responsive?: Readonly<Record<string, string>>;',
    '}',
    '',
    'export const tokens: readonly DesignToken[] = [',
    ...list,
    '];',
    '',
    '/** Breakpoints in em. Use them in media queries as written; custom properties cannot be used there. */',
    'export const breakpoints = {',
    ...bps,
    '} as const;',
    '',
    'export const mediaQueries = {',
    ...media,
    '} as const;',
    '',
    'export type BreakpointName = keyof typeof breakpoints;',
    '',
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Output and source checks.                                           */

/**
 * Structural checks on generated CSS: balanced braces, terminated declarations
 * and no reference to an undefined custom property.
 * @param {string} css
 * @returns {string[]}
 */
export function validateGeneratedCss(css) {
  /** @type {string[]} */
  const errors = [];
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  for (const ch of withoutComments) {
    if (ch === '{') depth += 1;
    if (ch === '}') depth -= 1;
    if (depth < 0) break;
  }
  if (depth !== 0) errors.push('unbalanced braces');
  const defined = new Set([...withoutComments.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const match of withoutComments.matchAll(/var\((--[a-z0-9-]+)\)/g)) {
    if (!defined.has(match[1])) errors.push(`reference to undefined custom property ${match[1]}`);
  }
  for (const line of withoutComments.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('--') && !trimmed.endsWith(';'))
      errors.push(`unterminated declaration: ${trimmed}`);
  }
  return [...new Set(errors)];
}

/**
 * Every width in a media query must be a declared breakpoint.
 * @param {string} css
 * @param {string} file
 * @param {Record<string, string>} declared breakpoint name to em value
 * @returns {string[]}
 */
export function findUndeclaredBreakpoints(css, file, declared) {
  const allowed = new Set(Object.values(declared).map((v) => parseFloat(v)));
  const list = Object.entries(declared)
    .map(([name, value]) => `${name} ${value}`)
    .join(', ');
  /** @type {string[]} */
  const errors = [];
  for (const media of css.matchAll(/@media([^{]+)\{/g)) {
    const query = media[1] ?? '';
    for (const m of query.matchAll(
      /(?:width\s*(?::|[<>]=?)\s*([\d.]+(?:px|r?em)))|(?:([\d.]+(?:px|r?em))\s*[<>]=?\s*width)/g,
    )) {
      const raw = m[1] ?? m[2] ?? '';
      const n = parseFloat(raw);
      const em = raw.endsWith('px') ? n / 16 : n;
      if (!allowed.has(em)) {
        errors.push(`${file}: media query uses ${raw}, which is not a declared breakpoint (${list})`);
      }
    }
  }
  return errors;
}
