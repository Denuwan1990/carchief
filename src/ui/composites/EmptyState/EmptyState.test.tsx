import { render, screen } from '@testing-library/react';
import { SearchX } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders the title as a level 2 heading by default with the description', () => {
    render(<EmptyState title="No vehicles match your filters" description="Try removing a filter." />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'No vehicles match your filters' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Try removing a filter.')).toBeInTheDocument();
  });

  it('honours the heading level', () => {
    render(<EmptyState title="Your shortlist is empty" headingLevel={3} />);
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Your shortlist is empty');
  });

  it('renders the icon as decorative', () => {
    const { container } = render(<EmptyState title="No results" icon={SearchX} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders actions', () => {
    render(
      <EmptyState
        title="No results"
        actions={
          <>
            <button type="button">Find a car for me</button>
            <button type="button">Clear filters</button>
          </>
        }
      />,
    );
    expect(screen.getByRole('button', { name: 'Find a car for me' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  });
});
