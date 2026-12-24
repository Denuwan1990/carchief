import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { VisuallyHidden } from './VisuallyHidden';

const meta = {
  title: 'Primitives/VisuallyHidden',
  component: VisuallyHidden,
  tags: ['autodocs'],
  args: { children: 'for the 2024 Suzuki Swift Hybrid MZ' },
  render: (args) => (
    <a href="#quote">
      Request a quote <VisuallyHidden {...args} />
    </a>
  ),
  parameters: {
    docs: {
      description: {
        component:
          'Text for screen readers only. Use it to complete a visible label that is clear by sight but not on its own. Do not hide information that everyone needs, and never put a control inside it.',
      },
    },
  },
} satisfies Meta<typeof VisuallyHidden>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link');
    await expect(link).toHaveAccessibleName('Request a quote for the 2024 Suzuki Swift Hybrid MZ');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <a href="#quote">
      اطلب عرض سعر <VisuallyHidden>لمركبة Suzuki Swift Hybrid MZ 2024</VisuallyHidden>
    </a>
  ),
};

/** The hidden text takes no room, so it never makes a narrow page scroll sideways. */
export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
