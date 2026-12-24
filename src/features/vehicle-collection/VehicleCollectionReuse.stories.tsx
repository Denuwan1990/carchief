import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { expect, userEvent, within } from 'storybook/test';

import type { VehicleSummary } from '@/domain';
import { LocalInventorySource } from '@/services';
import { Button, EmptyState, ErrorState, Surface } from '@/ui';

import { CompareProvider } from '../compare';
import { WishlistProvider } from '../wishlist';
import { VehicleCollectionGrid } from './VehicleCollectionGrid';

/*
 * Patterns page: one VehicleCollectionGrid (and one VehicleCard) reused in the
 * four documented homepage contexts. Data comes through the InventorySource
 * contract, exactly as the application will load it.
 */

const source = new LocalInventorySource();

interface Loaded {
  readonly latest: readonly VehicleSummary[];
  readonly premium: readonly VehicleSummary[];
  readonly recommended: readonly VehicleSummary[];
  readonly results: readonly VehicleSummary[];
}

const withFeatures: Decorator = (Story) => (
  <MemoryRouter>
    <WishlistProvider>
      <CompareProvider>
        <Story />
      </CompareProvider>
    </WishlistProvider>
  </MemoryRouter>
);

const meta = {
  title: 'Patterns/Vehicle collections',
  decorators: [withFeatures],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'The same `VehicleCollectionGrid` and `VehicleCard` serve Latest Arrivals, the Premium collection (dark surface, `layout="premium"`), Recommended vehicles and Search results. Only props and the surrounding surface change.',
          '',
          'Saving or comparing a vehicle in one section updates every section that shows it, because the wishlist and comparison are keyed by stock ID. Switch Language and Currency in the toolbar: card text and prices come from the catalogues and the currency provider; the section headings are story text in English, French and Arabic until the homepage sections exist.',
        ].join('\n'),
      },
    },
  },
  loaders: [
    async (): Promise<Loaded> => {
      const [latest, premium, recommended, search] = await Promise.all([
        source.listCollection('latestArrivals'),
        source.listCollection('premium'),
        source.listCollection('recommended'),
        source.search({ keyword: 'Toyota Sienta' }),
      ]);
      return { latest, premium, recommended, results: search.items };
    },
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const section = { padding: '32px 24px', display: 'grid', gap: 16 } as const;

/*
 * Section headings are story text, not catalogue messages: stories are outside
 * message extraction, and the real section headings arrive with the homepage
 * sections. They follow the Language toolbar so the page reads in one language.
 */
const sectionHeadings = {
  en: {
    latest: 'Latest arrivals',
    premium: 'Premium collection',
    recommended: 'Recommended vehicles',
    results: 'Search results: 2 vehicles for “Toyota Sienta”',
  },
  fr: {
    latest: 'Derniers arrivages',
    premium: 'Collection premium',
    recommended: 'Véhicules recommandés',
    results: 'Résultats : 2 véhicules pour « Toyota Sienta »',
  },
  ar: {
    latest: 'أحدث الوصولات',
    premium: 'المجموعة المميزة',
    recommended: 'مركبات موصى بها',
    results: 'نتائج البحث: مركبتان لـ «Toyota Sienta»',
  },
} as const;

const headingsFor = (locale: unknown) =>
  locale === 'fr' || locale === 'ar' ? sectionHeadings[locale] : sectionHeadings.en;

const renderFourContexts: NonNullable<Story['render']> = (_args, { loaded, globals }) => {
  const data = loaded as Loaded;
  const headings = headingsFor(globals.locale);
  return (
    <div>
      <section aria-labelledby="latest" style={section}>
        <h2 id="latest">{headings.latest}</h2>
        <VehicleCollectionGrid vehicles={data.latest.slice(0, 4)} labelledBy="latest" />
      </section>
      <Surface tone="dark" as="section" aria-labelledby="premium">
        <div style={section}>
          <h2 id="premium">{headings.premium}</h2>
          <VehicleCollectionGrid vehicles={data.premium} labelledBy="premium" layout="premium" />
        </div>
      </Surface>
      <section aria-labelledby="recommended" style={section}>
        <h2 id="recommended">{headings.recommended}</h2>
        <VehicleCollectionGrid vehicles={data.recommended} labelledBy="recommended" />
      </section>
      <section aria-labelledby="results" style={section}>
        <h2 id="results">{headings.results}</h2>
        <VehicleCollectionGrid vehicles={data.results} labelledBy="results" />
      </section>
    </div>
  );
};

export const FourContexts: Story = {
  render: renderFourContexts,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = canvas.getAllByRole('button', { name: 'Save 2021 Toyota Sienta G, CCD-104501' });
    if (first === undefined) throw new Error('Expected a save button for CCD-104501');
    await userEvent.click(first);
    const saved = canvas.getAllByRole('button', { name: /^Save 2021 Toyota Sienta G, CCD-104501$/ });
    await expect(saved.length).toBeGreaterThan(1);
    for (const button of saved) await expect(button).toHaveAttribute('aria-pressed', 'true');
  },
};

