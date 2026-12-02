import { describe, expect, it } from 'vitest';
import { makeCelebration } from '../test/factories';
import { isOwnCelebration, visibleLoads } from './visibility';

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

describe('visibleLoads', () => {
  it('no cuenta la celebración propia, para no delatar quién la organiza', () => {
    const own = makeCelebration({ personId: 'yo', personEmail: 'yo@x.com', organizerId: 'b' });
    const other = makeCelebration({ personId: 'c', organizerId: 'b' });
    expect(visibleLoads({ b: 2, c: 0 }, [own, other], 'yo@x.com')).toEqual({ b: 1, c: 0 });
  });
});
