import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { FilterChip } from './FilterChip';

const meta = {
  title: 'Composites/FilterChip',
  component: FilterChip,
  tags: ['autodocs'],
  args: {
    label: 'Make: Toyota',
    removeLabel: 'Remove filter Make: Toyota',
    onRemove: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: [
          'An applied search filter with a remove button. The label is text; the remove button is the only tab stop and its `removeLabel` is the full accessible name, for example "Remove filter Make: Toyota".',
          '',
          '**Use** to show and clear the filters behind a result list. **Do not** use it as a toggle or as a link.',
          '',
          '**Keyboard.** Tab reaches each remove button; Enter or Space removes the filter. The owner removes the chip and should then move focus to the next chip, or to the result heading when none are left (see the "List" story).',
          '',
          '**Responsive.** The remove button is a 44 px target on phones and 32 px from 48em. Long labels wrap.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Remove filter Make: Toyota' }));
    await expect(args.onRemove).toHaveBeenCalledTimes(1);
  },
};

export const LongLabel: Story = {
  args: {
    label: 'Destination port: Hambantota International Port, Sri Lanka',
    removeLabel: 'Remove filter Destination port: Hambantota International Port, Sri Lanka',
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('button', {
        name: 'Remove filter Destination port: Hambantota International Port, Sri Lanka',
      }),
    ).toBeInTheDocument();
  },
};

const initialFilters = ['Make: Toyota', 'Body type: SUV', 'Year: 2020 or newer', 'Source: Japan'];

function FilterList() {
  const [filters, setFilters] = useState(initialFilters);
  const listRef = useRef<HTMLUListElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const remove = (position: number) => {
    setFilters((current) => current.filter((_, index) => index !== position));
    // After React re-renders, focus the chip that took this place, or the heading.
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll('button');
      const next = buttons?.[Math.min(position, buttons.length - 1)];
      if (next) next.focus();
      else headingRef.current?.focus();
    });
  };
  return (
    <section>
      <h2 ref={headingRef} tabIndex={-1}>
        {filters.length} filters applied
      </h2>
      <ul ref={listRef} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 0, listStyle: 'none' }}>
        {filters.map((filter, index) => (
          <li key={filter}>
            <FilterChip
              label={filter}
              removeLabel={`Remove filter ${filter}`}
              onRemove={() => {
                remove(index);
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export const List: Story = {
  render: () => <FilterList />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Remove filter Body type: SUV' }));
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Remove filter Year: 2020 or newer' })).toHaveFocus(),
    );
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { label: 'الصنع: تويوتا', removeLabel: 'إزالة عامل التصفية الصنع: تويوتا' },
  play: async ({ canvasElement, args }) => {
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'إزالة عامل التصفية الصنع: تويوتا' }),
    );
    await expect(args.onRemove).toHaveBeenCalled();
  },
};

export const Reflow320: Story = {
  render: () => <FilterList />,
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole('listitem')).toHaveLength(4);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
