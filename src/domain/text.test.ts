import { describe, expect, it } from 'vitest';

import { cleanText, stripInvisible, textLength } from './text';

describe('cleanText', () => {
  it('removes control characters and direction overrides, which can show text in another order', () => {
    expect(cleanText('a\u202Eb\u2069')).toBe('ab');
    expect(cleanText('a\u0000b\u007F\u0085c')).toBe('abc');
  });

  it('keeps tabs and line breaks inside a message, and trims the ends', () => {
    expect(cleanText('  first\n\tsecond\r\n ')).toBe('first\n\tsecond');
  });

  it.each(['ශ්\u200Dරී ලංකා', 'می\u200Cخواهم', 'Nguyễn Thị Minh Khai', '\u200Fשלום'])(
    'does not change the spelling of %s',
    (text) => {
      expect(cleanText(text)).toBe(text);
    },
  );

  it('keeps words apart when an old line or page break stood between them', () => {
    expect(cleanText('one\u000Btwo\u000Cthree')).toBe('one two three');
  });

  it('writes a letter with a separate accent as one letter', () => {
    expect(cleanText('Jose\u0301')).toBe('José');
  });
});

describe('stripInvisible', () => {
  it('removes marks that have no meaning in an email address or a phone number', () => {
    expect(stripInvisible('\u200Ba\u00ADb\u200C\u200D\u200E\u200F\u061C\u2060c\uFEFF')).toBe('abc');
  });
});

describe('textLength', () => {
  it('counts a character outside the basic plane once, as the API contract does', () => {
    expect(textLength('👍a')).toBe(2);
  });
});
