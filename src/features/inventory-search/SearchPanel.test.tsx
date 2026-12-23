import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { demoVehicles } from '@/data';
import { LocalInventorySource, localReferenceData, type InventoryQuery } from '@/services';
import { renderInApp } from '@/test/renderApp';

import { AppliedSearchProvider } from './AppliedSearchProvider';
import { SearchPanel } from './SearchPanel';

const panel = (
  <AppliedSearchProvider>
    <SearchPanel />
  </AppliedSearchProvider>
);

const location = () => screen.getByTestId('location').textContent;

describe('SearchPanel', () => {
  it('is a named search landmark with labelled fields', () => {
    renderInApp(panel);
    const form = screen.getByRole('search', { name: 'Search vehicles' });
    expect(within(form).getByRole('combobox', { name: 'Stock ID, make or model' })).toBeInTheDocument();
    expect(within(form).getByRole('combobox', { name: 'Make' })).toBeInTheDocument();
    expect(within(form).getByRole('group', { name: 'Year' })).toBeInTheDocument();
    expect(within(form).getByRole('group', { name: 'Price (USD)' })).toBeInTheDocument();
  });

  it('keeps the model disabled until a make is chosen, then offers that make’s models', async () => {
    const user = userEvent.setup();
    renderInApp(panel);
    const model = screen.getByRole('combobox', { name: 'Model' });
    expect(model).toBeDisabled();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Make' }), 'Toyota');
    expect(model).toBeEnabled();
    expect(within(model).getByRole('option', { name: 'Sienta' })).toBeInTheDocument();
    expect(within(model).queryByRole('option', { name: 'Swift' })).not.toBeInTheDocument();
  });

  it('applies the search to the URL with a new history entry', async () => {
    const user = userEvent.setup();
    renderInApp(panel);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Make' }), 'Suzuki');
    await user.selectOptions(screen.getByRole('combobox', { name: 'From' }), '2020');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(location()).toBe('/?make=Suzuki&yearFrom=2020');
  });

  it('refuses an inverted year range with a linked error, focuses the field and changes nothing', async () => {
    const user = userEvent.setup();
    renderInApp(panel, { route: '/?make=Toyota' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'From' }), '2024');
    await user.selectOptions(screen.getByRole('combobox', { name: 'To' }), '2018');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const to = screen.getByRole('combobox', { name: 'To' });
    expect(to).toHaveAttribute('aria-invalid', 'true');
    expect(to).toHaveAccessibleDescription(
      /Choose a “to” year that is the same as or later than the “from” year\./,
    );
    await waitFor(() => {
      expect(to).toHaveFocus();
    });
    expect(location()).toBe('/?make=Toyota');
  });

  it('refuses an inverted price range', async () => {
    const user = userEvent.setup();
    renderInApp(panel);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Min' }), '30000');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Max' }), '10000');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(screen.getByRole('combobox', { name: 'Max' })).toHaveAttribute('aria-invalid', 'true');
    expect(location()).toBe('/');
  });

  it('searches all stock when nothing is filled in', async () => {
    const user = userEvent.setup();
    renderInApp(panel);
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(location()).toBe('/?browse=all');
  });

  it('shows the applied search in the fields when the page opens on a results URL', () => {
    renderInApp(panel, { route: '/?q=hybrid&make=Suzuki&model=Swift' });
    expect(screen.getByRole('combobox', { name: 'Stock ID, make or model' })).toHaveValue('hybrid');
    expect(screen.getByRole('combobox', { name: 'Make' })).toHaveValue('Suzuki');
    expect(screen.getByRole('combobox', { name: 'Model' })).toHaveValue('Swift');
  });

  it.each([
    ['STK165047', '/?q=STK165047'],
    ['Swift', '/?q=Swift'],
    ['zzzz', '/?q=zzzz'],
    ['165047', '/?q=STK165047'],
  ])('searches the typed text %j with one Enter', async (typed, expected) => {
    const user = userEvent.setup();
    renderInApp(panel);
    const field = screen.getByRole('combobox', { name: 'Stock ID, make or model' });
    await user.type(field, `${typed}{Enter}`);
    expect(location()).toBe(expected);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('clears the filters a stock ID search ignores from the address and the fields', async () => {
    const user = userEvent.setup();
    renderInApp(panel, { route: '/?make=Honda&fuel=hybrid' });
    const field = screen.getByRole('combobox', { name: 'Stock ID, make or model' });
    await user.type(field, 'stk 165047{Enter}');
    expect(location()).toBe('/?q=STK165047');
    expect(field).toHaveValue('STK165047');
    expect(screen.getByRole('combobox', { name: 'Make' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'More filters' })).toBeInTheDocument();
  });

  it('clears an added filter even when the address stays the same', async () => {
    const user = userEvent.setup();
    renderInApp(panel, { route: '/?q=STK165047' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Make' }), 'Honda');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(location()).toBe('/?q=STK165047');
    expect(screen.getByRole('combobox', { name: 'Make' })).toHaveValue('');
  });

  describe('years', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      ['2020-05-01T12:00:00Z', '2024'],
      ['2026-06-15T12:00:00Z', '2027'],
      ['2030-06-15T12:00:00Z', '2031'],
    ])('on %s the newest is %s, and every year in stock is there', (today, newest) => {
      vi.setSystemTime(new Date(today));
      renderInApp(panel);
      const options = within(screen.getByRole('combobox', { name: 'From' }))
        .getAllByRole('option')
        .map((option) => (option as HTMLOptionElement).value);
      expect(options[1]).toBe(newest);
      expect(options.at(-1)).toBe('2008');
      for (const vehicle of demoVehicles) expect(options).toContain(String(vehicle.year));
    });
  });

  it('Reset clears the fields without changing the applied search', async () => {
    const user = userEvent.setup();
    renderInApp(panel, { route: '/?make=Mazda' });
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('combobox', { name: 'Make' })).toHaveValue('');
    expect(location()).toBe('/?make=Mazda');
  });

  it('applies a body type from More filters, and Cancel discards the change', async () => {
    const user = userEvent.setup();
    renderInApp(panel);
    await user.click(screen.getByRole('button', { name: 'More filters' }));
    const drawer = await screen.findByRole('dialog', { name: 'More filters' });
    await user.selectOptions(within(drawer).getByRole('combobox', { name: 'Body type' }), 'suv');
    await user.click(within(drawer).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(location()).toBe('/');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'More filters' })).toHaveFocus();
    });

    await user.click(screen.getByRole('button', { name: 'More filters' }));
    const again = await screen.findByRole('dialog', { name: 'More filters' });
    expect(within(again).getByRole('combobox', { name: 'Body type' })).toHaveValue('');
    await user.selectOptions(within(again).getByRole('combobox', { name: 'Body type' }), 'suv');
    await user.click(within(again).getByRole('button', { name: /^Show \d+ vehicles?$/ }));
    expect(location()).toBe('/?body=suv');
    expect(screen.getByRole('button', { name: 'More filters (1)' })).toBeInTheDocument();
  });

  it('shows prices in the selected currency while keeping USD values', () => {
    renderInApp(panel);
    const min = screen.getByRole('combobox', { name: 'Min' });
    expect(within(min).getByRole('option', { name: /^USD\s10K$/ })).toHaveValue('10000');
  });

  describe('exact stock ID suggestions', () => {
    const keys: string[] = [];
    function HistoryProbe() {
      const { key } = useLocation();
      if (keys.at(-1) !== key) keys.push(key);
      return null;
    }
    const withProbe = (
      <AppliedSearchProvider>
        <SearchPanel />
        <HistoryProbe />
      </AppliedSearchProvider>
    );

    it('runs the search as soon as a stock ID suggestion is chosen, once', async () => {
      keys.length = 0;
      const user = userEvent.setup();
      renderInApp(withProbe);
      const field = screen.getByRole('combobox', { name: 'Stock ID, make or model' });
      await user.type(field, 'STK1650');
      expect(location()).toBe('/');
      await user.keyboard('{ArrowDown}');
      const option = await screen.findByRole('option', { name: /STK165047/ });
      await user.click(option);
      await waitFor(() => {
        expect(location()).toBe('/?q=STK165047');
      });
      expect(keys).toHaveLength(2);

      // The old habit of pressing Search again changes nothing and adds no history entry.
      await user.click(screen.getByRole('button', { name: 'Search' }));
      expect(location()).toBe('/?q=STK165047');
      expect(keys).toHaveLength(2);
    });

    it('chooses a stock ID suggestion with the keyboard in one Enter', async () => {
      const user = userEvent.setup();
      renderInApp(panel);
      const field = screen.getByRole('combobox', { name: 'Stock ID, make or model' });
      await user.type(field, 'STK1650');
      await user.keyboard('{ArrowDown}{Enter}');
      await waitFor(() => {
        expect(location()).toBe('/?q=STK165047');
      });
    });

    it('leaves make and model suggestions for the Search button', async () => {
      const user = userEvent.setup();
      renderInApp(panel);
      const field = screen.getByRole('combobox', { name: 'Stock ID, make or model' });
      await user.type(field, 'Swift');
      await user.keyboard('{ArrowDown}');
      await user.click(await screen.findByRole('option', { name: /Suzuki Swift/ }));
      expect(field).toHaveValue('Suzuki Swift');
      expect(location()).toBe('/');
    });
  });

  describe('with a service that does not list its stock IDs', () => {
    const local = localReferenceData();
    const catalogue = { ...local.catalogue, stockIds: undefined };
    const referenceData = { ...local, catalogue };

    it('suggests makes and models only', async () => {
      const user = userEvent.setup();
      renderInApp(panel, { referenceData });
      const field = screen.getByRole('combobox', { name: 'Stock ID, make or model' });
      await user.type(field, 'S');
      expect(await screen.findByRole('option', { name: /Suzuki Swift/ })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: /STK|CCD/ })).not.toBeInTheDocument();
    });

    it.each([
      ['165047', '/?q=165047'],
      ['stk 165047', '/?q=STK165047'],
    ])('sends %j as the keyword', async (typed, expected) => {
      const user = userEvent.setup();
      renderInApp(panel, { referenceData });
      await user.type(screen.getByRole('combobox', { name: 'Stock ID, make or model' }), `${typed}{Enter}`);
      expect(location()).toBe(expected);
    });
  });

  it('asks for one vehicle only when it counts the matches of More filters', async () => {
    const queries: InventoryQuery[] = [];
    class CountingSource extends LocalInventorySource {
      override search(query: InventoryQuery, signal?: AbortSignal) {
        queries.push(query);
        return super.search(query, signal);
      }
    }
    const user = userEvent.setup();
    renderInApp(panel, { inventorySource: new CountingSource() });
    await user.click(screen.getByRole('button', { name: 'More filters' }));
    await waitFor(() => {
      expect(queries.length).toBeGreaterThan(0);
    });
    expect(queries.every((query) => query.pageSize === 1)).toBe(true);
    expect(await screen.findByRole('button', { name: /16/ })).toBeInTheDocument();
  });
});
