import { render, screen } from '@testing-library/react';
import { ChevronRight, Info } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import { Icon } from './Icon';

describe('Icon', () => {
  it('is hidden from assistive technology by default', () => {
    const { container } = render(<Icon icon={Info} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('becomes an image with a name when a label is given', () => {
    render(<Icon icon={Info} label="Information" />);
    expect(screen.getByRole('img', { name: 'Information' })).toBeInTheDocument();
  });

  it('maps the size scale to pixel dimensions', () => {
    const { container } = render(<Icon icon={Info} size={16} />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '16');
  });

  it('marks directional icons so they mirror in right-to-left text', () => {
    const { container } = render(<Icon icon={ChevronRight} mirrorInRtl />);
    expect(container.querySelector('svg')).toHaveAttribute('data-mirror', 'true');
  });
});
