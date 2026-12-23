import type { Page } from '@playwright/test';

import { expect, test } from '../e2e/fixtures';
import { expectNoAxeViolations, expectNoSidewaysScroll, fillQuote, recordSent, serviceIs } from './service';

/** Quote and sourcing requests over HTTP: what is sent, what is confirmed, and what a failure costs. */

const send = (page: Page) => page.getByRole('button', { name: 'Send quote request' }).click();
const confirmation = (page: Page) =>
  page.getByRole('heading', { name: 'Quote request complete (demonstration)' });

test('a quote says before and after sending that a test server gets it', async ({ page, references }) => {
  const sent = recordSent(page, '/quote-requests');
  await page.goto('/quote?stock=STK165047');
  await expect(page.getByText('This demonstration sends your request to a test server.')).toBeVisible();
  await fillQuote(page);
  await send(page);
  await expect(confirmation(page)).toBeFocused();
  await expect(page.getByText(references.quote)).toBeVisible();
  await expect(
    page.getByText('Demonstration only: a test server received this request. CarChief did not.'),
  ).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    key: expect.stringMatching(/^[0-9a-f-]{36}$/),
    body: { stockId: 'STK165047', destination: { countryCode: 'LK', portId: 'LKHBA' } },
  });
});

test('a lost answer is not called a failure, and trying again does not send a second request', async ({
  page,
  expectedFailures,
  references,
}) => {
  expectedFailures.push('/api/v1/quote-requests');
  const sent = recordSent(page, '/quote-requests');
  await page.goto('/quote?stock=STK165047');
  await fillQuote(page);
  await serviceIs(page, 'lost-answer');
  await send(page);
  const problem = page.getByRole('alert');
  await expect(problem).toContainText('We could not confirm that your request arrived');
  await expect(problem).toContainText('we will not receive it twice');
  await expectNoAxeViolations(page);

  await problem.getByRole('button', { name: 'Try again' }).click();
  await expect(confirmation(page)).toBeFocused();
  await expect(page.getByText(references.quote)).toBeVisible();
  expect(sent).toHaveLength(2);
  expect(sent[1]).toEqual(sent[0]);
});

test('a service that goes down after a lost answer does not make the request "not sent"', async ({
  page,
  expectedFailures,
}) => {
  expectedFailures.push('/api/v1/quote-requests');
  const sent = recordSent(page, '/quote-requests');
  await page.goto('/quote?stock=STK165047');
  await fillQuote(page);
  await serviceIs(page, 'lost-answer');
  await send(page);
  const problem = page.getByRole('alert');
  await expect(problem).toContainText('We could not confirm that your request arrived');
  await serviceIs(page, 'unavailable');
  const answered = page.waitForResponse(/quote-requests/);
  await problem.getByRole('button', { name: 'Try again' }).click();
  await answered;
  await expect(problem.getByRole('button', { name: 'Try again' })).toBeEnabled();
  await expect(problem).toContainText('We could not confirm that your request arrived');
  await serviceIs(page, null);
  await problem.getByRole('button', { name: 'Try again' }).click();
  await expect(confirmation(page)).toBeFocused();
  expect(new Set(sent.map(({ key }) => key)).size).toBe(1);
});

for (const { scenario, title } of [
  { scenario: 'unavailable', title: 'Your request was not sent' },
  { scenario: 'rate-limited', title: 'Too many requests' },
] as const) {
  test(`${scenario}: the form keeps every value and a new try succeeds`, async ({
    page,
    expectedFailures,
  }) => {
    expectedFailures.push('/api/v1/quote-requests');
    await page.goto('/quote?stock=STK165047');
    await fillQuote(page);
    await serviceIs(page, scenario);
    await send(page);
    await expect(page.getByRole('alert')).toContainText(title);
    await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Test Buyer');
    await expect(page.getByRole('combobox', { name: /Port of arrival/ })).toHaveValue('LKHBA');
    await expectNoAxeViolations(page);
    await serviceIs(page, null);
    await page.getByRole('alert').getByRole('button', { name: 'Try again' }).click();
    await expect(confirmation(page)).toBeFocused();
  });
}

test('an email address that only the service refuses is marked on its field', async ({
  page,
  expectedFailures,
}) => {
  expectedFailures.push('/api/v1/quote-requests');
  await page.goto('/quote?stock=STK165047');
  await fillQuote(page);
  await serviceIs(page, 'invalid-email');
  await send(page);
  await page.getByRole('link', { name: 'Email address: check this field' }).click();
  const email = page.getByRole('textbox', { name: /Email address/ });
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expectNoAxeViolations(page);
  await serviceIs(page, null);
  await email.fill('other.buyer@example.test');
  await send(page);
  await expect(confirmation(page)).toBeFocused();
});

test('a vehicle sold while the form was open leads to other ways, not to a repeat', async ({
  page,
  expectedFailures,
}) => {
  expectedFailures.push('/api/v1/quote-requests');
  await page.goto('/quote?stock=STK165047');
  await fillQuote(page);
  await serviceIs(page, 'vehicle-sold');
  await send(page);
  await expect(page.getByText('This vehicle is no longer available')).toBeVisible();
  await expect(page.getByText(/Your request was not sent\. You can look for a similar car/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Find a similar car' })).toBeVisible();
  await expectNoAxeViolations(page);
});

test('a sourcing request keeps one key through a lost answer', async ({
  page,
  expectedFailures,
  references,
}) => {
  expectedFailures.push('/api/v1/sourcing-requests');
  const sent = recordSent(page, '/sourcing-requests');
  await page.goto('/find-a-car');
  await page.getByRole('textbox', { name: 'Make' }).fill('Toyota');
  await fillQuote(page);
  await serviceIs(page, 'lost-answer');
  await page.getByRole('button', { name: 'Send sourcing request' }).click();
  await page.getByRole('alert').getByRole('button', { name: 'Try again' }).click();
  await expect(
    page.getByRole('heading', { name: 'Sourcing request complete (demonstration)' }),
  ).toBeFocused();
  await expect(page.getByText(references.sourcing)).toBeVisible();
  expect(sent).toHaveLength(2);
  expect(sent[1]).toEqual(sent[0]);
});

for (const language of ['ar', 'fr'] as const) {
  test(`in ${language} at 320 px an unconfirmed request and its confirmation fit`, async ({
    page,
    expectedFailures,
    references,
  }) => {
    test.skip(test.info().project.name === 'chromium-phone', 'the width is set in the test');
    expectedFailures.push('/api/v1/quote-requests');
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/quote?stock=STK165047');
    await fillQuote(page);
    await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    await serviceIs(page, 'lost-answer');
    await page.locator('main form button[type="submit"]').click();
    const problem = page.locator('main').getByRole('alert');
    await expect(problem.getByRole('button')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectNoAxeViolations(page);
    await problem.getByRole('button').click();
    await expect(page.getByText(references.quote)).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectNoAxeViolations(page);
  });
}
