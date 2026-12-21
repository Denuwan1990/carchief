import type { CSSProperties, ReactNode } from 'react';

import { breakpoints, tokens, type DesignToken } from '../tokens';
import styles from './TokenDocs.module.css';

/**
 * Documentation helpers for the Foundations stories. Every value shown comes
 * from the generated token list, so Storybook can never drift from tokens.json.
 */

export function tokensWhere(prefix: string): readonly DesignToken[] {
  return tokens.filter((token) => token.name.startsWith(prefix));
}

const cssVar = (token: DesignToken) => `var(${token.name})`;

interface TokenTableProps {
  readonly caption: string;
  readonly items: readonly DesignToken[];
  readonly preview?: (token: DesignToken) => ReactNode;
}

export function TokenTable({ caption, items, preview }: TokenTableProps) {
  return (
    <div className={styles.scroller} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.table}>
        <caption className={styles.caption}>{caption}</caption>
        <thead>
          <tr>
            {preview ? <th scope="col">Preview</th> : null}
            <th scope="col">Custom property</th>
            <th scope="col">Value</th>
            <th scope="col">Resolved</th>
            <th scope="col">Responsive</th>
          </tr>
        </thead>
        <tbody>
          {items.map((token) => (
            <tr key={token.name}>
              {preview ? <td>{preview(token)}</td> : null}
              <td>
                <code>{token.name}</code>
                {token.description ? <span className={styles.note}>{token.description}</span> : null}
              </td>
              <td>
                <code>{token.value}</code>
              </td>
              <td>
                <code>{token.resolved}</code>
              </td>
              <td>
                {token.responsive
                  ? Object.entries(token.responsive).map(([bp, value]) => (
                      <code key={bp} className={styles.responsive}>
                        {`${bp} (${breakpoints[bp as keyof typeof breakpoints]}): ${value}`}
                      </code>
                    ))
                  : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const ColourSwatch = ({ token }: { readonly token: DesignToken }) => (
  <span className={styles.swatch} style={{ backgroundColor: cssVar(token) }} aria-hidden="true" />
);

export const SpaceBar = ({ token }: { readonly token: DesignToken }) => (
  <span className={styles.bar} style={{ inlineSize: cssVar(token) }} aria-hidden="true" />
);

export const RadiusBox = ({ token }: { readonly token: DesignToken }) => (
  <span className={styles.box} style={{ borderRadius: cssVar(token) }} aria-hidden="true" />
);

export const ShadowBox = ({ token }: { readonly token: DesignToken }) => (
  <span className={styles.box} style={{ boxShadow: cssVar(token) }} aria-hidden="true" />
);

/** Renders one typography role from its five generated custom properties. */
export function TypeSample({
  variant,
  children,
}: {
  readonly variant: string;
  readonly children: ReactNode;
}) {
  const style: CSSProperties = {
    fontFamily: `var(--cc-type-${variant}-family)`,
    fontSize: `var(--cc-type-${variant}-size)`,
    lineHeight: `var(--cc-type-${variant}-line-height)`,
    fontWeight: `var(--cc-type-${variant}-weight)`,
    letterSpacing: `var(--cc-type-${variant}-tracking)`,
  };
  return (
    <p className={styles.typeSample} style={style} data-variant={variant}>
      {children}
    </p>
  );
}

export const typographyRoles = [
  ...new Set(
    tokensWhere('--cc-type-').map((t) =>
      t.name.replace('--cc-type-', '').replace(/-(family|size|line-height|weight|tracking)$/, ''),
    ),
  ),
];

export const docStyles = styles;
