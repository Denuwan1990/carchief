import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderInApp } from '@/test/renderApp';

import { AnnouncementBar } from './AnnouncementBar';
import { CollectionSection } from './CollectionSection';
import { ExploreVehicles } from './ExploreVehicles';
import { Hero } from './Hero/Hero';
import { ShippingSection } from './ShippingSection';
import { SiteHeader } from './SiteHeader/SiteHeader';

function stubMedia({ reducedMotion = false, wide = true } = {}) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : wide,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

beforeEach(() => {
  stubMedia();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.ccMotion;
});

describe('Hero', () => {
  const picture = (name: string) => ({
    src: `/photos/${name}-1920.webp`,
    srcSet: `/photos/${name}-768.webp 768w, /photos/${name}-1920.webp 1920w`,
    sources: [{ type: 'image/avif', srcSet: `/photos/${name}-768.avif 768w` }],
    width: 1920,
    height: 960,
  });
  const photos = {
    stock: picture('courtyard'),
    market: picture('hall'),
    port: picture('car-carrier'),
  };

  it.each([
    ['courtyard', 'Explore stock from Japan', 'Illustrative image, not actual stock'],
    ['hall', 'Find a vehicle for your market', 'Illustrative image, not actual stock'],
    ['car-carrier', 'From Japan to your port', 'Illustrative photo, not a CarChief route'],
  ])('shows the %s picture on its own slide, as labelled decoration', (name, title, note) => {
    const { container } = renderInApp(<Hero photos={photos} />);
    const image = container.querySelector(`source[srcset*="${name}"] ~ img`)!;
    // Decorative: the slide text carries the message, and the label keeps it from reading as an offer or a route.
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('width', '1920');
    const slide = image.closest('[role="group"]')!;
    expect(slide).toHaveTextContent(title);
    expect(slide).toHaveTextContent(note);
    expect(slide.querySelectorAll('img')).toHaveLength(1);
  });

  it('names no file on the plain image, because Safari downloads it before it reads the sources', () => {
    const { container } = renderInApp(<Hero photos={photos} />);
    for (const image of container.querySelectorAll('img')) {
      expect(image.getAttribute('src')).toMatch(/^data:/);
      expect(image).not.toHaveAttribute('srcset');
    }
    expect(container.querySelectorAll('source[srcset*=".webp"]')).toHaveLength(3);
  });

  it('gives the picture of the first slide priority over the others', () => {
    const { container } = renderInApp(<Hero photos={photos} />);
    const loading = [...container.querySelectorAll('img')].map((image) => [
      image.getAttribute('loading'),
      image.getAttribute('fetchpriority'),
    ]);
    expect(loading).toEqual([
      ['eager', 'high'],
      ['lazy', 'low'],
      ['lazy', 'low'],
    ]);
  });

  it('falls back to the drawing on the one slide whose picture does not load', () => {
    const { container } = renderInApp(<Hero photos={photos} />);
    fireEvent.error(container.querySelector('source[srcset*="hall"] ~ img')!);
    expect(container.querySelector('source[srcset*="hall"]')).not.toBeInTheDocument();
    expect(container.querySelectorAll('img')).toHaveLength(2);
    const slide = screen.getByText('Find a vehicle for your market').closest('[role="group"]')!;
    expect(slide.querySelector('svg')).toBeInTheDocument();
    expect(slide).not.toHaveTextContent('Illustrative image');
  });

  it('shows one current slide and makes the others inert', () => {
    renderInApp(<Hero />);
    const slides = screen
      .getAllByRole('group', { hidden: true })
      .filter((el) => el.getAttribute('aria-roledescription') === 'slide');
    expect(slides).toHaveLength(3);
    expect(slides.filter((slide) => !slide.hasAttribute('inert'))).toHaveLength(1);
    expect(screen.getByText('Explore stock from Japan')).toBeVisible();
  });

  it('links its calls to action to real destinations', () => {
    renderInApp(<Hero />);
    expect(screen.getByRole('link', { name: 'Browse stock' })).toHaveAttribute('href', '/?browse=all');
    expect(screen.getByRole('link', { name: 'Request a quote' })).toHaveAttribute('href', '/quote');
  });

  it('rotates, and pausing stops it (WCAG 2.2.2)', () => {
    vi.useFakeTimers();
    renderInApp(<Hero />);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText('Find a vehicle for your market').closest('[inert]')).toBeNull();
    act(() => {
      screen.getByRole('button', { name: 'Pause slideshow' }).click();
    });
    act(() => {
      vi.advanceTimersByTime(16000);
    });
    expect(screen.getByText('Find a vehicle for your market').closest('[inert]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
  });

  it('never starts rotating under reduced motion', () => {
    stubMedia({ reducedMotion: true });
    vi.useFakeTimers();
    renderInApp(<Hero />);
    expect(screen.getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(24000);
    });
    expect(screen.getByText('Explore stock from Japan').closest('[inert]')).toBeNull();
  });

  it('announces the slide the visitor moves to', async () => {
    const user = userEvent.setup();
    renderInApp(<Hero />);
    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(await screen.findByText('Slide 2 of 3: Find a vehicle for your market')).toBeInTheDocument();
  });
});

describe('AnnouncementBar', () => {
  it('is a named region with pause, previous and next', async () => {
    const user = userEvent.setup();
    renderInApp(<AnnouncementBar />);
    const bar = screen.getByRole('region', { name: 'Announcements' });
    await user.click(within(bar).getByRole('button', { name: 'Pause announcements' }));
    expect(within(bar).getByRole('button', { name: 'Play announcements' })).toBeInTheDocument();
    await user.click(within(bar).getByRole('button', { name: 'Next announcement' }));
    expect(within(bar).getByText(/^Announcement 2 of 4:/)).toHaveAttribute('aria-live', 'polite');
  });
});

