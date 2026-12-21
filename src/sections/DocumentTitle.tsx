import { useEffect } from 'react';
import { defineMessages, useIntl } from 'react-intl';

const messages = defineMessages<{ title: { page: string } }>({
  title: { id: 'page.documentTitle', defaultMessage: '{page} | CarChief' },
});

/** Sets the browser tab title for a page (WCAG 2.4.2). Renders nothing. */
export function DocumentTitle({ page }: { readonly page: string }) {
  const intl = useIntl();
  const title = intl.formatMessage(messages.title, { page });
  useEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}
