import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Surface } from './Surface';

describe('Surface', () => {
  it('marks a region as a dark surface so descendants switch tokens', () => {
    render(
      <Surface tone="dark" as="section" aria-label="Premium collection">
        content
      </Surface>,
    );
    const region = screen.getByRole('region', { name: 'Premium collection' });
    expect(region).toHaveAttribute('data-surface', 'dark');
  });

  it('defaults to a light div', () => {
    render(<Surface>content</Surface>);
    const element = screen.getByText('content');
    expect(element.tagName).toBe('DIV');
    expect(element).toHaveAttribute('data-surface', 'light');
  });
});