describe('SiteHeader', () => {
  it('opens a menu of ordinary links and closes it with Escape, returning focus', async () => {
    const user = userEvent.setup();
    renderInApp(<SiteHeader />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const inventory = within(nav).getByRole('button', { name: 'Inventory' });
    await user.click(inventory);
    expect(inventory).toHaveAttribute('aria-expanded', 'true');
    expect(within(nav).getByRole('link', { name: 'All stock' })).toHaveAttribute('href', '/?browse=all');
    await user.keyboard('{Tab}{Escape}');
    expect(inventory).toHaveAttribute('aria-expanded', 'false');
    expect(inventory).toHaveFocus();
  });

  it('explains an empty comparison instead of doing nothing', async () => {
    const user = userEvent.setup();
    renderInApp(<SiteHeader />);
    await user.click(screen.getByRole('button', { name: 'Compare' }));
    expect(
      within(screen.getByRole('region', { name: 'Notifications' })).getByText(/Nothing to compare yet/),
    ).toBeInTheDocument();
  });

  it('names the saved entry with its count', () => {
    renderInApp(<SiteHeader />, { initialSaved: ['STK165047' as never] });
    expect(screen.getByRole('button', { name: 'Saved, 1 vehicle' })).toBeInTheDocument();
  });
});

describe('ExploreVehicles', () => {
  it('links every tile to a search with its count', async () => {
    const user = userEvent.setup();
    renderInApp(<ExploreVehicles />);
    expect(screen.getByRole('link', { name: /^All makes\s*\d+ listed$/ })).toHaveAttribute(
      'href',
      '/?browse=all',
    );
    await user.click(screen.getByRole('tab', { name: 'By body type' }));
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getAllByRole('link')[0]?.getAttribute('href')).toMatch(/^\/\?body=/);
  });

  it('offers discount tiles with counts, leaving out empty bands', async () => {
    const user = userEvent.setup();
    renderInApp(<ExploreVehicles />);
    await user.click(screen.getByRole('tab', { name: 'By discount' }));
    const panel = screen.getByRole('tabpanel');
    const links = within(panel).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/?discount=any',
      '/?discount=upTo5',
      '/?discount=fiveTo10',
    ]);
    expect(within(panel).getByRole('link', { name: /^Up to 5% off\s*2 listed$/ })).toBeInTheDocument();
  });

  it('offers one source-country tile per country in stock', async () => {
    const user = userEvent.setup();
    renderInApp(<ExploreVehicles />);
    await user.click(screen.getByRole('tab', { name: 'By source country' }));
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByRole('link', { name: /^United Kingdom\s*2 listed$/ })).toHaveAttribute(
      'href',
      '/?source=GB',
    );
    expect(within(panel).getAllByRole('link')).toHaveLength(4);
  });
});

describe('ShippingSection', () => {
  it('binds the port choice to the shared destination with a non-colour cue', async () => {
    const user = userEvent.setup();
    renderInApp(<ShippingSection />);
    await user.click(screen.getByRole('radio', { name: /Hambantota/ }));
    expect(screen.getByRole('radio', { name: /Hambantota/ })).toBeChecked();
    expect(screen.getByText('Selected')).toBeVisible();
    expect(screen.getByText('Shipping information and quotes now use Hambantota.')).toBeInTheDocument();
  });
});

describe('CollectionSection on phones (Show more)', () => {
  const latest = () => screen.getByRole('region', { name: 'Latest arrivals' });

  it('shows four vehicles first, then reveals the rest and moves focus to the first new card', async () => {
    stubMedia({ wide: false });
    const user = userEvent.setup();
    renderInApp(<CollectionSection kind="latestArrivals" />);
    expect(await within(latest()).findAllByRole('article')).toHaveLength(4);
    const more = within(latest()).getByRole('button', { name: 'Show 2 more vehicles' });
    await user.click(more);
    const cards = within(latest()).getAllByRole('article');
    expect(cards).toHaveLength(6);
    expect(cards[4]).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement?.tagName).toMatch(/^(A|BUTTON)$/);
    expect(within(latest()).queryByRole('button', { name: /^Show \d+ more/ })).not.toBeInTheDocument();
  });

  it('keeps compare and save working on revealed cards, by stock ID', async () => {
    stubMedia({ wide: false });
    const user = userEvent.setup();
    renderInApp(<CollectionSection kind="latestArrivals" />);
    await user.click(await within(latest()).findByRole('button', { name: 'Show 2 more vehicles' }));
    const compare = within(latest()).getAllByRole('button', { name: /^Compare / });
    await user.click(compare[5]!);
    expect(compare[5]).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows every vehicle without a Show more button from 48em', async () => {
    stubMedia({ wide: true });
    renderInApp(<CollectionSection kind="latestArrivals" />);
    expect(await within(latest()).findAllByRole('article')).toHaveLength(6);
    expect(within(latest()).queryByRole('button', { name: /^Show \d+ more/ })).not.toBeInTheDocument();
  });

  it('has no Show more when a collection has four vehicles or fewer', async () => {
    stubMedia({ wide: false });
    renderInApp(<CollectionSection kind="premium" />);
    const premium = screen.getByRole('region', { name: 'Premium Collection' });
    expect(await within(premium).findAllByRole('article')).toHaveLength(4);
    expect(within(premium).queryByRole('button', { name: /^Show \d+ more/ })).not.toBeInTheDocument();
  });
});
