import { describe, expect, it } from 'vitest';
import { hasPhoneNumber } from './chat-rules.js';

describe('hasPhoneNumber', () => {
  it('finds mobile numbers written in different ways', () => {
    for (const text of ['call 03001234567', '0300 1234567', '0300-123-4567', '+92 300 1234567', '(0300) 123 4567']) {
      expect(hasPhoneNumber(text)).toBe(true);
    }
  });

  it('leaves prices, times and house numbers alone', () => {
    for (const text of ['PKR 2,500 for both taps', 'I will come at 11:00', 'House 45, Street 3', 'Total 15000']) {
      expect(hasPhoneNumber(text)).toBe(false);
    }
  });
});
