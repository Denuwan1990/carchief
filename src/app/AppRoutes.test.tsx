import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { AppRoutes } from './AppRoutes';

afterEach(() => {
  document.title = '';
});

describe('AppRoutes', () => {
  it('renders the foundation page at / with one main landmark and a level one heading', () => {
    renderWithProviders(<AppRoutes />);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Engineering foundation' })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('offers a skip link that targets the main content', () => {
    renderWithProviders(<AppRoutes />);
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skip).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('sets the document title from the page', async () => {
    renderWithProviders(<AppRoutes />);
    await waitFor(() => {
      expect(document.title).toBe('Engineering foundation | CarChief');
    });
  });

  it('shows a not found page with a way home for unknown paths', async () => {
    renderWithProviders(<AppRoutes />, { route: '/does-not-exist' });
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Page not found | CarChief');
    });
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  });

  it('moves focus to the main content after client-side navigation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/missing' });
    expect(screen.getByRole('main')).not.toHaveFocus();
    await user.click(screen.getByRole('link', { name: 'Go to the home page' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Engineering foundation' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('renders the shell in Arabic with translated landmarks and text', () => {
    renderWithProviders(<AppRoutes />, { language: 'ar' });
    expect(screen.getByRole('link', { name: 'انتقل إلى المحتوى الرئيسي' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'اللغة' })).toHaveValue('ar');
  });

  it('switches language from the selector and announces English fallback', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'de');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Deutsch is not available yet. The site is shown in English.',
    );
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'fr');
    expect(screen.getByRole('combobox', { name: 'Langue' })).toHaveValue('fr');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
