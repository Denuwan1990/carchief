import { defineMessages, useIntl, type NoMessageValues } from 'react-intl';

import { Select } from '@/ui';

import { useCurrency } from './CurrencyProvider';

const messages = defineMessages<{
  label: NoMessageValues;
  hint: NoMessageValues;
  option: { code: string; name: string };
}>({
  label: { id: 'currency.label', defaultMessage: 'Currency' },
  hint: {
    id: 'currency.hint',
    defaultMessage:
      'Prices are converted at fixed sample rates for guidance. Your quote confirms the amount.',
  },
  option: { id: 'currency.option', defaultMessage: '{code}, {name}' },
});

export interface CurrencySelectProps {
  readonly className?: string | undefined;
}

/** Display currency for prices. Values stay in USD; only the shown amount changes. */
export function CurrencySelect({ className }: CurrencySelectProps) {
  const intl = useIntl();
  const { currency, currencies, setCurrency } = useCurrency();
  return (
    <Select
      className={className}
      label={intl.formatMessage(messages.label)}
      description={intl.formatMessage(messages.hint)}
      value={currency.code}
      options={currencies.map((option) => ({
        value: option.code,
        label: intl.formatMessage(messages.option, {
          code: option.code,
          name: intl.formatDisplayName(option.code, { type: 'currency' }) ?? option.code,
        }),
      }))}
      onChange={setCurrency}
    />
  );
}
