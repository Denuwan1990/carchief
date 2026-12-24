import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Button } from '../Button';
import { Surface } from './Surface';

const meta = {
  title: 'Primitives/Surface',
  component: Surface,
  tags: ['autodocs'],
  args: {
    children: (
      <div style={{ padding: 24 }}>
        <p>
          Every vehicle is inspected before export. <a href="#inspection">How inspection works</a>
        </p>
        <Button variant="outline">Request an inspection</Button>
      </div>
    ),
  },
  parameters: {
    docs: {
      description: {
        component: [
          'A light or dark area. On `tone="dark"` text, plain links and the focus ring take their on-dark colours, and components that support it follow.',
          '',
          '**Not every component supports a dark surface.** The table "Dark surfaces" in `docs/components.md` lists which do. Place the others outside it: a light `Surface` inside a dark one does not undo the dark rules.',
          '',
          '**Element.** `as` picks `div`, `section`, `aside` or `footer`; name a `section` with a heading or a label.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Surface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {};

export const Dark: Story = {
  args: { tone: 'dark' },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'How inspection works' });
    await expect(link.closest('[data-surface]')).toHaveAttribute('data-surface', 'dark');
  },
};

const arabic = (
  <div style={{ padding: 24 }}>
    <p>
      تُفحص كل مركبة قبل التصدير. <a href="#inspection">كيف يتم الفحص</a>
    </p>
    <Button variant="outline">اطلب فحصًا</Button>
  </div>
);

export const RightToLeft: Story = {
  args: { tone: 'dark', children: arabic },
  globals: { locale: 'ar' },
};

export const Reflow320: Story = {
  args: { tone: 'dark' },
  globals: { viewport: { value: 'reflow320' } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
