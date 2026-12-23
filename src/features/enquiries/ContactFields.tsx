import { useMemo } from 'react';
import { useIntl, type IntlShape } from 'react-intl';

import {
  contactLimits,
  replyChannels,
  toWesternDigits,
  type ContactDetails,
  type ContactField,
  type ContactIssue,
  type ContactIssues,
} from '@/domain';
import type { RequestField } from '@/services';
import { Combobox, FieldRow, RadioGroup, TextField, type ComboboxItem, type ErrorSummaryItem } from '@/ui';

import { useCountryName } from '../locale';
import styles from './Enquiry.module.css';
import { useEnquiryServices } from './EnquiryServicesProvider';
import { enquiryMessages as m } from './messages';

export interface ContactFieldsProps {
  /** Prefix for the field ids (`{prefix}-name`, `-email`, `-reply`, `-dial`, `-phone`). */
  readonly idPrefix: string;
  readonly value: ContactDetails;
  readonly onChange: (value: ContactDetails) => void;
  /** Issues to show, set after a submit attempt. */
  readonly issues: ContactIssues;
  /** Fields the service refused, marked until they change. */
  readonly refused?: ReadonlySet<RequestField> | undefined;
}

const contactFieldId = (idPrefix: string, field: ContactField) =>
  `${idPrefix}-${field === 'contactCountry' ? 'dial' : field}`;

/** The page order of the contact fields that a service can refuse. */
const contactFieldOrder = ['name', 'email', 'replyBy', 'contactCountry', 'phone'] as const;

/** The contact fields as comparable values, to tell when a refused one has changed. */
export const contactValues = (contact: ContactDetails) => ({
  name: contact.name,
  email: contact.email,
  replyBy: contact.replyBy,
  contactCountry: contact.contactCountryCode,
  phone: contact.phone ?? '',
});

/** Contact problems for the error summary, in the order of the page: what the form found, then what the service refused. */
export const contactSummary = (
  intl: IntlShape,
  idPrefix: string,
  contact: ContactDetails,
  issues: ContactIssues,
  refused: ReadonlySet<RequestField>,
): ErrorSummaryItem[] => {
  const labels = {
    name: intl.formatMessage(m.name),
    email: intl.formatMessage(m.email),
    replyBy: intl.formatMessage(m.replyBy),
    contactCountry: intl.formatMessage(m.dialCode),
    phone: intl.formatMessage(m.phone, { channel: contact.replyBy }),
  };
  return contactFieldOrder.flatMap((field) => {
    const issue = field === 'replyBy' ? undefined : issues[field];
    const fieldId = field === 'replyBy' ? `${idPrefix}-reply` : contactFieldId(idPrefix, field);
    if (field !== 'replyBy' && issue !== undefined)
      return [{ fieldId, message: contactIssueText(intl, field, issue) }];
    return refused.has(field)
      ? [{ fieldId, message: intl.formatMessage(m.refusedSummary, { field: labels[field] }) }]
      : [];
  });
};

/** The text of an issue, the same next to the field and in the error summary. */
const contactIssueText = (intl: IntlShape, field: ContactField, issue: ContactIssue) =>
  intl.formatMessage(m.contactIssue, {
    field,
    issue,
    limit: field === 'contactCountry' ? 0 : contactLimits[field],
  });

/**
 * Name, email, reply channel and phone, with autocomplete purposes so
 * browsers and assistive tools can fill them (WCAG 1.3.5). The phone country
 * is found by name or calling code and kept as a country code, independently
 * of the delivery destination.
 */
