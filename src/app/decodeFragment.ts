/**
 * The element id in an address fragment, or null when it names none. Anyone
 * can write an address, so an invalid escape such as `#%` is ignored: decoding
 * it unguarded would throw and take the whole page down.
 */
export function decodeFragment(hash: string): string | null {
  try {
    const id = decodeURIComponent(hash.replace(/^#/, ''));
    return id === '' ? null : id;
  } catch {
    return null;
  }
}
