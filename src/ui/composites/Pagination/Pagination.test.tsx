import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Pagination, pageItems, type PaginationProps } from './Pagination';

const props = (overrides: Partial<PaginationProps> = {}): PaginationProps => ({
  label: 'Results pages',
  page: 1,
  pageCount: 3,
  hrefFor: (page) => `/?page=${String(page)}`,
  previousLabel: 'Previous page',
  nextLabel: 'Next page',
  pageLabel: (page) => `Page ${String(page)}`,
  ...overrides,
});

describe('pageItems', () => {
  it('lists every page when there are seven or fewer', () => {
    expect(pageItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('keeps the first, last and neighbouring pages and marks the gaps', () => {
    expect(pageItems(1, 20)).toEqual([1, 2, 3, 'gap', 20]);
    expect(pageItems(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20]);
    expect(pageItems(20, 20)).toEqual([1, 'gap', 18, 19, 20]);
  });
});

describe('Pagination', () => {
  it('is a named navigation landmark of links with the current page marked', () => {
    render(<Pagination {...props({ page: 2 })} />);
    const nav = screen.getByRole('navigation', { name: 'Results pages' });
    expect(within(nav).getByRole('link', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Page 3' })).toHaveAttribute('href', '/?page=3');
    expect(within(nav).getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/?page=1');
    expect(within(nav).getByRole('link', { name: 'Next page' })).toHaveAttribute('href', '/?page=3');
  });

  it('leaves out Previous on the first page and Next on the last', () => {
    const { rerender } = render(<Pagination {...props({ page: 1 })} />);
    expect(screen.queryByRole('link', { name: 'Previous page' })).not.toBeInTheDocument();
    rerender(<Pagination {...props({ page: 3 })} />);
    expect(screen.queryByRole('link', { name: 'Next page' })).not.toBeInTheDocument();
  });

  it('renders nothing when there is only one page', () => {
    const { container } = render(<Pagination {...props({ pageCount: 1 })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('hides the gap marker from assistive technology', () => {
    render(<Pagination {...props({ page: 10, pageCount: 20 })} />);
    const hidden = screen
      .getAllByRole('listitem', { hidden: true })
      .filter((item) => item.getAttribute('aria-hidden') === 'true');
    // Two gaps (before 9 and after 11); the ellipsis itself is drawn by CSS.
    expect(hidden).toHaveLength(2);
    expect(hidden.every((item) => item.textContent === '')).toBe(true);
  });

  it('lets the owner handle navigation instead of a full page load', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Pagination {...props({ onNavigate })} />);
    await user.click(screen.getByRole('link', { name: 'Page 3' }));
    expect(onNavigate).toHaveBeenCalledWith(3);
  });
});