export function ContactFields({ idPrefix, value, onChange, issues, refused }: ContactFieldsProps) {
  const intl = useIntl();
  const { contactCountries } = useEnquiryServices();
  const countryName = useCountryName();
  const required = intl.formatMessage(m.required);
  const needsPhone = value.replyBy !== 'email';
  const refusal = (field: RequestField) =>
    refused?.has(field) === true ? intl.formatMessage(m.refusedField) : undefined;
  const issue = (field: ContactField) => {
    const found = issues[field];
    return found === undefined ? refusal(field) : contactIssueText(intl, field, found);
  };
  const set = (patch: Partial<ContactDetails>) => {
    onChange({ ...value, ...patch });
  };
  const countryItems = useMemo<ComboboxItem[]>(() => {
    const collator = new Intl.Collator(intl.locale);
    return contactCountries
      .map((country) => ({
        id: country.code,
        label: intl.formatMessage(m.dialCodeOption, {
          country: countryName(country.code),
          // Left-to-right isolate keeps the plus sign before the digits in Arabic.
          dialCode: `\u2066${country.dialCode}\u2069`,
        }),
      }))
      .sort((a, b) => collator.compare(a.label, b.label));
  }, [contactCountries, countryName, intl]);

  /**
   * Browsers fill this field with the calling code alone, and people type it
   * with a plus, with 00 or with neither. A complete code that
   * belongs to one country chooses it; a shared code (such as +1) stays a search,
   * because only the visitor knows which country it is.
   */
  const acceptCallingCode = (text: string) => {
    const typed = /^(?:\+|00)?(\d+)$/.exec(toWesternDigits(text.replace(/[\s\u2066-\u2069]/g, '')));
    const matches = contactCountries.filter((country) => country.dialCode === `+${typed?.[1] ?? ''}`);
    const [only] = matches;
    if (matches.length === 1 && only) set({ contactCountryCode: only.code });
  };

  return (
    <div className={styles.fields}>
      <TextField
        id={contactFieldId(idPrefix, 'name')}
        label={intl.formatMessage(m.name)}
        autoComplete="name"
        isRequired
        requiredLabel={required}
        value={value.name}
        onChange={(name) => {
          set({ name });
        }}
        errorMessage={issue('name')}
      />
      <TextField
        id={contactFieldId(idPrefix, 'email')}
        label={intl.formatMessage(m.email)}
        type="email"
        inputMode="email"
        autoComplete="email"
        dir="ltr"
        isRequired
        requiredLabel={required}
        value={value.email}
        onChange={(email) => {
          set({ email });
        }}
        errorMessage={issue('email')}
      />
      <RadioGroup
        id={`${idPrefix}-reply`}
        name={`${idPrefix}-reply`}
        label={intl.formatMessage(m.replyBy)}
        orientation="row"
        options={replyChannels.map((channel) => ({
          value: channel,
          label: intl.formatMessage(m.replyChannel, { channel }),
        }))}
        value={value.replyBy}
        onChange={(replyBy) => {
          const channel = replyChannels.find((candidate) => candidate === replyBy);
          if (channel) set({ replyBy: channel });
        }}
        errorMessage={refusal('replyBy')}
      />
      <FieldRow columns="narrow-wide">
        <Combobox
          id={contactFieldId(idPrefix, 'contactCountry')}
          label={intl.formatMessage(m.dialCode)}
          placeholder={intl.formatMessage(m.dialCodePlaceholder)}
          toggleLabel={intl.formatMessage(m.dialCodeToggle)}
          emptyMessage={intl.formatMessage(m.dialCodeEmpty)}
          autoComplete="tel-country-code"
          isRequired={needsPhone}
          requiredLabel={required}
          items={countryItems}
          selectedKey={value.contactCountryCode}
          onSelectionChange={(contactCountryCode) => {
            set({ contactCountryCode });
          }}
          onInputChange={acceptCallingCode}
          errorMessage={issue('contactCountry')}
        />
        <TextField
          id={contactFieldId(idPrefix, 'phone')}
          label={intl.formatMessage(m.phone, { channel: value.replyBy })}
          description={needsPhone ? undefined : intl.formatMessage(m.phoneOptional)}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          dir="ltr"
          isRequired={needsPhone}
          requiredLabel={required}
          value={value.phone ?? ''}
          onChange={(phone) => {
            set({ phone });
          }}
          errorMessage={issue('phone')}
        />
      </FieldRow>
    </div>
  );
}
