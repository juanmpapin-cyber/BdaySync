import { describe, expect, it } from 'vitest';
import { makeCelebration } from '../test/factories';
import { isOwnCelebration } from './visibility';

describe('isOwnCelebration', () => {
  it('compara normalizando el email', () => {
    expect(isOwnCelebration(makeCelebration({ personId: 'a', personEmail: 'ana@x.com' }), ' Ana@X.com')).toBe(true);
  });
  it('otra persona: false', () => {
    expect(isOwnCelebration(makeCelebration({ personId: 'a', personEmail: 'ana@x.com' }), 'beto@x.com')).toBe(false);
  });
  it('sin usuario: false', () => {
    expect(isOwnCelebration(makeCelebration({ personId: 'a', personEmail: 'ana@x.com' }), null)).toBe(false);
  });
  it('celebración sin email: false', () => {
    expect(isOwnCelebration(makeCelebration({ personId: 'a' }), 'ana@x.com')).toBe(false);
  });
});
