import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom has no layout, so it has nothing to scroll and leaves this out.
Element.prototype.scrollIntoView = () => undefined;

afterEach(() => {
  cleanup();
});
