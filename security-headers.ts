/**
 * Response headers for the built application. `vite preview` sends them, so
 * every browser test runs under them. Nothing sets them in production until a
 * host does: docs/security.md lists each header, its purpose and its owner.
 *
 * HSTS is not here. It belongs to the host, because browsers remember it.
 */

/** The one inline style in the page, from React Aria (usePress). Check it after each update of that package. */
const reactAriaStyleHash = "'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o='";

const contentSecurityPolicy = [
  "default-src 'none'",
  "script-src 'self'",
  `style-src 'self' ${reactAriaStyleHash}`,
  // `data:` is for the blurred placeholder of a hero picture.
  "img-src 'self' data:",
  "font-src 'self'",
  // Add the address of the API here when there is one.
  "connect-src 'self'",
  "manifest-src 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "require-trusted-types-for 'script'",
].join('; ');

export const securityHeaders: Record<string, string> = {
  'Content-Security-Policy': contentSecurityPolicy,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
