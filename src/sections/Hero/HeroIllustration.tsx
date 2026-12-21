export type HeroIllustrationKind = 'stock' | 'market' | 'port';

/**
 * Original line illustrations for the hero, drawn for this project. They
 * stand in for photography until licensed images exist, so the hero
 * never shows an unlicensed photo. Decorative: the slide text carries the meaning.
 */
export function HeroIllustration({ kind }: { readonly kind: HeroIllustrationKind }) {
  return (
    <svg
      viewBox="0 0 480 200"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 172 H472" opacity="0.5" />
      {kind === 'port' ? (
        <>
          <path d="M300 172 V40 H408 M408 40 V64 M332 40 L300 72 M300 72 H340" />
          <path d="M392 64 h32 v20 h-32 z" />
          <path d="M228 150 H468 L452 172 H244 Z" />
          <path d="M260 150 v-22 h40 v22 M308 150 v-30 h44 v30 M360 150 v-22 h40 v22" />
        </>
      ) : null}
      <g transform={kind === 'port' ? 'translate(8 0)' : 'translate(40 0)'}>
        <path d="M20 160 c0-22 8-30 30-34 l30-26 c8-6 18-9 28-9 h70 c12 0 22 4 30 12 l24 24 c22 2 34 10 34 33 v12 H20 z" />
        <circle cx="70" cy="168" r="16" />
        <circle cx="200" cy="168" r="16" />
        <path d="M92 104 l-20 22 h66 v-26 h-30 c-6 0 -12 1 -16 4 z M146 100 v26 h58 l-18 -18 c-5 -5 -11 -8 -18 -8 z" />
      </g>
      {kind === 'market' ? (
        <g transform="translate(270 18)">
          <path d="M16 154 v-32 c0-10 6-18 16-20 l18-30 c4-6 10-9 17-9 h72 c10 0 18 6 22 14 l14 28 c12 3 18 10 18 22 v27 z" />
          <circle cx="56" cy="160" r="14" />
          <circle cx="150" cy="160" r="14" />
          <path d="M60 104 l14-24 h28 v24 z M110 80 h30 l12 24 h-42 z" />
        </g>
      ) : null}
      {kind === 'stock' ? (
        <g transform="translate(300 40)" opacity="0.7">
          <path d="M10 124 c0-14 6-20 22-24 l20-18 c6-4 12-6 20-6 h46 c8 0 15 3 20 8 l16 16 c14 2 22 8 22 22 v8 H10 z" />
          <circle cx="44" cy="130" r="11" />
          <circle cx="132" cy="130" r="11" />
        </g>
      ) : null}
    </svg>
  );
}
