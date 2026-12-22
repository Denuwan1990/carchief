import { useCallback, type SyntheticEvent } from 'react';
import { useIntl } from 'react-intl';

import {
  bodyTypeOrder,
  budgetBounds,
  budgetIssue,
  convertBudget,
  cleanContact,
  cleanText,
  contactLimits,
  latestVehicleYear,
  messageIssue,
  parseWholeNumber,
  validateRange,
  type BodyType,
  type ContactDetails,
  type CurrencyCode,
  type CurrencyDefinition,
  type Port,
  type RangeValidation,
} from '@/domain';
import type { SourcingRequest } from '@/services';
import {
  Alert,
  Button,
  ButtonLink,
  ErrorSummary,
  FieldRow,
  Select,
  TextField,
  type ErrorSummaryItem,
} from '@/ui';

import { DestinationFields, useDestination, useDestinationNames } from '../destination';
import { useCurrency } from '../locale';
import { contactFieldId, contactFieldOrder, ContactFields, contactIssueText } from './ContactFields';
import { DraftControls, RestoredDraftNotice } from './DraftControls';
import styles from './Enquiry.module.css';
import { useEnquiryServices } from './EnquiryServicesProvider';
import { enquiryMessages as e, sourcingMessages as m } from './messages';
import { RequestActions } from './RequestActions';
import { RequestConfirmation } from './RequestConfirmation';
import { useDiscardDraft, useRequestDraft } from './requestDrafts';
import { emptyContact, useSubmitAttempts } from './useRequestForm';
import { useCurrentConfirmation } from './useCurrentConfirmation';
import { useSimulatedSubmit, type SentRequest, type SimulatedSubmit } from './useSimulatedSubmit';

const ID = 'sourcing';
const firstYear = 1990;

export interface SourcingPrefill {
  readonly make?: string | undefined;
  readonly model?: string | undefined;
  readonly bodyType?: BodyType | undefined;
}

/** What the visitor typed. The destination is not here: it is a shared preference. */
interface SourcingDraft {
  readonly make: string;
  readonly model: string;
  readonly bodyType: string;
  readonly yearFrom: string;
  readonly yearTo: string;
  readonly budget: string;
  /** The currency the budget was typed in, so changing the display currency never changes its worth. */
  readonly budgetCurrency: CurrencyCode | null;
  readonly message: string;
  readonly contact: ContactDetails;
}

const draftFrom = ({ make, model, bodyType }: SourcingPrefill): SourcingDraft => ({
  make: make ?? '',
  model: model ?? '',
  bodyType: bodyType ?? '',
  yearFrom: '',
  yearTo: '',
  budget: '',
  budgetCurrency: null,
  message: '',
  contact: emptyContact,
});

/** One draft for each starting point: the open form, and each car a link asked for. */
const draftKeyFor = ({ make, model, bodyType }: SourcingPrefill) =>
  `sourcing:${JSON.stringify([make, model, bodyType])}`;

/** What a sourcing confirmation shows: codes and the buyer's wish, no contact details. */
interface SourcingSnapshot {
  readonly wish: string;
  readonly bodyType: BodyType | undefined;
  readonly countryCode: string;
  readonly port: Port | null;
}

/** The simulated confirmation, built only from what was submitted. */
function SourcingSent({ confirmation, snapshot }: SentRequest<SourcingSnapshot>) {
  const intl = useIntl();
  const { placeName, countryName } = useDestinationNames();
  const place = snapshot.port === null ? countryName(snapshot.countryCode) : placeName(snapshot.port);
  const wishText =
    snapshot.wish !== ''
      ? snapshot.wish
      : snapshot.bodyType !== undefined
        ? intl.formatMessage(m.bodyTypeValue, { bodyType: snapshot.bodyType })
        : intl.formatMessage(m.anyVehicle);
  return (
    <RequestConfirmation
      title={intl.formatMessage(m.sentTitle)}
      confirmation={confirmation}
      actions={
        <ButtonLink variant="secondary" href="/?browse=all">
          {intl.formatMessage(e.backToSearch)}
        </ButtonLink>
      }
    >
      <p>{intl.formatMessage(m.sentBody, { wish: `\u2068${wishText}\u2069`, place })}</p>
    </RequestConfirmation>
  );
}

/** "Find a car for me": the form, then a confirmation of what was submitted. A sent request takes its draft with it. */
export function SourcingForm({ prefill }: { readonly prefill: SourcingPrefill }) {
  const { sourcing } = useEnquiryServices();
  const discardDraft = useDiscardDraft();
  const draftKey = draftKeyFor(prefill);
  const request = useSimulatedSubmit<SourcingRequest, SourcingSnapshot>(
    useCallback(
      async (body: SourcingRequest, signal: AbortSignal) => {
        const confirmation = await sourcing.submit(body, signal);
        if (!signal.aborted) discardDraft(draftKey);
        return confirmation;
      },
      [sourcing, discardDraft, draftKey],
    ),
  );
  const sent = useCurrentConfirmation(request.sent);
  if (sent !== null) return <SourcingSent {...sent} />;
  return <SourcingFields prefill={prefill} request={request} />;
}

