import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ErrorSummary } from './ErrorSummary';

const errors = [
  { fieldId: 'full-name', message: 'Enter your full name' },
  { fieldId: 'destination-port', message: 'Choose a destination port' },
] as const;

function Form({ focusOnMount }: { readonly focusOnMount?: boolean }) {
  return (
    <>
      <ErrorSummary title="There is a problem" errors={errors} focusOnMount={focusOnMount} />
      <label htmlFor="full-name">Full name</label>
      <input id="full-name" />
      <label htmlFor="destination-port">Destination port</label>
      <input id="destination-port" />
    </>
  );
}

describe('ErrorSummary', () => {
  it('renders nothing when there are no errors', () => {
    const { container } = render(<ErrorSummary title="There is a problem" errors={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a heading and one link per error', () => {
    render(<Form />);
    expect(screen.getByRole('heading', { level: 2, name: 'There is a problem' })).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAccessibleName('Enter your full name');
    expect(links[0]).toHaveAttribute('href', '#full-name');
    expect(links[1]).toHaveAttribute('href', '#destination-port');
  });

  it('moves focus to the summary when it renders with errors', () => {
    render(<Form />);
    const heading = screen.getByRole('heading', { name: 'There is a problem' });
    const summary = heading.closest('[tabindex="-1"]');
    expect(summary).not.toBeNull();
    expect(summary).toHaveFocus();
  });

  it('leaves focus alone when focusOnMount is false', () => {
    render(<Form focusOnMount={false} />);
    expect(document.body).toHaveFocus();
  });

  it('moves focus to the field when an error link is activated', async () => {
    const user = userEvent.setup();
    render(<Form />);
    await user.click(screen.getByRole('link', { name: 'Choose a destination port' }));
    expect(screen.getByLabelText('Destination port')).toHaveFocus();
    screen.getByRole('link', { name: 'Enter your full name' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Full name')).toHaveFocus();
  });

  it('never takes focus from a field when errors appear while the visitor is typing', () => {
    const view = (current: typeof errors | readonly []) => (
      <>
        <ErrorSummary title="There is a problem" errors={current} />
        <label htmlFor="full-name">Full name</label>
        <input id="full-name" />
      </>
    );
    const { rerender } = render(view([]));
    screen.getByLabelText('Full name').focus();
    rerender(view(errors));
    expect(screen.getByRole('heading', { name: 'There is a problem' })).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveFocus();
  });

  it('honours the heading level', () => {
    render(<ErrorSummary title="There is a problem" headingLevel={3} errors={errors} focusOnMount={false} />);
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
  });
});
