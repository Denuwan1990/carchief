import { Check, ChevronDown, CircleExclamationPoint } from 'lucide-react';
import { use, type KeyboardEvent, type ReactNode } from 'react';
import {
  Button as AriaButton,
  ComboBox,
  ComboBoxStateContext,
  FieldError,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Text,
  type Key,
} from 'react-aria-components';

import { cx } from '@/ui/internal/cx';
import { RequiredMark } from '@/ui/primitives/Field';
import { Icon } from '@/ui/primitives/Icon';
import styles from './Combobox.module.css';

export interface ComboboxItem {
  /** Stable key, returned by `onSelectionChange` and submitted under `name`. */
  readonly id: string;
  /** Text shown in the option and in the input once selected. Filtering matches this text. */
  readonly label: string;
  /** Secondary line, for example the vehicle title under a stock ID. */
  readonly description?: string | undefined;
}

export type ComboboxSize = 'default' | 'compact';

export interface ComboboxProps {
  /** Visible label, for example "Stock ID" or "Make or model". */
  readonly label: string;
  readonly items: readonly ComboboxItem[];
  /** Shown in the list when the typed text matches no option, for example "No matching vehicles". */
  readonly emptyMessage: string;
  /** Accessible name of the chevron button, for example "Show suggestions". */
  readonly toggleLabel: string;
  /** Controlled input text. */
  readonly inputValue?: string | undefined;
  /** Initial input text when uncontrolled. */
  readonly defaultInputValue?: string | undefined;
  readonly onInputChange?: ((value: string) => void) | undefined;
  /** Controlled selected option id (`null` for none). */
  readonly selectedKey?: string | null | undefined;
  /** Initial selected option id when uncontrolled. */
  readonly defaultSelectedKey?: string | null | undefined;
  readonly onSelectionChange?: ((id: string | null) => void) | undefined;
  /** Hint under the field, linked as its accessible description. */
  readonly description?: ReactNode;
  /** Error text. When present the field is invalid and the message is shown with an icon. */
  readonly errorMessage?: string | undefined;
  readonly isDisabled?: boolean | undefined;
  readonly isRequired?: boolean | undefined;
  /** Visually hidden text added to the label when required, for example "required". */
  readonly requiredLabel?: string | undefined;
  /** Example text only; never a substitute for the label. */
  readonly placeholder?: string | undefined;
  /** Accept text that matches no option (for example a free keyword search). */
  readonly allowsCustomValue?: boolean | undefined;
  /** Form field name. Submits the selected id, or the text when custom values are allowed. */
  readonly name?: string | undefined;
  /**
   * Native autocomplete token when the field holds something about the visitor,
   * for example `tel-country-code` (WCAG 1.3.5). Browser suggestions stay off without it.
   */
  readonly autoComplete?: string | undefined;
  /** Id of the input, for example to link an error summary to the field. Generated when omitted. */
  readonly id?: string | undefined;
  /** `compact` keeps the 44 px phone height at every width, for dense filter panels. */
  readonly size?: ComboboxSize | undefined;
  readonly className?: string | undefined;
}

interface ComboboxControlProps {
  readonly toggleLabel: string;
  readonly placeholder?: string | undefined;
  readonly autoComplete?: string | undefined;
  readonly allowsCustomValue: boolean;
}

/**
 * Input and chevron button. Three keys follow the APG editable combobox rather
 * than React Aria's defaults:
 * - Escape: the first press closes the list (React Aria); a further press on
 *   the closed field clears the text and the selection.
 * - Home and End: move the caret in the input (React Aria would move the
 *   highlighted option instead) and return focus from the list to the input.
 * - Enter with no highlighted option, where custom text is allowed: keep the
 *   text, close the list and let the browser submit the form. React Aria only
 *   closes the list, so the visitor would have to press Enter twice.
 * The handler runs in the capture phase so React Aria's handler is skipped for
 * these cases only.
 */
