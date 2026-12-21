import { ArrowRight, Check } from 'lucide-react';
import { useIntl } from 'react-intl';

import { useDestination, useDestinationNames } from '@/features/destination';
import { Accordion, ButtonLink, Container, Icon, Surface, cx } from '@/ui';

import { infoHref } from './infoPages';
import { sectionMessages as m } from './messages';
import section from './section.module.css';
import { SectionHeading } from './SectionHeading';
import styles from './ShippingSection.module.css';

const services = [
  ['shipping', m.serviceShipping, m.serviceShippingBody],
  ['docs', m.serviceDocs, m.serviceDocsBody],
  ['insurance', m.serviceInsurance, m.serviceInsuranceBody],
  ['clearance', m.serviceClearance, m.serviceClearanceBody],
] as const;

/**
 * From Japan to your port. The port choice is bound to the shared
 * destination; the chosen port carries a check icon and a "Selected" word, so
 * the state never depends on colour alone. The world map waits for its
 * licensed illustration.
 */
export function ShippingSection() {
  const intl = useIntl();
  const destination = useDestination();
  const { portName, countryName } = useDestinationNames();
  const ports = destination.portsFor(null);
  const selectedId = destination.selection.portId;

  return (
    <Surface
      as="section"
      tone="dark"
      aria-labelledby="shipping-heading"
      className={cx(section.section, section.dark)}
    >
      <Container>
        <SectionHeading
          id="shipping-heading"
          title={intl.formatMessage(m.shippingTitle)}
          action={
            <ButtonLink variant="outline" size="sm" href={infoHref('shipping-guide')} endIcon={ArrowRight}>
              {intl.formatMessage(m.shippingGuide)}
            </ButtonLink>
          }
        />
        <div className={styles.layout}>
          <fieldset className={styles.ports}>
            <legend className={styles.legend}>{intl.formatMessage(m.shippingLegend)}</legend>
            <div className={styles.options}>
              {ports.map((port) => {
                const isSelected = port.id === selectedId;
                return (
                  <label key={port.id} className={styles.option} data-selected={isSelected || undefined}>
                    <input
                      type="radio"
                      name="shipping-port"
                      value={port.id}
                      checked={isSelected}
                      className={styles.radio}
                      onChange={() => {
                        destination.setPort(port.id);
                      }}
                    />
                    <span className={styles.optionText}>
                      <span className={styles.portName}>{portName(port)}</span>
                      <span className={styles.country}>{countryName(port.countryCode)}</span>
                    </span>
                    {isSelected && (
                      <span className={styles.selected}>
                        <Icon icon={Check} size={16} />
                        {intl.formatMessage(m.shippingSelected)}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            <p className={styles.hint} role="status">
              {intl.formatMessage(m.shippingHint, {
                port: destination.port === null ? 'none' : portName(destination.port),
              })}
            </p>
          </fieldset>
          <div>
            <h3 className={styles.servicesTitle}>{intl.formatMessage(m.servicesTitle)}</h3>
            <Accordion
              tone="dark"
              headingLevel={4}
              items={services.map(([id, title, body]) => ({
                id,
                title: intl.formatMessage(title),
                content: <p className={styles.serviceBody}>{intl.formatMessage(body)}</p>,
              }))}
            />
          </div>
        </div>
      </Container>
    </Surface>
  );
}
