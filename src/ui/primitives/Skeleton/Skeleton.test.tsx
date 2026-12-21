import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('is decorative and hidden from assistive technology', () => {
    const { container } = render(<Skeleton />);
    const skeleton = container.firstElementChild;
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(skeleton).toHaveAttribute('data-shape', 'block');
    expect(skeleton).toBeEmptyDOMElement();
  });

  it('applies sizes and ratio through custom properties', () => {
    const { container } = render(<Skeleton shape="text" inlineSize="60%" blockSize="1rem" ratio="4 / 3" />);
    const skeleton = container.firstElementChild as HTMLElement;
    expect(skeleton).toHaveAttribute('data-shape', 'text');
    expect(skeleton.style.getPropertyValue('--skeleton-inline-size')).toBe('60%');
    expect(skeleton.style.getPropertyValue('--skeleton-block-size')).toBe('1rem');
    expect(skeleton.style.getPropertyValue('--skeleton-ratio')).toBe('4 / 3');
  });

  it('sets no inline style when no size is given and accepts a class name', () => {
    const { container } = render(<Skeleton shape="circle" className="avatar" />);
    const skeleton = container.firstElementChild as HTMLElement;
    expect(skeleton.getAttribute('style')).toBeNull();
    expect(skeleton).toHaveClass('avatar');
  });
});
