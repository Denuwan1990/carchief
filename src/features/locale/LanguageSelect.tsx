import { useId } from 'react';
import { defineMessages, useIntl, type NoMessageValues } from 'react-intl';

import { isInterfaceLanguage, languageOptions } from '@/i18n';

import styles from './LanguageSelect.module.css';
import { useLanguage } from './LocaleProvider';

const messages = defineMessages<{ label: NoMessageValues; fallback: { language: string } }>({
  label: { id: 'language.label', defaultMessage: 'Language' },
  fallback: {
    id: 'language.fallbackNotice',
    defaultMessage: '{language} is not available yet. The site is shown in English.',
  },
});

/**
 * Native language selector. Options name each language in itself and carry
 * its lang attribute. Choosing one of the fallback languages announces, in
 * a status region that is always present, that the site stays in English.
 */
export function LanguageSelect() {
  const intl = useIntl();
  const { language, isFallback, setLanguage } = useLanguage();
  const id = useId();
  const chosen = languageOptions.find((option) => option.code === language);

  return (
    <div className={styles.root}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={id}>
          {intl.formatMessage(messages.label)}
        </label>
        <select
          id={id}
          className={styles.select}
          value={language}
          onChange={(event) => {
            const next = event.target.value;
            if (isInterfaceLanguage(next)) setLanguage(next);
          }}
        >
          {languageOptions.map((option) => (
            <option key={option.code} value={option.code} lang={option.code}>
              {option.nativeName}
            </option>
          ))}
        </select>
      </div>
      <p className={styles.notice} role="status">
        {isFallback && chosen ? intl.formatMessage(messages.fallback, { language: chosen.nativeName }) : null}
      </p>
    </div>
  );
}
