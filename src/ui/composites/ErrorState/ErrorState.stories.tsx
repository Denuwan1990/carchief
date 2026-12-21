import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { ErrorState } from './ErrorState';

const meta = {
  title: 'Composites/ErrorState',
  component: ErrorState,
  tags: ['autodocs'],
  args: {
    title: 'We could not load vehicles',
    description: 'Check your connection and try again. Your filters are kept.',
    retryLabel: 'Try again',
    retryingLabel: 'Loading',
    onRetry: fn(),
  },
  argTypes: {
    headingLevel: { control: 'inline-radio', options: [2, 3, 4] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'A load failure with a retry action, visually and semantically distinct from an empty result. It uses the error `Alert` styling and a CarChief `Button`.',
          '',
          '**Use** when stock, prices or shipping estimates fail to load. Keep the visitor’s filters and input. **Do not** use it for zero results (use `EmptyState`) or for form validation (use `ErrorSummary`).',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Tab | Reaches the retry button |',
          '| Enter or Space | Retries; ignored while a retry is pending |',
          '',
          '**Accessibility.** It has `role="alert"` from its first render, so it is announced when it replaces the content, but it never moves focus. While `isRetrying` is true the button keeps focus, shows a spinner, adds `retryingLabel` to its name and blocks repeat presses.',
          '',
          '**Responsive.** Fills the content area; the message and button wrap at 320 px.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('alert')).toHaveTextContent('We could not load vehicles');
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
  },
};

function RetryDemo() {
  const [isRetrying, setIsRetrying] = useState(false);
  return (
    <ErrorState
      title="We could not load shipping estimates to Chattogram"
      description="The estimate service did not respond."
      retryLabel="Try again"
      retryingLabel="Loading"
      isRetrying={isRetrying}
      onRetry={() => {
        setIsRetrying(true);
        window.setTimeout(() => {
          setIsRetrying(false);
        }, 800);
      }}
    />
  );
}

// Not last on purpose: Storybook clears React Aria's live announcer between stories (.storybook/preview.tsx).
export const RetryFlow: Story = {
  render: () => <RetryDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(canvas.getByRole('button', { name: 'Try again Loading' })).toHaveFocus();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument(), {
      timeout: 3000,
    });
  },
};

export const Retrying: Story = {
  args: { isRetrying: true },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Try again Loading' });
    await userEvent.click(button);
    await expect(args.onRetry).not.toHaveBeenCalled();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    title: 'تعذر تحميل المركبات',
    description: 'تحقق من اتصالك وحاول مرة أخرى.',
    retryLabel: 'حاول مرة أخرى',
    retryingLabel: 'جارٍ التحميل',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'حاول مرة أخرى' })).toBeInTheDocument();
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
