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
  /** Example text only; never a substitute for the label. */
  readonly placeholder?: string | undefined;
  /** Accept text that matches no option (for example a free keyword search). */
  readonly allowsCustomValue?: boolean | undefined;
  /** Form field name. Submits the selected id, or the text when custom values are allowed. */
  readonly name?: string | undefined;
  /** `compact` keeps the 44 px phone height at every width, for dense filter panels. */
  readonly size?: ComboboxSize | undefined;
  readonly className?: string | undefined;
}

interface ComboboxControlProps {
  readonly toggleLabel: string;
  readonly placeholder?: string | undefined;
}

/**
 * Input and chevron button. Two keys follow the APG editable combobox rather
 * than React Aria's defaults:
 * - Escape: the first press closes the list (React Aria); a further press on
 *   the closed field clears the text and the selection.
 * - Home and End: move the caret in the input (React Aria would move the
 *   highlighted option instead) and return focus from the list to the input.
 * The handler runs in the capture phase so React Aria's handler is skipped for
 * these cases only.
 */
function ComboboxControl({ toggleLabel, placeholder }: ComboboxControlProps) {
  const state = use(ComboBoxStateContext);

  const handleKeyDownCapture = (event: KeyboardEvent<HTMLInputElement>) => {
    if (state === null) return;
    if (event.key === 'Home' || event.key === 'End') {
      // Leave the browser's caret movement (and Shift selection) in place.
      event.stopPropagation();
      state.selectionManager.setFocusedKey(null);
      return;
    }
    if (event.key !== 'Escape' || state.isOpen || state.inputValue === '') return;
    event.preventDefault();
    event.stopPropagation();
    state.setValue(null);
    state.setInputValue('');
  };

  return (
    <div className={styles.control}>
      <Input
        className={cx(styles.input)}
        onKeyDownCapture={handleKeyDownCapture}
        {...(placeholder === undefined ? {} : { placeholder })}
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
  placeholder,
  allowsCustomValue = false,
  name,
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
  };

  return (
    <ComboBox
      className={cx(styles.combobox, className)}
      data-size={size}
      defaultItems={items}
      allowsEmptyCollection
      allowsCustomValue={allowsCustomValue}
      isDisabled={isDisabled}
      isRequired={isRequired}
      isInvalid={isInvalid}
      {...optionalProps}
    >
      <Label className={cx(styles.label)}>{label}</Label>
      <ComboboxControl toggleLabel={toggleLabel} placeholder={placeholder} />
      {hasDescription && (
        <Text slot="description" className={cx(styles.description)}>
          {description}
        </Text>
      )}
      <FieldError className={cx(styles.error)}>
        <Icon icon={CircleExclamationPoint} size={16} />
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
