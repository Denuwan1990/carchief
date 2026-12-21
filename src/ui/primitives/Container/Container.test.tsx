import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Container } from './Container';

describe('Container', () => {
  it('renders a div by default', () => {
    render(<Container>content</Container>);
    expect(screen.getByText('content').tagName).toBe('DIV');
  });

  it('renders the requested landmark element and passes naming attributes through', () => {
    render(
      <>
        <h2 id="stock-heading">Latest stock</h2>
        <Container as="section" aria-labelledby="stock-heading" id="latest-stock" className="extra">
          content
        </Container>
      </>,
    );
    const region = screen.getByRole('region', { name: 'Latest stock' });
    expect(region).toHaveAttribute('id', 'latest-stock');
    expect(region).toHaveClass('extra');
  });

  it('supports aria-label on main', () => {
    render(
      <Container as="main" aria-label="Vehicle search">
        content
      </Container>,
    );
    expect(screen.getByRole('main', { name: 'Vehicle search' })).toBeInTheDocument();
  });
});
