import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SlidersHorizontal } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { buildSearchCatalogue } from '@/domain';
import { demoVehicles } from '@/data';
import { renderWithProviders } from '@/test/render';

import { ToastProvider } from '../announcements';
import { MoreFiltersDrawer } from './MoreFiltersDrawer';
import { drawerFrom, emptyDraft, type DrawerDraft } from './searchDraft';

const catalogue = buildSearchCatalogue(demoVehicles);
const empty = drawerFrom(emptyDraft);

type CountMatches = (draft: DrawerDraft, signal: AbortSignal) => Promise<number>;

function setup(value: DrawerDraft = empty, countMatches: CountMatches = vi.fn(() => Promise.resolve(16))) {
  const onApply = vi.fn();
  const user = userEvent.setup();
  renderWithProviders(
    <ToastProvider>
      <MoreFiltersDrawer
        value={value}
        catalogue={catalogue}
        countMatches={countMatches}
        onApply={onApply}
        triggerIcon={SlidersHorizontal}
      />
    </ToastProvider>,
  );
  return { user, onApply, countMatches };
}

const open = async (user: ReturnType<typeof userEvent.setup>, name = 'More filters') => {
  await user.click(screen.getByRole('button', { name }));
  return screen.findByRole('dialog', { name: 'More filters' });
};

describe('MoreFiltersDrawer', () => {
  it('offers every secondary filter as a labelled group', async () => {
    const { user } = setup();
    const drawer = await open(user);
    for (const name of ['Fuel', 'Transmission', 'Colour', 'Steering', 'Source country', 'Stock location']) {
      expect(within(drawer).getByRole('group', { name })).toBeInTheDocument();
    }
    expect(within(drawer).getByRole('combobox', { name: 'Body type' })).toBeInTheDocument();
    expect(within(drawer).getByRole('combobox', { name: 'Maximum mileage' })).toBeInTheDocument();
    expect(within(drawer).getByRole('combobox', { name: 'Discount' })).toBeInTheDocument();
    expect(within(drawer).getByRole('checkbox', { name: 'Left-hand drive' })).toBeInTheDocument();
    const source = within(drawer).getByRole('group', { name: 'Source country' });
    expect(within(source).getByRole('checkbox', { name: 'United Arab Emirates' })).toBeInTheDocument();
    expect(within(drawer).queryByText(/come later|later version/i)).not.toBeInTheDocument();
  });

  it('applies the edited values', async () => {
    const { user, onApply } = setup();
    const drawer = await open(user);
    await user.click(within(drawer).getByRole('checkbox', { name: 'Hybrid' }));
    await user.click(within(drawer).getByRole('checkbox', { name: 'Diesel' }));
    await user.selectOptions(within(drawer).getByRole('combobox', { name: 'Maximum mileage' }), '50000');
    await user.click(within(drawer).getByRole('button', { name: /^Show \d+ vehicles?$/ }));
    // Values are kept in option order, whatever order they were chosen in.
    expect(onApply).toHaveBeenCalledWith({ ...empty, fuels: ['diesel', 'hybrid'], mileageMax: '50000' });
  });

  it('stops showing the last count when the next one takes long', async () => {
    let isFirst = true;
    const { user } = setup(empty, () => {
      if (!isFirst) return new Promise(() => undefined);
      isFirst = false;
      return Promise.resolve(12);
    });
    const drawer = await open(user);
    expect(await within(drawer).findByRole('button', { name: 'Show 12 vehicles' })).toBeVisible();
    await user.click(within(drawer).getByRole('checkbox', { name: 'Hybrid' }));
    await waitFor(() => {
      expect(within(drawer).queryByRole('button', { name: 'Show 12 vehicles' })).not.toBeInTheDocument();
    });
  });

  it('Cancel discards drawer edits and returns focus to the trigger', async () => {
    const { user, onApply } = setup({ ...empty, colours: ['black'] });
    let drawer = await open(user, 'More filters (1)');
    await user.click(within(drawer).getByRole('checkbox', { name: 'White' }));
    await user.click(within(drawer).getByRole('checkbox', { name: 'Black' }));
    await user.click(within(drawer).getByRole('button', { name: 'Cancel' }));
    expect(onApply).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'More filters (1)' })).toHaveFocus();
    });
    drawer = await open(user, 'More filters (1)');
    expect(within(drawer).getByRole('checkbox', { name: 'Black' })).toBeChecked();
    expect(within(drawer).getByRole('checkbox', { name: 'White' })).not.toBeChecked();
  });

  it('Escape discards drawer edits', async () => {
    const { user, onApply } = setup();
    let drawer = await open(user);
    await user.click(within(drawer).getByRole('checkbox', { name: 'Manual' }));
    await user.keyboard('{Escape}');
    expect(onApply).not.toHaveBeenCalled();
    drawer = await open(user);
    expect(within(drawer).getByRole('checkbox', { name: 'Manual' })).not.toBeChecked();
  });

  it('Clear filters empties the drawer without applying', async () => {
    const { user, onApply } = setup({ ...empty, fuels: ['diesel'], discount: 'any' });
    const drawer = await open(user, 'More filters (2)');
    await user.click(within(drawer).getByRole('button', { name: 'Clear filters' }));
    expect(within(drawer).getByRole('checkbox', { name: 'Diesel' })).not.toBeChecked();
    expect(within(drawer).getByRole('combobox', { name: 'Discount' })).toHaveValue('');
    expect(onApply).not.toHaveBeenCalled();
  });

  it('announces how many vehicles the edited filters match', async () => {
    const countMatches = vi.fn((draft: DrawerDraft) => Promise.resolve(draft.fuels.length > 0 ? 4 : 16));
    const { user } = setup(empty, countMatches);
    const drawer = await open(user);
    expect(await within(drawer).findByRole('button', { name: 'Show 16 vehicles' })).toBeInTheDocument();
    await user.click(within(drawer).getByRole('checkbox', { name: 'Diesel' }));
    expect(await within(drawer).findByRole('button', { name: 'Show 4 vehicles' })).toBeInTheDocument();
    expect(within(drawer).getByRole('status')).toHaveTextContent('4 vehicles match these filters');
  });

  it('ignores a count that arrives after a newer one', async () => {
    const resolvers: ((count: number) => void)[] = [];
    const countMatches = vi.fn(
      () =>
        new Promise<number>((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const { user } = setup(empty, countMatches);
    const drawer = await open(user);
    await user.click(within(drawer).getByRole('checkbox', { name: 'Diesel' }));
    await waitFor(() => {
      expect(resolvers.length).toBeGreaterThanOrEqual(2);
    });
    const latest = resolvers.at(-1);
    const older = resolvers.at(-2);
    await act(async () => {
      latest?.(4);
      await Promise.resolve();
    });
    await act(async () => {
      older?.(16);
      await Promise.resolve();
    });
    expect(within(drawer).getByRole('button', { name: 'Show 4 vehicles' })).toBeInTheDocument();
  });
});
