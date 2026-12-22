import { useMemo } from 'react';
import { useIntl } from 'react-intl';

/**
 * Localised country name for an ISO 3166-1 code, from the browser's own
 * locale data (Intl.DisplayNames), so no country list needs translating.
 * Falls back to the code when the runtime has no name for it.
 */
export function useCountryName(): (code: string) => string {
  const { locale } = useIntl();
  return useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: 'region', fallback: 'code' });
    return (code: string) => names.of(code) ?? code;
  }, [locale]);
}
