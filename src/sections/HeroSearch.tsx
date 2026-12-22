import { AppliedSearchProvider, SearchPanel, SearchResultsSection } from '@/features/inventory-search';
import { Container } from '@/ui';

import { Hero, type HeroProps } from './Hero/Hero';
import styles from './HeroSearch.module.css';

/**
 * Hero, the search panel joined to it (the panel never rotates) and
 * the results for the search in the URL. One provider reads the URL for all three.
 */
export function HeroSearch({ photos }: HeroProps) {
  return (
    <AppliedSearchProvider>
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
