import { afterEach, describe, expect, it } from 'vitest';

import { focusLandmark } from './focusLandmark';

afterEach(() => {
  document.body.replaceChildren();
});

describe('focusLandmark', () => {
  it('focuses a landmark and stops it from being focusable once focus moves on', () => {
    const main = document.createElement('main');
    const button = document.createElement('button');
    main.append(button);
    document.body.append(main);

    focusLandmark(main);
    expect(main).toHaveFocus();
    expect(main).toHaveAttribute('tabindex', '-1');

    button.focus();
    expect(button).toHaveFocus();
    expect(main).not.toHaveAttribute('tabindex');

    focusLandmark(main);
    expect(main).toHaveFocus();
  });
});
