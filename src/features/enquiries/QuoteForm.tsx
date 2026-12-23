import { useCallback, type SyntheticEvent } from 'react';
import { useIntl } from 'react-intl';

import {
  cleanContact,
  cleanText,
  contactLimits,
  messageIssue,
  type ContactDetails,
  type Port,
  type StockId,
  type VehicleSummary,
} from '@/domain';
import type { QuoteRequest, RequestField } from '@/services';
import { ButtonLink, ErrorSummary, TextField, type ErrorSummaryItem } from '@/ui';

import { destinationMessages, useDestination, useDestinationNames, DestinationFields } from '../destination';
import { ContactFields, contactSummary, contactValues } from './ContactFields';
import { DraftControls, RestoredDraftNotice } from './DraftControls';
import styles from './Enquiry.module.css';
import { useEnquiryServices } from './EnquiryServicesProvider';
import { enquiryMessages as e, quoteMessages as m } from './messages';
import { RequestActions } from './RequestActions';
import { RequestConfirmation } from './RequestConfirmation';
import { useDiscardDraft, useRequestDraft } from './requestDrafts';
import { emptyContact, useSubmitAttempts } from './useRequestForm';
import { SubmitFailureAlert } from './SubmitFailureAlert';
import { useCurrentConfirmation } from './useCurrentConfirmation';
import { useRefusedFields } from './useRefusedFields';
import { useSimulatedSubmit, type SentRequest, type SimulatedSubmit } from './useSimulatedSubmit';
import { VehicleSummaryPanel } from './VehicleSummaryPanel';

const ID = 'quote';

export interface QuoteFormProps {
  /** The vehicle being quoted, or null for a general quote. */
  readonly vehicle: VehicleSummary | null;
}

/** What the visitor typed. The destination is not here: it is a shared preference. */
interface QuoteDraft {
  readonly contact: ContactDetails;
  readonly message: string;
}

const emptyDraft: QuoteDraft = { contact: emptyContact, message: '' };

/** One draft per stock ID, and one for the general quote, so details never move to another vehicle. */
const draftKeyFor = (vehicle: VehicleSummary | null) => `quote:${vehicle?.stockId ?? 'general'}`;

/** What a quotation confirmation shows: codes, so it can still be translated, and no contact details. */
interface QuoteSnapshot {
  readonly stockId: StockId | null;
  readonly port: Port;
}

/** The simulated confirmation, built only from what was submitted. */
function QuoteSent({ confirmation, snapshot }: SentRequest<QuoteSnapshot>) {
  const intl = useIntl();
  const { placeName } = useDestinationNames();
  const place = placeName(snapshot.port);
  return (
    <RequestConfirmation
      title={intl.formatMessage(m.sentTitle)}
      confirmation={confirmation}
      actions={
        <>
          <ButtonLink variant="secondary" href="/?browse=all">
            {intl.formatMessage(e.backToSearch)}
          </ButtonLink>
          <ButtonLink variant="outline" href="/guides/price-includes">
            {intl.formatMessage(m.priceIncludes)}
          </ButtonLink>
        </>
      }
    >
      <p>
        {snapshot.stockId === null
          ? intl.formatMessage(m.sentGeneral, { place })
          : intl.formatMessage(m.sentVehicle, {
              // First-strong isolate keeps the stock ID left to right inside an Arabic sentence.
              stockId: `\u2068${snapshot.stockId}\u2069`,
              place,
            })}
      </p>
    </RequestConfirmation>
  );
}

/**
 * Quotation request: the form, then its confirmation. The confirmation shows
 * the submitted request, so changing the shared destination later never
 * rewrites it. A sent request takes its draft with it, before the confirmation shows.
 */
export function QuoteForm({ vehicle }: QuoteFormProps) {
  const { quote } = useEnquiryServices();
  const discardDraft = useDiscardDraft();
  const draftKey = draftKeyFor(vehicle);
  const request = useSimulatedSubmit<QuoteRequest, QuoteSnapshot>(
    useCallback(
      async (body: QuoteRequest, signal: AbortSignal) => {
        const confirmation = await quote.submit(body, signal);
        if (!signal.aborted) discardDraft(draftKey);
        return confirmation;
      },
      [quote, discardDraft, draftKey],
    ),
  );
  const sent = useCurrentConfirmation(request.sent);
  if (sent !== null) return <QuoteSent {...sent} />;
  return <QuoteFields vehicle={vehicle} request={request} />;
}

/**
 * The destination is the shared preference (editing it here changes it
 * everywhere); what the visitor types is a draft, kept in memory until it is
 * sent or cleared. A failed send keeps every value, and a double press sends once.
 */
