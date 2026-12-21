import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { renderInApp } from '@/test/renderApp';

import { AppRoutes } from './AppRoutes';

afterEach(() => {
  document.title = '';
});

describe('AppRoutes', () => {
  it('renders the homepage at / with one main landmark, one h1, a banner, a search and a footer', () => {
    renderInApp(<AppRoutes />);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Find vehicles from Japan' })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Search vehicles' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('keeps the homepage sections in the approved order', () => {
    renderInApp(<AppRoutes />);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual([
      'Latest arrivals',
      "Can't find the car you're looking for?",
      'Explore vehicles',
      'Premium Collection',
      'Recommended vehicles',
      'How it works',
      'From Japan to your port',
      'Why choose CarChief',
      'About CarChief',
      'Site links',
    ]);
  });

  it('offers a skip link that moves focus to the main content', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />);
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skip).toHaveAttribute('href', '#main-content');
    await user.click(skip);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('sets the document title from the page', async () => {
    renderInApp(<AppRoutes />);
    await waitFor(() => {
      expect(document.title).toBe('Find vehicles from Japan | CarChief');
    });
  });

  it('opens a labelled interim page for a journey that a later phase builds', async () => {
    renderInApp(<AppRoutes />, { route: '/info/request-quote' });
    expect(screen.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Not available in this demonstration' })).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Request a quote | CarChief');
    });
  });

  it('shows a not found page for unknown paths and unknown interim pages', async () => {
    renderInApp(<AppRoutes />, { route: '/info/no-such-page' });
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Page not found | CarChief');
    });
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  });

  it('moves focus to the main content after client-side navigation', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, { route: '/missing' });
    expect(screen.getByRole('main')).not.toHaveFocus();
    await user.click(screen.getByRole('link', { name: 'Go to the home page' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Find vehicles from Japan' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('moves focus to the section a hash link names', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, { route: '/info/about' });
    const [latest] = screen.getAllByRole('link', { name: 'Latest arrivals' });
    if (latest === undefined) throw new Error('a Latest arrivals link is expected');
    await user.click(latest);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Latest arrivals' })).toHaveFocus();
    });
  });

  it('takes a first-time visitor from the search hint to the How it works steps on the same page', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />);
    await user.click(screen.getByRole('link', { name: 'How importing works' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'How it works' })).toHaveFocus();
    });
  });

  it('renders the shell in Arabic with translated landmarks and text', () => {
    renderInApp(<AppRoutes />, { language: 'ar' });
    expect(screen.getByRole('link', { name: 'انتقل إلى المحتوى الرئيسي' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'اللغة' })).toHaveValue('ar');
  });

  it('switches language from the footer selector and announces English fallback', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'de');
    // The header panel holds a second selector, hidden until opened; the visible footer one announces.
    const notices = screen.getAllByText('Deutsch is not available yet. The site is shown in English.');
    expect(notices.some((notice) => notice.closest('[hidden]') === null)).toBe(true);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'fr');
    expect(screen.getByRole('combobox', { name: 'Langue' })).toHaveValue('fr');
  });
});
