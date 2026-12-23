import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { LocalInventorySource, localReferenceData, type InventoryQuery, type SearchResult } from '@/services';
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
    expect(screen.getByRole('link', { name: 'Find a car for me' })).toHaveAttribute('href', '/find-a-car');
  });

  it('keeps the focus while Try again runs, then moves it to the heading of the results', async () => {
    const user = userEvent.setup();
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    class HeldSource extends LocalInventorySource {
      override async search(query: InventoryQuery, signal?: AbortSignal): Promise<SearchResult> {
        calls += 1;
        if (calls === 1) throw new Error('unavailable');
        await held;
        return super.search(query, signal);
      }
    }
    renderInApp(section, { route: '/?make=Toyota', inventorySource: new HeldSource() });
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('button', { name: /Try again/ })).toHaveFocus();
    release();
    expect(await screen.findByText(/^\d+ vehicles? match$/)).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Search results' })).toHaveFocus();
  });

  it('does not leave the old vehicles under a changed search that takes long', async () => {
    const user = userEvent.setup();
    let calls = 0;
    class SlowSource extends LocalInventorySource {
      override search(query: InventoryQuery, signal?: AbortSignal): Promise<SearchResult> {
        calls += 1;
        return calls === 1 ? super.search(query, signal) : new Promise(() => undefined);
      }
    }
    renderInApp(section, { route: '/?make=Toyota&yearFrom=2020', inventorySource: new SlowSource() });
    await user.click(await screen.findByRole('button', { name: 'Remove filter Year: from 2020' }));
    const grid = screen.getByRole('list', { name: 'Search results' });
    // A quick answer changes the vehicles without an empty moment in between.
    expect(within(grid).queryAllByRole('article').length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(grid).toHaveAttribute('aria-busy', 'true');
    });
    expect(within(grid).queryAllByRole('article')).toHaveLength(0);
    expect(screen.getByText('Loading vehicles')).toHaveRole('status');
  });

  it('keeps the search after an error and retries', async () => {
    const user = userEvent.setup();
    renderInApp(section, { route: '/?make=Toyota', inventorySource: new FlakySource() });
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/^\d+ vehicles? match$/)).toBeVisible();
    expect(location()).toBe('/?make=Toyota');
  });

  it('explains a corrected link once, even when nothing valid was left', async () => {
    renderInApp(section, { route: '/?make=Ferrari' });
    expect(await screen.findByRole('heading', { name: 'We adjusted your search link' })).toBeVisible();
    await waitFor(() => {
      expect(location()).toBe('/');
    });
  });

  it('says nothing about address keys that are not part of the search', async () => {
    renderInApp(section, { route: '/?paint=red&make=Honda' });
    await waitFor(() => {
      expect(location()).toBe('/?make=Honda');
    });
    expect(await screen.findByRole('heading', { level: 2, name: 'Search results' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'We adjusted your search link' })).not.toBeInTheDocument();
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

  it('shows a removable chip for each More filters value', async () => {
    const user = userEvent.setup();
    renderInApp(section, {
      route: '/?fuel=diesel%2Chybrid&steer=left&mileageMax=50000&discount=any&source=GB&location=AE',
    });
    const chips = await screen.findByRole('group', { name: 'Applied filters' });
    for (const label of [
      'Fuel: Diesel',
      'Fuel: Hybrid',
      'Left-hand drive',
      'Up to 50,000 km',
      'Any reduced price',
      'Sourced from United Kingdom',
      'Held in United Arab Emirates',
    ]) {
      expect(within(chips).getByText(label)).toBeVisible();
    }
    await user.click(screen.getByRole('button', { name: 'Remove filter Fuel: Hybrid' }));
    expect(location()).toBe('/?fuel=diesel&mileageMax=50000&steer=left&discount=any&source=GB&location=AE');
  });

  it('starts again at page 1 when a filter is removed or the sort changes', async () => {
    const user = userEvent.setup();
    renderInApp(section, { route: '/?make=Toyota&yearFrom=2015&page=2' });
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Sort by' }), 'newestYear');
    expect(location()).toBe('/?make=Toyota&yearFrom=2015&sort=newestYear');
    await user.click(await screen.findByRole('button', { name: 'Remove filter Year: from 2015' }));
    expect(location()).toBe('/?make=Toyota&sort=newestYear');
  });

  it('pages through all stock with links and reports the range shown', async () => {
    const user = userEvent.setup();
    renderInApp(section, { route: '/?browse=all' });
    const pages = await screen.findByRole('navigation', { name: 'Results pages' });
    expect(within(pages).getByRole('link', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Showing 1 to 12 of 16')).toBeVisible();
    await user.click(within(pages).getByRole('link', { name: 'Next page' }));
    expect(location()).toBe('/?browse=all&page=2');
    expect(await screen.findByText('Showing 13 to 16 of 16')).toBeVisible();
    expect(within(screen.getByRole('list', { name: 'All stock' })).getAllByRole('listitem')).toHaveLength(4);
  });

  it('corrects a page past the end to the last page without a new history entry', async () => {
    renderInApp(section, { route: '/?browse=all&page=9' });
    // The address is corrected first and the page is then shown, so wait in that order.
    await waitFor(() => {
      expect(location()).toBe('/?browse=all&page=2');
    });
    expect(await screen.findByText('Showing 13 to 16 of 16')).toBeVisible();
  });

  it('shows no page links when every result fits on one page', async () => {
    renderInApp(section, { route: '/?make=Toyota' });
    await screen.findByText(/^\d+ vehicles? match$/);
    expect(screen.queryByRole('navigation', { name: 'Results pages' })).not.toBeInTheDocument();
  });

  it('names the vehicle in the address when the service finds it by its digits', async () => {
    const local = localReferenceData();
    const catalogue = { ...local.catalogue, stockIds: undefined };
    renderInApp(section, {
      route: '/?q=165047&make=Honda&sort=newestYear&utm_source=mail',
      referenceData: { ...local, catalogue },
    });
    await waitFor(() => {
      expect(location()).toBe('/?q=STK165047&sort=newestYear&utm_source=mail');
    });
    expect(await screen.findByText('Exact stock ID match: \u2068STK165047\u2069')).toBeVisible();
    expect(screen.queryByText('Make: Honda')).not.toBeInTheDocument();
  });

  it('leaves the address alone when the digits match no vehicle', async () => {
    const local = localReferenceData();
    const catalogue = { ...local.catalogue, stockIds: undefined };
    renderInApp(section, { route: '/?q=999999', referenceData: { ...local, catalogue } });
    expect(await screen.findByRole('heading', { name: 'No vehicles match your search' })).toBeVisible();
    expect(location()).toBe('/?q=999999');
  });
});