/**
 * The typed budget in the display currency. A budget that is out of range is
 * converted too, so it never becomes a valid one in another currency. Text that
 * is not a whole number, or a number too long to be exact, is shown as typed.
 */
function budgetIn(text: string, from: CurrencyDefinition, to: CurrencyDefinition): string {
  const amount = parseWholeNumber(text);
  if (from.code === to.code || amount === null || Number.isNaN(amount)) return text;
  const converted = convertBudget(amount, from.ratePerUsd, to.ratePerUsd);
  return Number.isSafeInteger(amount) && Number.isSafeInteger(converted) ? String(converted) : text;
}

/**
 * What the buyer wants (all optional), where it goes (a country at least) and
 * how to reply. The budget is entered in the selected currency and sent in US
 * dollars at the demonstration rate. What the visitor types is a draft, kept
 * in memory until it is sent or cleared.
 */
function SourcingFields({
  prefill,
  request,
}: {
  readonly prefill: SourcingPrefill;
  readonly request: SimulatedSubmit<SourcingRequest, SourcingSnapshot>;
}) {
  const intl = useIntl();
  const destination = useDestination();
  const { currency, currencies } = useCurrency();
  const { draft, update, clear, isDirty, wasRestored } = useRequestDraft(
    draftKeyFor(prefill),
    draftFrom(prefill),
  );
  const { make, model, bodyType, yearFrom, yearTo, message, contact } = draft;
  const { attempt, issues, markAttempt, resetAttempts } = useSubmitAttempts(contact);
  const typedIn = currencies.find((candidate) => candidate.code === draft.budgetCurrency) ?? currency;
  const budget = budgetIn(draft.budget, typedIn, currency);

  const years = { from: parseWholeNumber(yearFrom), to: parseWholeNumber(yearTo) };
  const bounds = { min: firstYear, max: latestVehicleYear(new Date()) };
  // NaN (not a whole number) fails the range check as `notWholeNumber`.
  const yearCheck: RangeValidation = validateRange(years, bounds);
  const budgetAmount = parseWholeNumber(budget);
  const shown = attempt > 0;
  const yearIssue = shown && !yearCheck.valid ? yearCheck : null;
  const badBudget = budgetIssue(budgetAmount, currency.ratePerUsd);
  const budgetLimits = budgetBounds(currency.ratePerUsd);
  const money = (amount: number) =>
    intl.formatNumber(amount, {
      style: 'currency',
      currency: currency.code,
      currencyDisplay: 'code',
      maximumFractionDigits: 0,
    });
  const budgetError =
    shown && badBudget !== null
      ? intl.formatMessage(m.budgetIssue, {
          issue: badBudget,
          min: money(budgetLimits.min),
          max: money(budgetLimits.max),
        })
      : undefined;
  const badMessage = messageIssue(message, false);
  const messageError =
    shown && badMessage !== null
      ? intl.formatMessage(e.messageTooLong, { limit: contactLimits.message })
      : undefined;
  const countryMissing = shown && destination.selection.countryCode === null;
  const yearMessage =
    yearIssue === null ? undefined : intl.formatMessage(m.rangeIssue, { issue: yearIssue.issue, ...bounds });

  const summary: ErrorSummaryItem[] = [
    ...(yearIssue && yearMessage ? [{ fieldId: `${ID}-year-${yearIssue.field}`, message: yearMessage }] : []),
    ...(budgetError === undefined ? [] : [{ fieldId: `${ID}-budget`, message: budgetError }]),
    ...(countryMissing ? [{ fieldId: `${ID}-country`, message: intl.formatMessage(e.countryError) }] : []),
    ...contactFieldOrder.flatMap((field) => {
      const issue = issues[field];
      return issue === undefined
        ? []
        : [
            {
              fieldId: contactFieldId(ID, field),
              message: contactIssueText(intl, field, issue),
            },
          ];
    }),
    ...(messageError === undefined ? [] : [{ fieldId: `${ID}-message`, message: messageError }]),
  ];

  const chosenBody = bodyTypeOrder.find((value) => value === bodyType);
  const wantedMake = cleanText(make);
  const wantedModel = cleanText(model);
  const wish = [wantedMake, wantedModel].filter((part) => part !== '').join(' ');

  /** The only way to send, used by the submit button and by Try again: every attempt is validated. */
  const attemptSend = () => {
    if (request.status === 'sending') return;
    const contactValid = markAttempt();
    const { selection, port } = destination;
    if (
      !contactValid ||
      !yearCheck.valid ||
      badBudget !== null ||
      badMessage !== null ||
      selection.countryCode === null
    ) {
      // An earlier send failure no longer describes the problem; the error summary does.
      request.reset();
      return;
    }
    request.submit(
      {
        wishes: {
          ...(wantedMake === '' ? {} : { make: wantedMake }),
          ...(wantedModel === '' ? {} : { model: wantedModel }),
          ...(chosenBody === undefined ? {} : { bodyType: chosenBody }),
          ...(years.from === null && years.to === null ? {} : { year: years }),
          ...(budgetAmount === null
            ? {}
            : { budgetUsd: { from: null, to: Math.round(budgetAmount / currency.ratePerUsd) } }),
        },
        destination: selection,
        contact: cleanContact(contact),
        message: cleanText(message) || undefined,
      },
      { wish, bodyType: chosenBody, countryCode: selection.countryCode, port },
    );
  };

  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    attemptSend();
  };

  const isSending = request.status === 'sending';

  const clearDraft = () => {
    clear();
    resetAttempts();
    request.reset();
  };

  return (
    <form className={styles.form} noValidate aria-busy={isSending} onSubmit={onSubmit}>
      {wasRestored && <RestoredDraftNotice />}
      <ErrorSummary key={attempt} title={intl.formatMessage(e.problemTitle)} errors={summary} />
      {request.status === 'failed' && (
        <Alert
          tone="error"
          isUrgent
          headingLevel={2}
          title={intl.formatMessage(e.failedTitle)}
          action={
            <Button variant="secondary" size="sm" onPress={attemptSend}>
              {intl.formatMessage(e.tryAgain)}
            </Button>
          }
        >
          {intl.formatMessage(e.failedBody)}
        </Alert>
      )}
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{intl.formatMessage(m.wishLegend)}</legend>
        <p className={styles.hint}>{intl.formatMessage(m.wishHint)}</p>
        <FieldRow>
          <TextField
            id={`${ID}-make`}
            label={intl.formatMessage(m.make)}
            value={make}
            onChange={(next) => {
              update({ make: next });
            }}
            maxLength={60}
          />
          <TextField
            id={`${ID}-model`}
            label={intl.formatMessage(m.model)}
            value={model}
            onChange={(next) => {
              update({ model: next });
            }}
            maxLength={60}
          />
        </FieldRow>
        <Select
          id={`${ID}-body`}
          label={intl.formatMessage(m.bodyType)}
          placeholder={intl.formatMessage(m.anyBodyType)}
          options={bodyTypeOrder.map((value) => ({
            value,
            label: intl.formatMessage(m.bodyTypeValue, { bodyType: value }),
          }))}
          value={bodyType}
          onChange={(next) => {
            update({ bodyType: next });
          }}
        />
        <FieldRow>
          <TextField
            id={`${ID}-year-from`}
            label={intl.formatMessage(m.yearFrom)}
            inputMode="numeric"
            maxLength={4}
            value={yearFrom}
            onChange={(next) => {
              update({ yearFrom: next });
            }}
            errorMessage={yearIssue?.field === 'from' ? yearMessage : undefined}
          />
          <TextField
            id={`${ID}-year-to`}
            label={intl.formatMessage(m.yearTo)}
            inputMode="numeric"
            maxLength={4}
            value={yearTo}
            onChange={(next) => {
              update({ yearTo: next });
            }}
            errorMessage={yearIssue?.field === 'to' ? yearMessage : undefined}
          />
        </FieldRow>
        <TextField
          id={`${ID}-budget`}
          label={intl.formatMessage(m.budget, { currency: currency.code })}
          inputMode="numeric"
          value={budget}
          onChange={(next) => {
            update({ budget: next, budgetCurrency: next === '' ? null : currency.code });
          }}
          errorMessage={budgetError}
        />
      </fieldset>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{intl.formatMessage(e.destinationLegend)}</legend>
        <p className={styles.hint}>{intl.formatMessage(m.destinationHint)}</p>
        <DestinationFields
          idPrefix={ID}
          isRequired
          isPortRequired={false}
          requiredLabel={intl.formatMessage(e.required)}
          countryErrorMessage={countryMissing ? intl.formatMessage(e.countryError) : undefined}
        />
      </fieldset>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{intl.formatMessage(e.contactLegend)}</legend>
        <ContactFields
          idPrefix={ID}
          value={contact}
          onChange={(next) => {
            update({ contact: next });
          }}
          issues={issues}
        />
        <TextField
          id={`${ID}-message`}
          label={intl.formatMessage(m.message)}
          multiline
          rows={4}
          value={message}
          onChange={(next) => {
            update({ message: next });
          }}
          errorMessage={messageError}
        />
        <DraftControls canClear={isDirty && !isSending} onClear={clearDraft} />
      </fieldset>
      <RequestActions submitLabel={intl.formatMessage(m.submit)} isSending={isSending} />
    </form>
  );
}
