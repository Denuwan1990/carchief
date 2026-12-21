import { render, screen } from '@testing-library/react';
import { CircleCheck } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import { Badge } from './Badge';

describe('Badge', () => {
  it('renders its text in a span with a neutral tone by default', () => {
    render(<Badge>Right-hand drive</Badge>);
    const badge = screen.getByText('Right-hand drive');
    expect(badge.closest('span[data-tone]')).toHaveAttribute('data-tone', 'neutral');
  });

  it('exposes the tone for styling and keeps the icon decorative', () => {
    const { container } = render(
      <Badge tone="success" icon={CircleCheck}>
        In stock
      </Badge>,
    );
    const badge = container.firstElementChild;
    expect(badge?.tagName).toBe('SPAN');
    expect(badge).toHaveAttribute('data-tone', 'success');
    expect(badge?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(badge).toHaveTextContent('In stock');
  });

  it('accepts an extra class name', () => {
    const { container } = render(
      <Badge tone="brand" className="extra">
        New arrival
      </Badge>,
    );
    expect(container.firstElementChild).toHaveClass('extra');
  });
});
