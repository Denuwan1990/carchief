import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { ErrorBoundary } from './ErrorBoundary';

function Broken(): never {
  throw new Error('render failure');
}

describe('ErrorBoundary', () => {
  const consoleError = vi.spyOn(console, 'error');
  beforeEach(() => {
    consoleError.mockImplementation(() => undefined);
  });
  afterEach(() => {
    consoleError.mockReset();
  });

  it('renders its children when nothing fails', () => {
    renderWithProviders(
      <ErrorBoundary>
        <p>Healthy content</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('Healthy content')).toBeInTheDocument();
  });

  it('replaces a failed subtree with an accessible recovery message', () => {
    renderWithProviders(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
  });

  it('shows the recovery message in the current language', () => {
    renderWithProviders(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
      { language: 'fr' },
    );
    expect(screen.getByRole('button', { name: 'Recharger la page' })).toBeInTheDocument();
  });
});
