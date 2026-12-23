import { describe, expect, it } from 'vitest';

import { readDataSource, readMockPort } from './data-source.mjs';

describe('VITE_DATA_SOURCE', () => {
  it('is local unless something else is chosen', () => {
    expect(readDataSource({})).toBe('local');
    expect(readDataSource({ VITE_DATA_SOURCE: 'local' })).toBe('local');
    expect(readDataSource({ VITE_DATA_SOURCE: 'http' })).toBe('http');
  });

  it.each(['htp', 'HTTP', '', ' http'])('refuses %j and says what is possible', (value) => {
    expect(() => readDataSource({ VITE_DATA_SOURCE: value })).toThrow(
      `VITE_DATA_SOURCE must be "local" or "http", not ${JSON.stringify(value)}.`,
    );
  });
});

describe('MOCK_API_PORT', () => {
  it('is 8787 unless another port is chosen, and is always a port', () => {
    expect(readMockPort({})).toBe(8787);
    expect(readMockPort({ MOCK_API_PORT: '8788' })).toBe(8788);
    for (const value of ['', '0', '70000', '8787/../', 'example.com'])
      expect(() => readMockPort({ MOCK_API_PORT: value })).toThrow('MOCK_API_PORT');
  });
});
