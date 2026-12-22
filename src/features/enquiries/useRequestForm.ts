import { useState } from 'react';

import { validateContact, type ContactDetails, type ContactIssues } from '@/domain';

export const emptyContact: ContactDetails = {
  name: '',
  email: '',
  contactCountryCode: null,
  phone: '',
  replyBy: 'email',
};

/**
 * Submit attempts shared by the request forms. Issues show only after the
 * first submit, and each attempt has a number so the error summary can take
 * focus again on every failed attempt.
 */
export function useSubmitAttempts(contact: ContactDetails) {
  const [attempt, setAttempt] = useState(0);
  const issues: ContactIssues = attempt === 0 ? {} : validateContact(contact);
  return {
    attempt,
    issues,
    /** Records an attempt and says whether the contact details are valid. */
    markAttempt: () => {
      setAttempt((count) => count + 1);
      return Object.keys(validateContact(contact)).length === 0;
    },
    /** Forgets earlier attempts and their errors. */
    resetAttempts: () => {
      setAttempt(0);
    },
  };
}
