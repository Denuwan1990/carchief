import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { RouterProvider } from 'react-aria-components';
import { expect, userEvent, within } from 'storybook/test';

import { Pagination } from './Pagination';

const meta = {
  title: 'Composites/Pagination',
  component: Pagination,
  tags: ['autodocs'],
  args: {
    label: 'Results pages',
    page: 1,
    pageCount: 5,
    hrefFor: (page: number) => `?page=${String(page)}`,
    previousLabel: 'Previous page',
    nextLabel: 'Next page',
    pageLabel: (page: number) => `Page ${String(page)}`,
  },
  parameters: {
    docs: {
      description: {
        component: [
          'Page links for a long list, inside a named `nav` landmark. Every page is a real link, so it can be opened in a new tab or shared; the current page has `aria-current="page"`.',
          '',
          '**Use** for result lists longer than one page. **Do not** use it for steps in a form.',
          '',
          '**Keyboard.** Tab moves through the links; Enter follows one. The owner may handle `onNavigate` to move focus to the results heading.',
          '',
          '**Long lists.** Up to seven pages all show. Beyond that, the first, last and neighbouring pages show and the gaps are drawn as decoration, hidden from assistive technology.',
          '',
          '**Right to left.** The arrows mirror.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstPage: Story = {
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Results pages' });
    await expect(within(nav).getByRole('link', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    await expect(within(nav).queryByRole('link', { name: 'Previous page' })).not.toBeInTheDocument();
  },
};

export const ManyPages: Story = { args: { page: 10, pageCount: 20 } };

function Controlled() {
  const [page, setPage] = useState(1);
  // As in the app, a React Aria RouterProvider turns link presses into client-side navigation.
  return (
    <RouterProvider navigate={() => undefined}>
      <Pagination
        label="Results pages"
        page={page}
        pageCount={6}
        hrefFor={(value) => `?page=${String(value)}`}
        previousLabel="Previous page"
        nextLabel="Next page"
        pageLabel={(value) => `Page ${String(value)}`}
        onNavigate={setPage}
      />
    </RouterProvider>
  );
}

export const Interactive: Story = {
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('link', { name: 'Next page' }));
    await expect(canvas.getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    page: 2,
    label: 'صفحات النتائج',
    previousLabel: 'الصفحة السابقة',
    nextLabel: 'الصفحة التالية',
    pageLabel: (page: number) => `الصفحة ${String(page)}`,
  },
  play: async () => {
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  },
};

export const Reflow320: Story = {
  args: { page: 10, pageCount: 20 },
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
