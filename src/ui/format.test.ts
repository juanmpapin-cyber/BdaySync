import { describe, expect, it } from 'vitest';
import { formatBirthday, formatDay, formatMoney } from './format';

describe('format', () => {
  it('formatDay da día y mes corto', () => {
    expect(formatDay('2027-12-03')).toBe('3 dic');
  });
  it('formatBirthday da día y mes', () => {
    expect(formatBirthday({ month: 2, day: 29 })).toBe('29 feb');
  });
  it('formatMoney antepone el símbolo y agrupa miles', () => {
    expect(formatMoney(12500, '$')).toBe('$ 12.500');
    expect(formatMoney(-500, '$')).toBe('-$ 500');
  });
});
