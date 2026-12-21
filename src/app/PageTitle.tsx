import { useEffect } from 'react';
import { defineMessages, useIntl } from 'react-intl';

const messages = defineMessages<{ documentTitle: { page: string } }>({
  documentTitle: { id: 'app.documentTitle', defaultMessage: '{page} | CarChief' },
});

/**
 * Sets the document title for the current page. index.html keeps a static
 * title for the first paint, so the title is written directly rather than by
 * rendering a second <title> element.
 */
export function PageTitle({ page }: { readonly page: string }) {
  const intl = useIntl();
  const title = intl.formatMessage(messages.documentTitle, { page });
  useEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}
