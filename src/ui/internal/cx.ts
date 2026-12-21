/**
 * Joins class names and drops empty values. CSS Module lookups are typed as
 * `string | undefined` (noUncheckedIndexedAccess), and React Aria components
 * require a string, so every composed class name goes through this helper.
 */
export function cx(...classNames: readonly (string | false | null | undefined)[]): string {
  return classNames.filter(Boolean).join(' ');
}
