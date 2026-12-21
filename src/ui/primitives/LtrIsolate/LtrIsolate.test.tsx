import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LtrIsolate } from './LtrIsolate';
import { VisuallyHidden } from '../VisuallyHidden';

describe('LtrIsolate', () => {
  it('isolates left-to-right content such as stock IDs inside right-to-left text', () => {
    render(
      <p dir="rtl">
        رقم المخزون <LtrIsolate>STK165047</LtrIsolate>
      </p>,
    );
    const isolate = screen.getByText('STK165047');
    expect(isolate.tagName).toBe('BDI');
    expect(isolate).toHaveAttribute('dir', 'ltr');
  });
});

describe('VisuallyHidden', () => {
  it('keeps text available to assistive technology while hiding it visually', () => {
    render(
      <button type="button">
        <VisuallyHidden>Previous price</VisuallyHidden>
      </button>,
    );
    expect(screen.getByRole('button', { name: 'Previous price' })).toBeInTheDocument();
    expect(screen.getByText('Previous price')).toHaveClass('cc-visually-hidden');
  });
});
