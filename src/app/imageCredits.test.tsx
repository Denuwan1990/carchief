import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { imageCredits } from '@/data';
import { renderInApp } from '@/test/renderApp';

import { AppRoutes } from './AppRoutes';

describe('the image credits page', () => {
  it('names the author, licence, source and changes of every photograph', () => {
    renderInApp(<AppRoutes />, { route: '/info/image-credits' });
    const main = within(screen.getByRole('main'));
    expect(main.getByRole('heading', { level: 1, name: 'Image credits' })).toBeInTheDocument();
    expect(main.getByText(/licence links open in a new tab/)).toBeInTheDocument();
    expect(imageCredits).toHaveLength(8);
    for (const credit of imageCredits) {
      const entry = within(main.getByRole('link', { name: credit.originalTitle }).closest('li')!);
      expect(entry.getByRole('link', { name: credit.originalTitle })).toHaveAttribute(
        'href',
        credit.sourceUrl,
      );
      expect(entry.getByRole('link', { name: credit.licence })).toHaveAttribute('href', credit.licenceUrl);
      // A new tab, so a request that is only half filled in this one is not lost.
      for (const link of entry.getAllByRole('link')) expect(link).toHaveAttribute('target', '_blank');
      expect(entry.getByText(credit.author)).toBeInTheDocument();
      expect(entry.getByText(/resized/i)).toBeInTheDocument();
    }
  });

  it('keeps the photograph licences apart from the site and denies any endorsement', () => {
    renderInApp(<AppRoutes />, { route: '/info/image-credits' });
    expect(screen.getByText(/cover the photographs only, not this website or its code/)).toBeInTheDocument();
    expect(screen.getByText(/have no link with this demonstration/)).toBeInTheDocument();
    expect(
      screen.getByText(/first two hero slides were made with AI .* no real vehicle, place or CarChief stock/),
    ).toBeInTheDocument();
  });
});
