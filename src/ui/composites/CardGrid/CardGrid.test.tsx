import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CardGrid, CardGridItem } from './CardGrid';

describe('CardGrid', () => {
  it('renders a labelled list of items', () => {
    render(
      <CardGrid label="Featured vehicles">
        <CardGridItem>2024 Suzuki Swift Hybrid</CardGridItem>
        <CardGridItem>2021 Toyota Land Cruiser Prado TX</CardGridItem>
      </CardGrid>,
    );
    const list = screen.getByRole('list', { name: 'Featured vehicles' });
    expect(list.tagName).toBe('UL');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('can be labelled by a visible heading', () => {
    render(
      <>
        <h2 id="arrivals">New arrivals</h2>
        <CardGrid labelledBy="arrivals">
          <CardGridItem>2024 Suzuki Swift Hybrid</CardGridItem>
        </CardGrid>
      </>,
    );
    expect(screen.getByRole('list', { name: 'New arrivals' })).toBeInTheDocument();
  });

  it('marks the list busy while results load', () => {
    const { rerender } = render(
      <CardGrid label="Search results" isBusy>
        <CardGridItem>2024 Suzuki Swift Hybrid</CardGridItem>
      </CardGrid>,
    );
    expect(screen.getByRole('list')).toHaveAttribute('aria-busy', 'true');
    rerender(
      <CardGrid label="Search results">
        <CardGridItem>2024 Suzuki Swift Hybrid</CardGridItem>
      </CardGrid>,
    );
    expect(screen.getByRole('list')).not.toHaveAttribute('aria-busy');
  });
});
