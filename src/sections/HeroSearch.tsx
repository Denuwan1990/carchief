import { useIntl } from 'react-intl';

import {
  AppliedSearchProvider,
  SearchPanel,
  SearchResultsSection,
  useSearchTitle,
} from '@/features/inventory-search';
import { Container } from '@/ui';

import { DocumentTitle } from './DocumentTitle';
import { Hero, type HeroProps } from './Hero/Hero';
import styles from './HeroSearch.module.css';
import { heroMessages } from './messages';

/** The browser tab names the applied search; without one it names the homepage. */
function HomeTitle() {
  const intl = useIntl();
  const search = useSearchTitle();
  return <DocumentTitle page={search ?? intl.formatMessage(heroMessages.h1)} />;
}

/**
 * Hero, the search panel joined to it (the panel never rotates) and
 * the results for the search in the URL, which also names the browser tab. One provider
 * reads the URL for all of them.
 */
export function HeroSearch({ photos }: HeroProps) {
  return (
    <AppliedSearchProvider>
      <HomeTitle />
      <Hero photos={photos} />
      <div className={styles.joined}>
        <Container>
          <SearchPanel />
        </Container>
      </div>
      <SearchResultsSection />
    </AppliedSearchProvider>
  );
}
