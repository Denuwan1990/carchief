import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useScrollRestoration } from './useScrollRestoration';

let scrollY = 0;
const scrollTo = vi.fn((_x: number, y: number) => {
  scrollY = y;
});

beforeEach(() => {
  scrollY = 0;
  scrollTo.mockClear();
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() =>
    // A browser lowers scrollY as soon as shorter content is in the document.
    document.querySelector('[data-short-page]') === null ? scrollY : Math.min(scrollY, 600),
  );
  vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function Harness() {
  useScrollRestoration();
  const navigate = useNavigate();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          void navigate('/?page=2');
        }}
      >
        Push
      </button>
      <button
        type="button"
        onClick={() => {
          void navigate(-1);
        }}
      >
        Back
      </button>
      <button
        type="button"
        onClick={() => {
          void navigate(1);
        }}
      >
        Forward
      </button>
    </>
  );
}

/** Scrolls like a browser: the position changes, then a scroll event follows. */
const scrollPageTo = (y: number) => {
  scrollY = y;
  window.dispatchEvent(new Event('scroll'));
};

const flushFrames = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
};

describe('useScrollRestoration', () => {
  it('returns to the position a page was left at when going Back and Forward', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/?browse=all']}>
        <Harness />
      </MemoryRouter>,
    );
    scrollPageTo(1800);
    await user.click(screen.getByRole('button', { name: 'Push' }));
    await flushFrames();
    expect(scrollTo).not.toHaveBeenCalled();

    scrollPageTo(400);
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await flushFrames();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 1800);

    await user.click(screen.getByRole('button', { name: 'Forward' }));
    await flushFrames();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 400);
  });

  it('keeps the position the visitor left, not the one a shorter next page forces', async () => {
    const user = userEvent.setup();
    function ShorterNextPage() {
      const { search } = useLocation();
      return search === '?page=2' ? <p data-short-page="">Short page</p> : <p>Long page</p>;
    }
    render(
      <MemoryRouter initialEntries={['/?browse=long']}>
        <Harness />
        <ShorterNextPage />
      </MemoryRouter>,
    );
    scrollPageTo(1800);
    await user.click(screen.getByRole('button', { name: 'Push' }));
    await flushFrames();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await flushFrames();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 1800);
  });

  it('returns to the top of a page the visitor never scrolled', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/?browse=never-scrolled']}>
        <Harness />
      </MemoryRouter>,
    );
    await flushFrames();
    expect(scrollTo).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Push' }));
    await user.click(screen.getByRole('button', { name: 'Push' }));
    scrollPageTo(900);
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await flushFrames();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  describe('while the page still loads its vehicles', () => {
    /** The list above the position grows when it has loaded, and the browser then moves the page with it. */
    async function goBackToALoadingPage() {
      const user = userEvent.setup();
      let pageHeight = 5000;
      vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => pageHeight);
      function LoadingPage() {
        const { search } = useLocation();
        const [isLoading, setIsLoading] = useState(true);
        const finish = () => {
          setIsLoading(false);
          pageHeight += 1000;
          scrollY += 1000;
        };
        return search === '?page=2' ? null : (
          <>
            <ul aria-busy={isLoading} />
            <button type="button" onClick={finish}>
              Vehicles arrive
            </button>
          </>
        );
      }
      render(
        <MemoryRouter initialEntries={['/?browse=slow']}>
          <Harness />
          <LoadingPage />
        </MemoryRouter>,
      );
      scrollPageTo(1800);
      await user.click(screen.getByRole('button', { name: 'Push' }));
      await user.click(screen.getByRole('button', { name: 'Back' }));
      await flushFrames();
      expect(scrollY).toBe(1800);
      return () => user.click(screen.getByRole('button', { name: 'Vehicles arrive' }));
    }

    it('keeps the position when the vehicles arrive', async () => {
      const finish = await goBackToALoadingPage();
      await finish();
      await flushFrames();
      expect(scrollY).toBe(1800);
    });

    it('stops as soon as the visitor scrolls', async () => {
      const finish = await goBackToALoadingPage();
      scrollPageTo(500);
      await flushFrames();
      expect(scrollY).toBe(500);
      await finish();
      await flushFrames();
      expect(scrollY).toBe(1500);
    });
  });

  it('asks the browser not to restore on its own, because content loads after the route changes', () => {
    render(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    );
    expect(window.history.scrollRestoration).toBe('manual');
  });
});