/** The same-name regression as a story: save one of two "2021 Toyota Sienta G" cards, then reorder. */
export const SameNameReorder: Story = {
  render: (_args, { loaded }) => {
    const data = loaded as Loaded;
    const [reversed, setReversed] = useState(false);
    const vehicles = reversed ? [...data.results].reverse() : data.results;
    return (
      <section aria-labelledby="twins" style={section}>
        <h2 id="twins">Two vehicles, one display name</h2>
        <div>
          <Button
            variant="secondary"
            onPress={() => {
              setReversed((value) => !value);
            }}
          >
            Reverse order
          </Button>
        </div>
        <VehicleCollectionGrid vehicles={vehicles} labelledBy="twins" />
      </section>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save 2021 Toyota Sienta G, CCD-104502' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Reverse order' }));
    await expect(
      canvas.getByRole('button', { name: 'Save 2021 Toyota Sienta G, CCD-104502' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      canvas.getByRole('button', { name: 'Save 2021 Toyota Sienta G, CCD-104501' }),
    ).toHaveAttribute('aria-pressed', 'false');
  },
};

export const Loading: Story = {
  render: () => (
    <section aria-labelledby="loading" style={section}>
      <h2 id="loading">Latest arrivals</h2>
      <VehicleCollectionGrid vehicles={[]} labelledBy="loading" isLoading />
    </section>
  ),
};

export const EmptyPremiumCollection: Story = {
  render: () => (
    <Surface tone="dark" as="section" aria-labelledby="premium-empty">
      <div style={section}>
        <h2 id="premium-empty">Premium collection</h2>
        <EmptyState
          headingLevel={3}
          title="No premium vehicles right now"
          description="Tell us what you are looking for and we will source it."
          actions={<Button variant="secondary">Find a car for me</Button>}
        />
      </div>
    </Surface>
  ),
};

export const LoadFailureWithRetry: Story = {
  render: () => {
    const [state, setState] = useState<'error' | 'loading' | 'ready'>('error');
    const [vehicles, setVehicles] = useState<readonly VehicleSummary[]>([]);
    const source = new LocalInventorySource({ simulation: { latencyMs: 300 } });
    return (
      <section aria-labelledby="retry" style={section}>
        <h2 id="retry">Recommended vehicles</h2>
        {state === 'error' ? (
          <ErrorState
            headingLevel={3}
            title="Vehicles could not be loaded"
            description="Check your connection and try again."
            retryLabel="Try again"
            retryingLabel="Loading"
            onRetry={() => {
              // Retrying swaps to the loading grid, whose status message announces "Loading vehicles".
              setState('loading');
              void source.listCollection('recommended').then((items) => {
                setVehicles(items);
                setState('ready');
              });
            }}
          />
        ) : (
          <VehicleCollectionGrid vehicles={vehicles} labelledBy="retry" isLoading={state === 'loading'} />
        )}
      </section>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(
      await canvas.findByRole('button', { name: 'Save 2021 Toyota Sienta G, CCD-104501' }),
    ).toBeInTheDocument();
  },
};

export const RightToLeft: Story = {
  render: renderFourContexts,
  globals: { locale: 'ar' },
};

export const Reflow320: Story = {
  render: (_args, { loaded }) => {
    const data = loaded as Loaded;
    return (
      <section aria-labelledby="narrow" style={section}>
        <h2 id="narrow">Latest arrivals</h2>
        <VehicleCollectionGrid vehicles={data.latest.slice(0, 2)} labelledBy="narrow" />
      </section>
    );
  },
  globals: { viewport: { value: 'reflow320' } },
};
