import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ImageWithFallback } from './ImageWithFallback';

const base = {
  alt: '2024 Suzuki Swift Hybrid, front three-quarter view',
  width: 800,
  height: 600,
  fallbackLabel: 'Photo not available',
} as const;

describe('ImageWithFallback', () => {
  it('renders a lazy image with intrinsic size inside a frame that reserves the ratio', () => {
    const { container } = render(<ImageWithFallback {...base} src="/stock/STK165047.jpg" />);
    const image = screen.getByRole('img', { name: base.alt });
    expect(image).toHaveAttribute('src', '/stock/STK165047.jpg');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('width', '800');
    expect(image).toHaveAttribute('height', '600');
    expect(container.firstElementChild).toHaveStyle({ aspectRatio: '4 / 3' });
  });

  it('passes responsive and priority hints through', () => {
    render(
      <ImageWithFallback
        {...base}
        src="/stock/STK165047-800.jpg"
        srcSet="/stock/STK165047-400.jpg 400w, /stock/STK165047-800.jpg 800w"
        sizes="(width >= 48em) 50vw, 100vw"
        loading="eager"
        fetchPriority="high"
        ratio="16 / 9"
        fit="contain"
      />,
    );
    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('srcset', '/stock/STK165047-400.jpg 400w, /stock/STK165047-800.jpg 800w');
    expect(image).toHaveAttribute('sizes', '(width >= 48em) 50vw, 100vw');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image.parentElement).toHaveAttribute('data-fit', 'contain');
    expect(image.parentElement).toHaveStyle({ aspectRatio: '16 / 9' });
  });

  it('offers modern formats first and keeps the image as the last choice', () => {
    render(
      <ImageWithFallback
        {...base}
        src="/stock/swift-800.webp"
        srcSet="/stock/swift-400.webp 400w, /stock/swift-800.webp 800w"
        sources={[{ type: 'image/avif', srcSet: '/stock/swift-400.avif 400w, /stock/swift-800.avif 800w' }]}
        sizes="50vw"
      />,
    );
    const image = screen.getByRole('img', { name: base.alt });
    const picture = image.closest('picture');
    const source = picture?.querySelector('source');
    expect(source).toHaveAttribute('type', 'image/avif');
    expect(source).toHaveAttribute('srcset', '/stock/swift-400.avif 400w, /stock/swift-800.avif 800w');
    expect(source).toHaveAttribute('sizes', '50vw');
    expect(picture?.lastElementChild).toBe(image);
    fireEvent.error(image);
    expect(screen.getByText('Photo not available')).toBeInTheDocument();
  });

  it('shows the fallback when there is no source', () => {
    const { container } = render(<ImageWithFallback {...base} />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Photo not available')).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('switches to the fallback when the image fails to load and recovers for a new source', () => {
    const { rerender } = render(<ImageWithFallback {...base} src="/stock/missing.jpg" />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('Photo not available')).toBeInTheDocument();
    rerender(<ImageWithFallback {...base} src="/stock/STK165047.jpg" />);
    expect(screen.getByRole('img', { name: base.alt })).toBeInTheDocument();
  });

  it('keeps a decorative image and its fallback out of the accessibility tree', () => {
    const { container } = render(<ImageWithFallback {...base} alt="" src="/stock/missing.jpg" />);
    const image = container.querySelector('img');
    expect(image).toHaveAttribute('alt', '');
    if (image) fireEvent.error(image);
    const fallback = screen.getByText('Photo not available').closest('[aria-hidden="true"]');
    expect(fallback).not.toBeNull();
  });
});
