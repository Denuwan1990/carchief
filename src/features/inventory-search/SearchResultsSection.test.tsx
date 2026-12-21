import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { LocalInventorySource, type InventoryQuery, type SearchResult } from '@/services';
import { renderInApp } from '@/test/renderApp';

import { AppliedSearchProvider } from './AppliedSearchProvider';
import { SearchPanel } from './SearchPanel';
import { SearchResultsSection } from './SearchResultsSection';

const section = (
  <AppliedSearchProvider>
    <SearchResultsSection />
  </AppliedSearchProvider>
);

const location = () => screen.getByTestId('location').textContent;

/** Fails the first search, then answers like the local source. */
class FlakySource extends LocalInventorySource {
  private failures = 1;
  override search(query: InventoryQuery, signal?: AbortSignal): Promise<SearchResult> {
    if (this.failures > 0) {
      this.failures -= 1;
      return Promise.reject(new Error('unavailable'));
    }
    return super.search(query, signal);
  }
}

describe('SearchResultsSection', () => {
  it('renders nothing on the plain home page', () => {
    renderInApp(section);
    expect(screen.queryByRole('heading', { name: 'Search results' })).not.toBeInTheDocument();
  });

  it('shows the count, applied filter chips and the matching vehicles', async () => {
    renderInApp(section, { route: '/?make=Toyota' });
    expect(screen.getByRole('heading', { name: 'Search results', level: 2 })).toBeVisible();
    expect(await screen.findByText(/^\d+ vehicles? match$/)).toBeVisible();
    const chips = screen.getByRole('group', { name: 'Applied filters' });
    expect(within(chips).getByText('Make: Toyota')).toBeVisible();
    const grid = screen.getByRole('list', { name: 'Search results' });
    expect(within(grid).getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(0);
  });

  it('removes a filter with a new history entry', async () => {
    const user = userEvent.setup();
    renderInApp(section, { route: '/?make=Toyota&yearFrom=2020' });
    await user.click(await screen.findByRole('button', { name: 'Remove filter Year: from 2020' }));
    expect(location()).toBe('/?make=Toyota');
  });

  it('changes the sort order through the URL', async () => {
    const user = userEvent.setup();
    renderInApp(section, { route: '/?make=Toyota' });
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Sort by' }), 'priceLowToHigh');
    expect(location()).toBe('/?make=Toyota&sort=priceLowToHigh');
  });

  it('confirms an exact stock ID match', async () => {
    renderInApp(section, { route: '/?q=STK165047' });
    // The stock ID is wrapped in Unicode isolates so it stays left to right inside Arabic text.
    expect(await screen.findByText('Exact stock ID match: \u2068STK165047\u2069')).toBeVisible();
  });

  it('never leaves a silent zero: the empty state offers recovery', async () => {
    renderInApp(section, { route: '/?q=nothing-like-this' });
    expect(await screen.findByRole('heading', { name: 'No vehicles match your search' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Remove the last filter' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Find a Car for Me' })).toHaveAttribute(
      'href',
      '/info/find-a-car',
    );
  });

  it('keeps the search after an error and retries', async () => {
    const user = userEvent.setup();
    renderInApp(section, { route: '/?make=Toyota', inventorySource: new FlakySource() });
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/^\d+ vehicles? match$/)).toBeVisible();
    expect(location()).toBe('/?make=Toyota');
  });

  it('explains a corrected link once, even when nothing valid was left', async () => {
    renderInApp(section, { route: '/?colour=red' });
    expect(await screen.findByRole('heading', { name: 'We adjusted your search link' })).toBeVisible();
    await waitFor(() => {
      expect(location()).toBe('/');
    });
  });

  it('Clear search ends the search and puts focus in the empty search field', async () => {
    const user = userEvent.setup();
    renderInApp(
      <AppliedSearchProvider>
        <SearchPanel />
        <SearchResultsSection />
      </AppliedSearchProvider>,
      { route: '/?q=STK165047' },
    );
    await user.click(await screen.findByRole('link', { name: 'Clear search' }));
    expect(location()).toBe('/');
    expect(screen.queryByRole('heading', { level: 2, name: /result/i })).not.toBeInTheDocument();
    const field = screen.getByRole('combobox', { name: 'Stock ID, make or model' });
    expect(field).toHaveValue('');
    await waitFor(() => {
      expect(field).toHaveFocus();
    });
  });
});
