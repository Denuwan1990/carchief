import { describe, expect, it } from 'vitest';

import { budgetBounds, budgetIssue, convertBudget } from './budget';

describe('budgetBounds', () => {
  it.each([
    [1, 1, 10_000_000],
    [0.92, 1, 9_200_000],
    [150, 150, 1_500_000_000],
  ])('at %d per US dollar allows %d to %d', (rate, min, max) => {
    expect(budgetBounds(rate)).toEqual({ min, max });
  });
});

describe('budgetIssue', () => {
  it.each([null, 1, 30_000, 10_000_000])('accepts %s US dollars', (amount) => {
    expect(budgetIssue(amount, 1)).toBeNull();
  });

  it.each([0, 10_000_001, 1e22, Number.POSITIVE_INFINITY])('says that %s is out of range', (amount) => {
    expect(budgetIssue(amount, 1)).toBe('outOfRange');
  });

  it('uses the limits of the currency', () => {
    expect(budgetIssue(149, 150)).toBe('outOfRange');
    expect(budgetIssue(150, 150)).toBeNull();
  });

  it('says that text which is not a whole number is not one', () => {
    expect(budgetIssue(Number.NaN, 1)).toBe('notWholeNumber');
    expect(budgetIssue(1.5, 1)).toBe('notWholeNumber');
  });
});

describe('convertBudget', () => {
  const rates = [1, 0.92, 0.79, 1.52, 150];
  const pairs = rates.flatMap((from) => rates.filter((to) => to !== from).map((to) => [from, to] as const));

  it('gives the same money in another currency', () => {
    expect(convertBudget(30_000, 1, 150)).toBe(4_500_000);
    expect(convertBudget(4_500_000, 150, 0.92)).toBe(27_600);
  });

  it.each(pairs)(
    'keeps what is in range in range, and what is out of range out, from %d to %d',
    (from, to) => {
      const { min, max } = budgetBounds(from);
      for (const inside of [min, max]) expect(budgetIssue(convertBudget(inside, from, to), to)).toBeNull();
      for (const outside of [0, min - 1, max + 1])
        expect(budgetIssue(convertBudget(outside, from, to), to)).toBe('outOfRange');
    },
  );
});
