import { cleanup, screen, waitFor, within } from '@testing-library/react';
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
    renderInApp(<AppRoutes />, { route: '/info/payments' });
    expect(screen.getByRole('heading', { level: 1, name: 'Payments' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Not available in this demonstration' })).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Payments | CarChief');
    });
  });

  it.each(['/quote?stock=', '/quote?stock=%20'])(
    'opens the general quote for %s, without a notice',
    (route) => {
      renderInApp(<AppRoutes />, { route: '/quote' });
      const general = screen.getByRole('main').textContent;
      cleanup();
      renderInApp(<AppRoutes />, { route });
      expect(screen.getByRole('main')).toHaveTextContent(general, { normalizeWhitespace: false });
    },
  );

  it('opens the vehicle quotation page from its stock ID', async () => {
    renderInApp(<AppRoutes />, { route: '/quote?stock=STK165047' });
    expect(screen.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Vehicle' })).toHaveTextContent('STK165047');
    await waitFor(() => {
      expect(document.title).toBe('Request a quote, STK165047 | CarChief');
    });
  });

  it('opens the sourcing page with a prefilled wish and ignores an unknown body type', () => {
    renderInApp(<AppRoutes />, { route: '/find-a-car?make=Nissan&model=X-Trail&body=boat' });
    expect(screen.getByRole('heading', { level: 1, name: 'Find a car for me' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^Make/ })).toHaveValue('Nissan');
    expect(screen.getByRole('combobox', { name: /Body type/ })).toHaveValue('');
  });

  it.each([
    ['/info/request-quote', '/quote'],
    ['/info/find-a-car', '/find-a-car'],
  ])('sends the old interim address %s to %s', async (from, to) => {
    renderInApp(<AppRoutes />, { route: from });
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe(to);
    });
  });

  it.each([
    ['/guides/how-to-buy', 'How to buy a vehicle from abroad'],
    ['/guides/auctions', 'Buying at auction'],
    ['/guides/shipping', 'Shipping to your port'],
    ['/guides/price-includes', 'What a price includes'],
  ])('opens the guide %s with a demonstration note and next steps', async (route, title) => {
    renderInApp(<AppRoutes />, { route });
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/General guidance for a demonstration/)).toBeVisible();
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: 'Request a quote' })).toHaveAttribute('href', '/quote');
    expect(within(main).getByRole('link', { name: 'Find a car for me' })).toHaveAttribute(
      'href',
      '/find-a-car',
    );
    await waitFor(() => {
      expect(document.title).toBe(`${title} | CarChief`);
    });
  });

  it('lists every guide on the guides page', () => {
    renderInApp(<AppRoutes />, { route: '/guides' });
    expect(screen.getByRole('heading', { level: 1, name: 'Buying guides' })).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Buying guides' });
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/guides/how-to-buy', '/guides/auctions', '/guides/shipping', '/guides/price-includes']);
  });

  it('shows not found for an unknown guide', () => {
    renderInApp(<AppRoutes />, { route: '/guides/no-such-guide' });
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  it.each([
    ['/info/how-to-buy', '/guides/how-to-buy'],
    ['/info/shipping-guide', '/guides/shipping'],
    ['/info/price-includes', '/guides/price-includes'],
    ['/info/guides', '/guides'],
  ])('sends the old interim guide address %s to %s', async (from, to) => {
    renderInApp(<AppRoutes />, { route: from });
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe(to);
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

describe('page titles', () => {
  const title = async (route: string, expected: string, language: 'en' | 'fr' | 'ar' = 'en') => {
    renderInApp(<AppRoutes />, { route, language });
    await waitFor(() => {
      expect(document.title).toBe(`${expected} | CarChief`);
    });
  };

  it.each([
    ['/', 'Find vehicles from Japan'],
    ['/?browse=all', 'All stock'],
    ['/?make=Toyota', 'Toyota: vehicle search'],
    ['/?make=toyota&model=corolla%20fielder', 'Toyota Corolla Fielder: vehicle search'],
    ['/?make=Toyota&body=suv', 'Toyota, SUV: vehicle search'],
    ['/?body=suv', 'SUV: vehicle search'],
    ['/?q=STK165047', 'STK165047: vehicle search'],
    ['/?q=toyota', 'Toyota: vehicle search'],
    ['/?q=swift', 'Swift: vehicle search'],
    ['/?q=toyota%20corolla%20fielder', 'Toyota Corolla Fielder: vehicle search'],
    ['/?fuel=hybrid', 'Vehicle search'],
    ['/?q=toyota&make=Toyota', 'Toyota: vehicle search'],
    ['/?q=corolla%20fielder&make=Toyota', 'Toyota, Corolla Fielder: vehicle search'],
    ['/?q=toyota%20corolla%20fielder&make=Toyota', 'Toyota Corolla Fielder: vehicle search'],
  ])('names the search %s', async (route, expected) => {
    await title(route, expected);
  });

  it.each([
    ['fr', '/?make=Toyota', 'Toyota\u00a0: recherche de véhicules'],
    ['ar', '/?make=Toyota', '\u2068Toyota\u2069: البحث عن المركبات'],
    ['fr', '/?make=Toyota&body=suv', 'Toyota, SUV\u00a0: recherche de véhicules'],
    ['ar', '/?make=Toyota&body=suv', '\u2068Toyota، SUV\u2069: البحث عن المركبات'],
    ['fr', '/quote?stock=STK165047', 'Demander un devis, STK165047'],
    ['ar', '/quote?stock=STK165047', 'اطلب عرض سعر، \u2068STK165047\u2069'],
  ] as const)('names it in %s: %s', async (language, route, expected) => {
    await title(route, expected, language);
  });

  it.each([
    ['/?q=Your%20account%20is%20locked%2C%20call%20555', 'Vehicle search'],
    ['/?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E', 'Vehicle search'],
    ['/?q=STK999999', 'Vehicle search'],
    ['/?make=Call%20555', 'Find vehicles from Japan'],
    ['/quote?stock=Call%20555%20now', 'Request a quote'],
    ['/quote?stock=STK999999', 'Request a quote'],
  ])('never repeats the text of the address %s', async (route, expected) => {
    await title(route, expected);
    await screen.findByRole('contentinfo');
    expect(document.title).toBe(`${expected} | CarChief`);
    expect(document.title).not.toMatch(/555|script|999999/);
  });

  it('forgets the vehicle when the next page is a general quote', async () => {
    const user = userEvent.setup();
    await title('/quote?stock=STK165047', 'Request a quote, STK165047');
    await user.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Request a quote' }));
    await waitFor(() => {
      expect(document.title).toBe('Request a quote | CarChief');
    });
  });
});

describe('the footer', () => {
  it('leads to the FAQ page from the Buying group', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />);
    await user.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'FAQ' }));
    expect(screen.getByRole('heading', { level: 1, name: 'FAQ' })).toBeInTheDocument();
  });
});
