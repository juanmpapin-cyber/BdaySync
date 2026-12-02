import { describe, expect, it } from 'vitest';
import { celebrationDate, celebrationId, daysBetween, isValidBirthday, normalizeEmail } from './birthday';

describe('celebrationDate', () => {
  it('festeja el 29/2 el 28/2 en años no bisiestos', () => {
    expect(celebrationDate(2027, { month: 2, day: 29 })).toBe('2027-02-28');
  });
  it('mantiene el 29/2 en años bisiestos', () => {
    expect(celebrationDate(2028, { month: 2, day: 29 })).toBe('2028-02-29');
  });
  it('rellena con ceros', () => {
    expect(celebrationDate(2027, { month: 12, day: 3 })).toBe('2027-12-03');
  });
});

describe('celebrationId', () => {
  it('es año_persona', () => {
    expect(celebrationId(2027, 'p1')).toBe('2027_p1');
  });
});

describe('isValidBirthday', () => {
  it('acepta el 29/2', () => expect(isValidBirthday({ month: 2, day: 29 })).toBe(true));
  it('rechaza el 30/2', () => expect(isValidBirthday({ month: 2, day: 30 })).toBe(false));
  it('rechaza el 31/4', () => expect(isValidBirthday({ month: 4, day: 31 })).toBe(false));
  it('rechaza el mes 13', () => expect(isValidBirthday({ month: 13, day: 1 })).toBe(false));
  it('rechaza el día 0', () => expect(isValidBirthday({ month: 1, day: 0 })).toBe(false));
});

describe('normalizeEmail', () => {
  it('recorta y pasa a minúsculas', () => {
    expect(normalizeEmail('  Ana@Empresa.COM ')).toBe('ana@empresa.com');
  });
});

describe('daysBetween', () => {
  it('cruza el fin de año', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
  it('es negativo hacia atrás', () => {
    expect(daysBetween('2027-01-02', '2026-12-30')).toBe(-3);
  });
});
