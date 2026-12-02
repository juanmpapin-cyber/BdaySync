import { describe, expect, it } from 'vitest';
import { makePerson } from '../test/factories';
import { canOrganize, isCelebrated, isContributor } from './eligibility';

describe('elegibilidad', () => {
  it('una persona activa sin marcas se festeja, organiza y aporta', () => {
    const p = makePerson({ id: 'a' });
    expect([isCelebrated(p), canOrganize(p), isContributor(p)]).toEqual([true, true, true]);
  });
  it('inactiva: nada', () => {
    const p = makePerson({ id: 'a', active: false });
    expect([isCelebrated(p), canOrganize(p), isContributor(p)]).toEqual([false, false, false]);
  });
  it('excluida de participar: nada', () => {
    const p = makePerson({ id: 'a', excludedFromParticipating: true });
    expect([isCelebrated(p), canOrganize(p), isContributor(p)]).toEqual([false, false, false]);
  });
  it('excluida de organizar: se festeja y aporta, no organiza', () => {
    const p = makePerson({ id: 'a', excludedFromOrganizing: true });
    expect([isCelebrated(p), canOrganize(p), isContributor(p)]).toEqual([true, false, true]);
  });
});
