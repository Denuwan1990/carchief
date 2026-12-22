import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import { useInventory } from '@/features/inventory';
import { emptySearch, searchHref, searchMessages } from '@/features/inventory-search';
import { useCountryName, useCurrency } from '@/features/locale';
import { Container, Tabs } from '@/ui';

import styles from './ExploreVehicles.module.css';
import { sectionMessages as m } from './messages';
import section from './section.module.css';
import { SectionHeading } from './SectionHeading';

interface Tile {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly href: string;
}

const priceBandsUsd = [10000, 20000, 30000] as const;

/**
 * Shop-by tabs. Every tile is a link to a search, with the count
 * from the demonstration stock, so nothing is a dead end. Bands and
 * countries with no stock are left out rather than shown as empty tiles.
 */
export function ExploreVehicles() {
  const intl = useIntl();
  const { catalogue } = useInventory();
  const { currency, convertFromUsd } = useCurrency();
  const countryName = useCountryName();
  const money = (usd: number) =>
    intl.formatNumber(convertFromUsd(usd), {
      style: 'currency',
      currency: currency.code,
      currencyDisplay: 'code',
      maximumFractionDigits: 0,
    });
  const countBelow = (max: number) => catalogue.knownPricesUsd.filter((price) => price <= max).length;

  const makes: Tile[] = [
    { key: 'all', label: intl.formatMessage(m.allMakes), count: catalogue.total, href: '/?browse=all' },
    ...catalogue.makes.map((make) => ({
      key: make.name,
      label: make.name,
      count: make.count,
      href: searchHref({ ...emptySearch, make: make.name }),
    })),
  ];
  const bodies: Tile[] = catalogue.bodyTypes.map(({ bodyType, count }) => ({
    key: bodyType,
    label: intl.formatMessage(searchMessages.bodyTypeValue, { bodyType }),
    count,
    href: searchHref({ ...emptySearch, bodyType }),
  }));
  const lastBand = priceBandsUsd[priceBandsUsd.length - 1] ?? 0;
  const prices: Tile[] = [
    ...priceBandsUsd.map((max) => ({
      key: `max-${String(max)}`,
      label: intl.formatMessage(m.underPrice, { amount: money(max) }),
      count: countBelow(max),
      href: searchHref({ ...emptySearch, priceUsd: { from: null, to: max } }),
    })),
    {
      key: `min-${String(lastBand)}`,
      label: intl.formatMessage(m.overPrice, { amount: money(lastBand) }),
      count: catalogue.knownPricesUsd.filter((price) => price >= lastBand).length,
      href: searchHref({ ...emptySearch, priceUsd: { from: lastBand, to: null } }),
    },
  ];
  const discounts: Tile[] = catalogue.discounts.map(({ value, count }) => ({
    key: value,
    label: intl.formatMessage(m.discountBand, { band: value }),
    count,
    href: searchHref({ ...emptySearch, discount: value }),
  }));
  const sources: Tile[] = catalogue.sourceCountries
    .map(({ value, count }) => ({
      key: value,
      label: countryName(value),
      count,
      href: searchHref({ ...emptySearch, sourceCountries: [value] }),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, intl.locale));

  const grid = (tiles: readonly Tile[]) => (
    <ul className={styles.tiles}>
      {tiles.map((tile) => (
        <li key={tile.key} className={styles.item}>
          {/* Label and count are block elements, so the link's name reads "Honda 2 listed" with a break between. */}
          <Link className={styles.tile} to={tile.href}>
            <span className={styles.label}>{tile.label}</span>
            <span className={styles.count}>{intl.formatMessage(m.listed, { count: tile.count })}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby="explore-heading" className={section.section}>
      <Container>
        <SectionHeading
          id="explore-heading"
          title={intl.formatMessage(m.exploreTitle)}
          description={intl.formatMessage(m.exploreDescription)}
        />
        <Tabs
          label={intl.formatMessage(m.exploreTabs)}
          items={[
            { id: 'make', label: intl.formatMessage(m.byMake), content: grid(makes) },
            { id: 'body', label: intl.formatMessage(m.byBody), content: grid(bodies) },
            { id: 'price', label: intl.formatMessage(m.byPrice), content: grid(prices) },
            { id: 'discount', label: intl.formatMessage(m.byDiscount), content: grid(discounts) },
            { id: 'source', label: intl.formatMessage(m.bySource), content: grid(sources) },
          ]}
        />
      </Container>
    </section>
  );
}