function ComboboxControl({
  toggleLabel,
  placeholder,
  autoComplete,
  allowsCustomValue,
}: ComboboxControlProps) {
  const state = use(ComboBoxStateContext);

  const handleKeyDownCapture = (event: KeyboardEvent<HTMLInputElement>) => {
    if (state === null) return;
    if (event.key === 'Home' || event.key === 'End') {
      // Leave the browser's caret movement (and Shift selection) in place.
      event.stopPropagation();
      state.selectionManager.setFocusedKey(null);
      return;
    }
    if (event.key === 'Enter') {
      if (!allowsCustomValue || !state.isOpen || state.selectionManager.focusedKey !== null) return;
      // No preventDefault: the browser's own submit runs once, or does nothing outside a form.
      event.stopPropagation();
      state.commit();
      return;
    }
    if (event.key !== 'Escape' || state.isOpen || state.inputValue === '') return;
    event.preventDefault();
    event.stopPropagation();
    state.setValue(null);
    state.setInputValue('');
  };

  return (
    <div className={styles.control} data-field-part="control">
      <Input
        className={cx(styles.input)}
        onKeyDownCapture={handleKeyDownCapture}
        {...(placeholder === undefined ? {} : { placeholder })}
        {...(autoComplete === undefined ? {} : { autoComplete })}
      />
      <AriaButton className={cx(styles.toggle)} aria-label={toggleLabel}>
        <Icon icon={ChevronDown} size={20} />
      </AriaButton>
    </div>
  );
}

/**
 * Editable combobox with a filtered list of suggestions (WAI-ARIA APG
 * combobox with list autocomplete). Built on React Aria ComboBox, which
 * filters with a locale-aware "contains" match.
 */
export function Combobox({
  label,
  items,
  emptyMessage,
  toggleLabel,
  inputValue,
  defaultInputValue,
  onInputChange,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  description,
  errorMessage,
  isDisabled = false,
  isRequired = false,
  requiredLabel,
  placeholder,
  allowsCustomValue = false,
  name,
  autoComplete,
  id,
  size = 'default',
  className,
}: ComboboxProps) {
  const isInvalid = errorMessage !== undefined && errorMessage !== '';
  const hasDescription = description !== undefined && description !== null;

  const optionalProps = {
    ...(inputValue === undefined ? {} : { inputValue }),
    ...(defaultInputValue === undefined ? {} : { defaultInputValue }),
    ...(onInputChange === undefined ? {} : { onInputChange }),
    ...(selectedKey === undefined ? {} : { value: selectedKey }),
    ...(defaultSelectedKey === undefined ? {} : { defaultValue: defaultSelectedKey }),
    ...(onSelectionChange === undefined
      ? {}
      : {
          onChange: (key: Key | null) => {
            onSelectionChange(key === null ? null : String(key));
          },
        }),
    ...(name === undefined ? {} : { name }),
    ...(id === undefined ? {} : { id }),
  };

  return (
    <ComboBox
      className={cx(styles.combobox, className)}
      data-size={size}
      data-field=""
      defaultItems={items}
      allowsEmptyCollection
      allowsCustomValue={allowsCustomValue}
      isDisabled={isDisabled}
      isRequired={isRequired}
      isInvalid={isInvalid}
      {...optionalProps}
    >
      <Label className={cx(styles.label)} data-field-part="label">
        {label}
        <RequiredMark isRequired={isRequired} requiredLabel={requiredLabel} />
      </Label>
      <ComboboxControl
        toggleLabel={toggleLabel}
        placeholder={placeholder}
        autoComplete={autoComplete}
        allowsCustomValue={allowsCustomValue}
      />
      {hasDescription && (
        <Text slot="description" className={cx(styles.description)} data-field-part="description">
          {description}
        </Text>
      )}
      <FieldError className={cx(styles.error)} data-field-part="error">
        <Icon icon={CircleExclamationPoint} size={16} className={styles.errorIcon} />
        <span>{errorMessage}</span>
      </FieldError>
      <Popover className={cx(styles.popover)} offset={4}>
        <ListBox<ComboboxItem>
          className={cx(styles.listBox)}
          renderEmptyState={() => <p className={styles.empty}>{emptyMessage}</p>}
        >
          {(item) => (
            <ListBoxItem id={item.id} textValue={item.label} className={cx(styles.option)}>
              {({ isSelected }) => (
                <>
                  {/* The option is named by all of its visible text (label and description), as WCAG 2.5.3 expects. */}
                  <span className={styles.optionText}>
                    <span className={styles.optionLabel} dir="auto">
                      {item.label}
                    </span>
                    {item.description !== undefined && (
                      <>
                        {/* The space keeps label and description as separate words in the accessible name. */}{' '}
                        <span className={styles.optionDescription} dir="auto">
                          {item.description}
                        </span>
                      </>
                    )}
                  </span>
                  {isSelected && <Icon icon={Check} size={20} className={styles.check} />}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}
