import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Accordion } from './Accordion';

const items = [
  { id: 'company', title: 'Company', content: <a href="#about">About CarChief</a> },
  { id: 'help', title: 'Help', content: <a href="#faq">Frequently asked questions</a> },
] as const;

function stubWideViewport(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Accordion', () => {
  it('renders each title as a collapsed button inside a heading', () => {
    render(<Accordion items={items} />);
    const heading = screen.getByRole('heading', { level: 3, name: 'Company' });
    const button = within(heading).getByRole('button', { name: 'Company' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'About CarChief' })).not.toBeInTheDocument();
  });

  it('expands and collapses an item and labels its region by the button', async () => {
    const user = userEvent.setup();
    render(<Accordion items={items} headingLevel={2} />);
    const button = screen.getByRole('button', { name: 'Company' });
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const region = screen.getByRole('region', { name: 'Company' });
    expect(button).toHaveAttribute('aria-controls', region.id);
    expect(within(region).getByRole('link', { name: 'About CarChief' })).toBeVisible();
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('region', { name: 'Company' })).not.toBeInTheDocument();
  });

  it('lets several items stay open', async () => {
    const user = userEvent.setup();
    render(<Accordion items={items} />);
    await user.click(screen.getByRole('button', { name: 'Company' }));
    await user.click(screen.getByRole('button', { name: 'Help' }));
    expect(screen.getAllByRole('region')).toHaveLength(2);
  });

  it('toggles with Enter and Space from the keyboard', async () => {
    const user = userEvent.setup();
    render(<Accordion items={items} />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Company' })).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Company' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders plain headings with visible content from 48em when staticFrom is md', () => {
    stubWideViewport(true);
    render(<Accordion items={items} staticFrom="md" headingLevel={2} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Company' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'About CarChief' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Frequently asked questions' })).toBeVisible();
  });

  it('stays collapsible below 48em when staticFrom is md', () => {
    stubWideViewport(false);
    render(<Accordion items={items} staticFrom="md" />);
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
