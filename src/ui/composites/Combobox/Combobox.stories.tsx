import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { Combobox, type ComboboxItem } from './Combobox';

const stockSuggestions: readonly ComboboxItem[] = [
  { id: 'STK165047', label: 'STK165047', description: '2024 Suzuki Swift Hybrid' },
  { id: 'STK165112', label: 'STK165112', description: '2021 Toyota Land Cruiser Prado TX' },
  { id: 'STK164980', label: 'STK164980', description: '2019 Honda Vezel Hybrid Z' },
  { id: 'STK165203', label: 'STK165203', description: '2022 Toyota Aqua G' },
];

const keywordSuggestions: readonly ComboboxItem[] = [
  { id: 'suzuki', label: 'Suzuki' },
  { id: 'suzuki-swift', label: 'Suzuki Swift Hybrid' },
  { id: 'toyota', label: 'Toyota' },
  { id: 'toyota-prado', label: 'Toyota Land Cruiser Prado' },
  { id: 'toyota-aqua', label: 'Toyota Aqua' },
  { id: 'honda-vezel', label: 'Honda Vezel' },
];

const meta = {
  title: 'Composites/Combobox',
  component: Combobox,
  tags: ['autodocs'],
  args: {
    label: 'Make or model',
    items: keywordSuggestions,
    emptyMessage: 'No matching makes or models',
    toggleLabel: 'Show suggestions',
    onSelectionChange: fn(),
    onInputChange: fn(),
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['default', 'compact'] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'An editable combobox with a filtered suggestion list (WAI-ARIA APG combobox with list autocomplete), built on React Aria `ComboBox`. Suggestions filter with a locale-aware "contains" match as the visitor types.',
          '',
          '**Use** for stock ID lookup and make or model keywords, where the list is long and typing is faster than scrolling. Set `allowsCustomValue` for free-text keyword search. **Do not** use it for fewer than about seven fixed options (use a select or radio group), and never rely on the placeholder as the label.',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Typing | Filters the suggestions and opens the list |',
          '| Arrow Down / Arrow Up | Opens the list and moves the highlighted option |',
          '| Enter | Selects the highlighted option and closes the list. With `allowsCustomValue` and no highlighted option, keeps the text, closes the list and submits the form, in one press |',
          '| Escape | Closes the list; when the list is already closed, clears the field |',
          '| Home / End | Moves the caret to the start or end of the text |',
          '| Tab | Accepts the current value and moves on; the chevron button is not a tab stop |',
          '',
          '**Accessibility.** The label is always visible. The list uses `aria-activedescendant`, so focus stays in the input. The empty message is announced inside the list. `errorMessage` marks the field invalid and is shown with an icon and text, never colour alone. Stock IDs and option text use `dir="auto"`, so IDs such as STK165047 stay left to right in Arabic.',
          '',
          '**Responsive.** The field fills its container. Height is 44 px on phones and 48 px from 48em; `compact` keeps 44 px. The list matches the field width.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StockIdSuggestions: Story = {
  args: {
    label: 'Stock ID',
    items: stockSuggestions,
    description: 'For example STK165047',
    emptyMessage: 'No vehicle with this stock ID',
    toggleLabel: 'Show stock suggestions',
  },
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Stock ID' });
    await userEvent.type(input, '165');
    const listbox = await screen.findByRole('listbox');
    await expect(
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'STK165047 2024 Suzuki Swift Hybrid',
      'STK165112 2021 Toyota Land Cruiser Prado TX',
      'STK165203 2022 Toyota Aqua G',
    ]);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(input).toHaveValue('STK165047');
    await expect(args.onSelectionChange).toHaveBeenLastCalledWith('STK165047');
  },
};

export const KeywordSuggestions: Story = {
  args: { placeholder: 'For example Prado', allowsCustomValue: true },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Make or model' });
    await userEvent.type(input, 'prado');
    await expect(
      await screen.findByRole('option', { name: 'Toyota Land Cruiser Prado' }),
    ).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    // The list closes after its exit animation.
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    await expect(input).toHaveValue('prado');
  },
};

/** Free text in a form: one Enter submits what was typed, although the suggestions are open. */
export const EnterSubmitsTypedText: Story = {
  args: { allowsCustomValue: true },
  render: (args) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.currentTarget.dataset.submissions = String(
          Number(event.currentTarget.dataset.submissions ?? 0) + 1,
        );
      }}
    >
      <Combobox {...args} />
    </form>
  ),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Make or model' });
    await userEvent.type(input, 'prado');
    await expect(await screen.findByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    await expect(input).toHaveValue('prado');
    await expect(canvasElement.querySelector('form')).toHaveAttribute('data-submissions', '1');
  },
};

export const NoResults: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.type(within(canvasElement).getByRole('combobox'), 'Lamborghini');
    await expect(await screen.findByRole('listbox')).toHaveTextContent('No matching makes or models');
  },
};

export const Selected: Story = {
  args: { defaultSelectedKey: 'toyota-prado' },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox');
    await expect(input).toHaveValue('Toyota Land Cruiser Prado');
    await userEvent.click(input);
    await userEvent.keyboard('{Escape}');
    await expect(input).toHaveValue('');
  },
};

export const Invalid: Story = {
  args: { isRequired: true, errorMessage: 'Choose a make or model' },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('Choose a make or model');
  },
};

export const Disabled: Story = {
  args: { isDisabled: true, defaultSelectedKey: 'suzuki' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('combobox')).toBeDisabled();
  },
};

export const Compact: Story = {
  args: { size: 'compact', label: 'Keyword' },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    label: 'رقم المخزون',
    description: 'مثال: STK165047',
    emptyMessage: 'لا توجد مركبة بهذا الرقم',
    toggleLabel: 'عرض الاقتراحات',
    items: [
      { id: 'STK165047', label: 'STK165047', description: 'سوزوكي سويفت هايبرد 2024' },
      { id: 'STK165112', label: 'STK165112', description: 'تويوتا لاند كروزر برادو TX 2021' },
    ],
  },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'رقم المخزون' });
    await userEvent.type(input, 'STK');
    const option = await screen.findByRole('option', { name: /^STK165047/ });
    await expect(within(option).getByText('STK165047')).toHaveAttribute('dir', 'auto');
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  args: { label: 'Stock ID', items: stockSuggestions, description: 'For example STK165047' },
  play: async ({ canvasElement }) => {
    await userEvent.type(within(canvasElement).getByRole('combobox'), 'STK');
    const listbox = await screen.findByRole('listbox');
    await waitFor(() => expect(listbox).toBeVisible());
  },
};
