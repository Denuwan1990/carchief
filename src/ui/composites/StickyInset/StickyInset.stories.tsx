import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, type ReactNode } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { StickyInsetProvider, useStickyInset } from './StickyInset';

function BottomTray({ children }: { readonly children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useStickyInset(ref, 'block-end');
  return (
    <div
      ref={ref}
      data-testid="tray"
      style={{
        position: 'fixed',
        insetInline: 0,
        insetBlockEnd: 0,
        zIndex: 'var(--cc-z-index-tray)' as unknown as number,
        padding: 16,
        minBlockSize: 120,
        background: 'var(--cc-color-surface-inverse)',
        color: 'var(--cc-color-text-inverse)',
      }}
    >
      {children}
    </div>
  );
}

function Demo({
  trayText,
  linkText,
}: {
  readonly trayText: string;
  readonly linkText: (n: number) => string;
}) {
  return (
    <StickyInsetProvider>
      <ul style={{ display: 'grid', gap: 16, padding: 0, listStyle: 'none' }}>
        {Array.from({ length: 24 }, (_, index) => (
          <li key={index}>
            <a href={`#vehicle-${String(index + 1)}`}>{linkText(index + 1)}</a>
          </li>
        ))}
      </ul>
      <BottomTray>{trayText}</BottomTray>
    </StickyInsetProvider>
  );
}

/** Tabs through the links and checks that each focused link stays above the tray. */
async function expectFocusNeverHidden(canvasElement: HTMLElement) {
  const tray = within(canvasElement).getByTestId('tray');
  await waitFor(() =>
    expect(document.documentElement.style.getPropertyValue('--cc-sticky-inset-block-end')).not.toBe(''),
  );
  for (let step = 0; step < 24; step += 1) {
    await userEvent.tab();
    const focused = document.activeElement as HTMLElement;
    await waitFor(() =>
      expect(focused.getBoundingClientRect().bottom).toBeLessThanOrEqual(tray.getBoundingClientRect().top),
    );
  }
}

const meta = {
  title: 'Composites/StickyInset',
  component: StickyInsetProvider,
  tags: ['autodocs'],
  args: { children: null },
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 420 },
      description: {
        component: [
          'Keeps keyboard focus visible next to fixed and sticky surfaces such as a sticky header, the compare tray and toasts (WCAG 2.4.11 Focus Not Obscured).',
          '',
          'Wrap the application in `StickyInsetProvider` and call `useStickyInset(ref, edge)` in each fixed surface. The provider measures the registered surfaces and publishes `--cc-sticky-inset-block-start` and `--cc-sticky-inset-block-end` on the root element, sets matching `scroll-padding` so the browser scrolls focused elements clear of them, and, after the browser has scrolled, nudges a focused element that is still covered. Outside a provider the hook does nothing.',
          '',
          'Use the variables to lift other surfaces too, for example `inset-block-end: calc(var(--cc-sticky-inset-block-end, 0px) + 16px)` for toasts above the compare tray. A surface registered as an overlay (toasts) publishes its height as `--cc-overlay-inset-block-end`; dialogs use it to end above a message.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof StickyInsetProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CompareTray: Story = {
  render: () => (
    <Demo trayText="2 vehicles selected for comparison" linkText={(n) => `Vehicle ${String(n)} details`} />
  ),
  play: async ({ canvasElement }) => {
    await expectFocusNeverHidden(canvasElement);
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <Demo trayText="تم اختيار مركبتين للمقارنة" linkText={(n) => `تفاصيل المركبة ${String(n)}`} />
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    await expectFocusNeverHidden(canvasElement);
  },
};

export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  render: () => (
    <Demo trayText="2 vehicles selected for comparison" linkText={(n) => `Vehicle ${String(n)} details`} />
  ),
  play: async ({ canvasElement }) => {
    await expectFocusNeverHidden(canvasElement);
  },
};
