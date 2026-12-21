import { useIntl } from 'react-intl';

import {
  AboutLinks,
  CollectionSection,
  CustomSourcing,
  DocumentTitle,
  ExploreVehicles,
  HeroSearch,
  heroMessages,
  HowItWorks,
  ShippingSection,
  WhyChoose,
} from '@/sections';

/** The homepage in the approved design order. Header, footer and compare tray come from the layout. */
export function HomePage() {
  const intl = useIntl();
  return (
    <>
      <DocumentTitle page={intl.formatMessage(heroMessages.h1)} />
      <HeroSearch />
      <CollectionSection kind="latestArrivals" />
      <CustomSourcing />
      <ExploreVehicles />
      <CollectionSection kind="premium" />
      <CollectionSection kind="recommended" />
      <HowItWorks />
      <ShippingSection />
      <WhyChoose />
      <AboutLinks />
    </>
  );
}
