import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderInApp } from '@/test/renderApp';

import { AppRoutes } from './AppRoutes';

/** jsdom has no layout, so these tests check who moves scroll and focus; tests/e2e/navigation.spec.ts checks the pixels. */
const scrollTo = vi.fn();

beforeEach(() => {
  scrollTo.mockClear();
  vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const footerLink = (name: string | RegExp) =>
  within(screen.getByRole('contentinfo')).getByRole('link', { name });

describe('AppLayout navigation', () => {
  it('starts a new page at the top with focus on the main landmark', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />);
    await user.click(footerLink(/Find a car for me/i));
    expect(screen.getByRole('heading', { level: 1, name: 'Find a car for me' })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('does not let focusing main scroll the page a second time', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />);
    const focus = vi.spyOn(screen.getByRole('main'), 'focus');
    await user.click(footerLink('Shipping guide'));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('treats the same path with another query as a new page away from the homepage', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, { route: '/quote?stock=STK165047' });
    await screen.findByRole('region', { name: 'Vehicle' });
    await user.click(footerLink('Request a quote'));
    expect(screen.getByRole('textbox', { name: /What would you like a quote for/ })).toBeInTheDocument();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('returns to the top when a link opens the page the visitor is already on', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, { route: '/find-a-car' });
    await user.click(footerLink(/Find a car for me/i));
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it.each([
    ['the homepage', '/'],
    ['another page', '/quote'],
  ])('moves to the results heading when a link on %s opens a search', async (_from, route) => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, { route });
    scrollTo.mockClear();
    await user.click(footerLink('All stock'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'All stock' })).toHaveFocus();
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('leaves focus in the search field when Clear search ends a search', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, { route: '/?browse=all' });
    const clear = await screen.findByRole('link', { name: 'Clear search' });
    scrollTo.mockClear();
    await user.click(clear);
    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Stock ID, make or model' })).toHaveFocus();
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe('Back to an address on the same path', () => {
  function GoBack() {
    const navigate = useNavigate();
    return (
      <button
        type="button"
        onClick={() => {
          void navigate(-1);
        }}
      >
        Go back
      </button>
    );
  }

  async function openSearch() {
    const user = userEvent.setup();
    renderInApp(
      <>
        <AppRoutes />
        <GoBack />
      </>,
    );
    await user.click(footerLink('All stock'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'All stock' })).toHaveFocus();
    });
    return screen.getByRole('button', { name: 'Go back' });
  }

  it('moves focus to main when it was lost with the element that held it', async () => {
    const back = await openSearch();
    // Not a user click, which would move focus to the button: the heading that holds it goes with the search.
    fireEvent.click(back);
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
    });
    await waitFor(() => {
      expect(screen.getByRole('main')).toHaveFocus();
    });
  });

  it('leaves focus where it is when its element is still there', async () => {
    const back = await openSearch();
    back.focus();
    fireEvent.click(back);
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
    });
    await act(() => new Promise((done) => setTimeout(done, 100)));
    expect(back).toHaveFocus();
  });

  /** A result that keeps focus after Back and goes a moment later, when a slow search answers. */
  async function backWithFocusInMain() {
    const back = await openSearch();
    const result = document.createElement('button');
    screen.getByRole('main').append(result);
    result.focus();
    fireEvent.click(back);
    await act(() => new Promise((done) => setTimeout(done, 100)));
    expect(result).toHaveFocus();
    return result;
  }
  const settle = () => act(() => new Promise((done) => setTimeout(done, 100)));

  it('moves focus to main when its element goes a moment later', async () => {
    const result = await backWithFocusInMain();
    result.remove();
    await settle();
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('stops watching once the visitor has pressed somewhere else', async () => {
    const result = await backWithFocusInMain();
    fireEvent.pointerDown(document.body);
    result.blur();
    result.remove();
    await settle();
    expect(document.body).toHaveFocus();
  });
});

describe('A request page after its request was sent', () => {
  async function sendGeneralQuote(route: string) {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, {
      route,
      initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
    });
    if (route === '/quote') {
      await user.type(
        screen.getByRole('textbox', { name: /What would you like a quote for/ }),
        'A 2020 hybrid wagon',
      );
    } else {
      await screen.findByRole('region', { name: 'Vehicle' });
    }
    await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Test Buyer');
    await user.type(screen.getByRole('textbox', { name: /Email address/ }), 'buyer@example.test');
    await user.click(screen.getByRole('button', { name: 'Send quote request' }));
    await screen.findByText('DEMO-Q-0001');
    return user;
  }

  it('opens the general form, not the earlier vehicle confirmation, from a Request a quote link', async () => {
    const user = await sendGeneralQuote('/quote?stock=STK165047');
    await user.click(footerLink('Request a quote'));
    expect(screen.getByRole('textbox', { name: /What would you like a quote for/ })).toBeInTheDocument();
    expect(screen.queryByText('DEMO-Q-0001')).not.toBeInTheDocument();
  });

  it('opens a new form when a link to the same page is used after the confirmation', async () => {
    const user = await sendGeneralQuote('/quote');
    await user.click(footerLink('Request a quote'));
    expect(screen.getByRole('textbox', { name: /What would you like a quote for/ })).toHaveValue('');
    expect(screen.queryByText('DEMO-Q-0001')).not.toBeInTheDocument();
  });

  it('keeps what was typed when a link to the same page is used before sending', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />, { route: '/quote' });
    await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Test Buyer');
    await user.click(footerLink('Request a quote'));
    expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveValue('Test Buyer');
  });
});
