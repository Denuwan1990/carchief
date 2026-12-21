import type { Meta, StoryObj } from '@storybook/react-vite';
import { Crown, SearchX } from 'lucide-react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Button } from '@/ui/primitives/Button';
import { Surface } from '@/ui/primitives/Surface';
import { EmptyState } from './EmptyState';

const onFindCar = fn();
const onClearFilters = fn();

const meta = {
  title: 'Composites/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  args: {
    title: 'No vehicles match your filters',
    description: 'Try removing a filter, or tell us what you need and we will source it for you.',
    icon: SearchX,
    actions: (
      <>
        <Button variant="secondary" onPress={onFindCar}>
          Find a car for me
        </Button>
        <Button variant="text" onPress={onClearFilters}>
          Clear filters
        </Button>
      </>
    ),
  },
  argTypes: {
    headingLevel: { control: 'inline-radio', options: [2, 3, 4] },
    icon: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'A successful result with nothing to show, with a way forward. It keeps the guided sourcing journey ("Find a car for me") available when a search returns nothing.',
          '',
          '**Use** for zero search results, an empty shortlist or an empty collection. Offer one or two recovery actions. **Do not** use it for load failures; those use `ErrorState`, which offers a retry.',
          '',
          '**Keyboard.** Not focusable itself; the action buttons follow normal tab order.',
          '',
          '**Accessibility.** The title is a real heading (`headingLevel`, default 2) so screen reader users can find it. The icon is decorative. Announce the change in result count separately with `LiveRegion` when results update in place.',
          '',
          '**Responsive.** Centred with a 40rem maximum width; actions wrap onto separate lines at 320 px.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoResults: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 2, name: 'No vehicles match your filters' }),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }));
    await expect(onClearFilters).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Find a car for me' }));
    await expect(onFindCar).toHaveBeenCalled();
  },
};

export const EmptyPremiumCollection: Story = {
  args: {
    title: 'No premium vehicles right now',
    description: 'New premium stock arrives every week. Ask us to source a specific model.',
    icon: Crown,
    actions: <Button variant="secondary">Find a car for me</Button>,
  },
  render: (args) => (
    <Surface tone="dark">
      <EmptyState {...args} />
    </Surface>
  ),
};

export const TitleOnly: Story = {
  render: () => <EmptyState title="Your shortlist is empty" headingLevel={3} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Your shortlist is empty',
    );
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    title: 'لا توجد مركبات تطابق عوامل التصفية',
    description: 'جرّب إزالة أحد عوامل التصفية، أو أخبرنا بما تحتاج إليه.',
    actions: (
      <>
        <Button variant="secondary">ابحث عن سيارة لي</Button>
        <Button variant="text">مسح عوامل التصفية</Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'ابحث عن سيارة لي' })).toBeInTheDocument();
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
