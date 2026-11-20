import { describe, expect, it } from 'vitest';
import { formatYapePhone, validYapeOperation } from './YapePayment';

describe('Yape directo', () => {
  it('formats a 9-digit mobile number in groups of three', () => {
    expect(formatYapePhone('900000000')).toBe('900 000 000');
    expect(formatYapePhone('12345')).toBe('12345');
  });

  it('accepts only numeric operation numbers of 4 to 20 digits', () => {
    expect(validYapeOperation('12345678')).toBe(true);
    expect(validYapeOperation(' 1234 ')).toBe(true);
    expect(validYapeOperation('123')).toBe(false);
    expect(validYapeOperation('12ab5678')).toBe(false);
    expect(validYapeOperation('')).toBe(false);
  });
});
