import type { Celebration, Person, Team } from '../domain/types';

const TS = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

export function makeTeam(over: Partial<Team> & { id: string }): Team {
  return { name: `Equipo ${over.id}`, ...TS, ...over };
}

export function makePerson(over: Partial<Person> & { id: string }): Person {
  return {
    name: `Persona ${over.id}`,
    birthday: { month: 6, day: 15 },
    teamId: 't1',
    excludedFromParticipating: false,
    excludedFromOrganizing: false,
    active: true,
    ...TS,
    ...over,
  };
}

export function makeCelebration(over: Partial<Celebration> & { personId: string; year?: number }): Celebration {
  const year = over.year ?? 2027;
  return {
    id: `${year}_${over.personId}`,
    year,
    date: `${year}-06-15`,
    personName: `Persona ${over.personId}`,
    teamId: 't1',
    assignment: 'draw',
    ...TS,
    ...over,
  };
}