function QuoteFields({
  vehicle,
  request,
}: QuoteFormProps & { readonly request: SimulatedSubmit<QuoteRequest, QuoteSnapshot> }) {
  const intl = useIntl();
  const destination = useDestination();
  const { draft, update, clear, isDirty, wasRestored } = useRequestDraft(draftKeyFor(vehicle), emptyDraft);
  const { contact, message } = draft;
  const { attempt, issues, markAttempt, resetAttempts } = useSubmitAttempts(contact);

  const isSending = request.status === 'sending';
  const refusal = useRefusedFields(request.failure, isSending, {
    ...contactValues(contact),
    country: destination.selection.countryCode,
    port: destination.selection.portId,
    message,
  });
  const { refused } = refusal;
  // A refusal ends when the next attempt starts; any other failure stays in place while it runs.
  const showsFailure = request.failure?.code !== 'invalidRequest';
  /** The text beside a field the service refused, and its line in the error summary. */
  const refusedText = (field: RequestField) =>
    refused.has(field) ? intl.formatMessage(e.refusedField) : undefined;
  const refusedItem = (field: RequestField, id: string, label: string): ErrorSummaryItem[] =>
    refused.has(field)
      ? [{ fieldId: `${ID}-${id}`, message: intl.formatMessage(e.refusedSummary, { field: label }) }]
      : [];

  const isGeneral = vehicle === null;
  const shown = attempt > 0;
  const countryMissing = shown && destination.selection.countryCode === null;
  const portMissing = shown && destination.port === null;
  const badMessage = messageIssue(message, isGeneral);
  const messageError =
    !shown || badMessage === null
      ? undefined
      : badMessage === 'required'
        ? intl.formatMessage(m.generalMessageError)
        : intl.formatMessage(e.messageTooLong, { limit: contactLimits.message });

  const messageLabel = intl.formatMessage(isGeneral ? m.generalMessage : m.messageOptional);

  const summary: ErrorSummaryItem[] = [
    ...(countryMissing ? [{ fieldId: `${ID}-country`, message: intl.formatMessage(e.countryError) }] : []),
    ...refusedItem('country', 'country', intl.formatMessage(destinationMessages.country)),
    ...(portMissing ? [{ fieldId: `${ID}-port`, message: intl.formatMessage(e.portError) }] : []),
    ...refusedItem('port', 'port', intl.formatMessage(destinationMessages.port)),
    ...contactSummary(intl, ID, contact, issues, refused),
    ...(messageError === undefined
      ? refusedItem('message', 'message', messageLabel)
      : [{ fieldId: `${ID}-message`, message: messageError }]),
  ];

  /** The only way to send, used by the submit button and by Try again: every attempt is validated. */
  const attemptSend = () => {
    if (request.status === 'sending') return;
    const contactValid = markAttempt();
    const { selection, port } = destination;
    if (!contactValid || badMessage !== null || selection.countryCode === null || port === null) {
      // An earlier send failure no longer describes the problem; the error summary does.
      request.reset();
      return;
    }
    const stockId = vehicle?.stockId ?? null;
    refusal.rememberSent();
    request.submit(
      {
        stockId,
        destination: selection,
        contact: cleanContact(contact),
        message: cleanText(message) || undefined,
      },
      { stockId, port },
    );
  };

  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    attemptSend();
  };

  const clearDraft = () => {
    clear();
    resetAttempts();
    request.reset();
  };

  return (
    <form className={styles.form} noValidate aria-busy={isSending} onSubmit={onSubmit}>
      {wasRestored && <RestoredDraftNotice />}
      {/* Keyed by attempt and answer, so a refusal that arrives later takes focus too. */}
      <ErrorSummary
        key={`${String(attempt)}-${String(refusal.isRefusal)}`}
        title={intl.formatMessage(e.problemTitle)}
        errors={summary}
      />
      {vehicle !== null && (
        <VehicleSummaryPanel vehicle={vehicle} label={intl.formatMessage(m.vehicleRegion)} />
      )}
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{intl.formatMessage(e.destinationLegend)}</legend>
        <DestinationFields
          idPrefix={ID}
          isRequired
          requiredLabel={intl.formatMessage(e.required)}
          countryErrorMessage={countryMissing ? intl.formatMessage(e.countryError) : refusedText('country')}
          portErrorMessage={portMissing ? intl.formatMessage(e.portError) : refusedText('port')}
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
          refused={refused}
        />
        <TextField
          id={`${ID}-message`}
          label={messageLabel}
          multiline
          rows={4}
          isRequired={isGeneral}
          requiredLabel={intl.formatMessage(e.required)}
          value={message}
          onChange={(next) => {
            update({ message: next });
          }}
          errorMessage={messageError ?? refusedText('message')}
        />
        <DraftControls canClear={isDirty && !isSending} onClear={clearDraft} />
      </fieldset>
      {/* Beside the button that was pressed, so the answer is on screen without a jump. */}
      {request.failure !== null && (refusal.isRefusal ? refusal.needsMessage : showsFailure) && (
        <SubmitFailureAlert
          code={request.failure.code}
          vehicle={vehicle}
          isSending={isSending}
          onRetry={attemptSend}
        />
      )}
      <RequestActions submitLabel={intl.formatMessage(m.submit)} isSending={isSending} />
    </form>
  );
}
