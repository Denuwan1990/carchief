import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { SkipLink } from './SkipLink';

const meta = {
  title: 'Composites/SkipLink',
  component: SkipLink,
  tags: ['autodocs'],
  args: { targetId: 'main-content', children: 'Skip to main content' },
  render: (args) => (
    <>
      <SkipLink {...args} />
      <nav aria-label="Main" style={{ display: 'flex', gap: 16, paddingBlock: 16 }}>
        <a href="#stock">Stock</a>
        <a href="#how-it-works">How importing works</a>
        <a href="#shipping">Shipping to Colombo and Hambantota</a>
      </nav>
      <main id={args.targetId}>
        <h1>Japanese used cars for export</h1>
        <p>Press Tab from the top of the page to reveal the skip link.</p>
      </main>
    </>
  ),
  parameters: {
    docs: {
      description: {
        component: [
          'The first focusable element of every page. It is visually hidden until it receives keyboard focus, then appears at the top inline-start corner above everything else.',
          '',
          '**Use** once per page, before the header, pointing at the `<main>` landmark. **Do not** hide it permanently, point it at an element that does not exist, or add several skip links for every section.',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Tab (first press on the page) | Focuses and reveals the link |',
          '| Enter | Moves focus to the main content |',
          '',
          '**Accessibility.** Meets WCAG 2.4.1 Bypass Blocks. Activating it focuses the target directly (adding `tabindex="-1"` when the target is not focusable), so the next Tab continues from the main content in every browser.',
          '',
          '**Responsive.** Fixed to the top inline-start corner (top left, or top right in Arabic) at every width, above the header and overlays.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof SkipLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    const link = canvas.getByRole('link', { name: 'Skip to main content' });
    await expect(link).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('main')).toHaveFocus();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { children: 'انتقل إلى المحتوى الرئيسي' },
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await expect(
      within(canvasElement).getByRole('link', { name: 'انتقل إلى المحتوى الرئيسي' }),
    ).toHaveFocus();
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await userEvent.tab();
    await expect(within(canvasElement).getByRole('link', { name: 'Skip to main content' })).toBeVisible();
  },
};
