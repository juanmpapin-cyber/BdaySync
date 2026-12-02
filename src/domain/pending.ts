import { celebrationDate, celebrationId } from './birthday';
import { isCelebrated } from './eligibility';
import type { Celebration, Id, Person } from './types';

/** Un cumpleaños que se festeja pero todavía no pasó por el sorteo (no tiene celebración). */
export interface PendingBirthday {
  kind: 'pending';
  id: string;
  year: number;
  date: string;
  personId: Id;
  personName: string;
  teamId: Id;
}

function pendingOf(p: Person, year: number): PendingBirthday {
  return {
    kind: 'pending', id: celebrationId(year, p.id), year, date: celebrationDate(year, p.birthday),
    personId: p.id, personName: p.name, teamId: p.teamId,
  };
}

const byDate = (a: PendingBirthday, b: PendingBirthday) => a.date.localeCompare(b.date);

/** Cumpleaños futuros de `year` sin celebración, ordenados por fecha. */
export function pendingForYear(people: Person[], celebrations: Celebration[], year: number, today: string): PendingBirthday[] {
  const ids = new Set(celebrations.map((c) => c.id));
  return people
    .filter(isCelebrated)
    .map((p) => pendingOf(p, year))
    .filter((x) => x.date >= today && !ids.has(x.id))
    .sort(byDate);
}

/** El próximo cumpleaños de cada persona (este año o el siguiente) que todavía no se sorteó. */
export function nextPending(people: Person[], celebrations: Celebration[], today: string): PendingBirthday[] {
  const ids = new Set(celebrations.map((c) => c.id));
  const year = Number(today.slice(0, 4));
  return people
    .filter(isCelebrated)
    .map((p) => {
      const thisYear = pendingOf(p, year);
      return thisYear.date >= today ? thisYear : pendingOf(p, year + 1);
    })
    .filter((x) => !ids.has(x.id))
    .sort(byDate);
}

export function isPending(x: Celebration | PendingBirthday): x is PendingBirthday {
  return 'kind' in x && x.kind === 'pending';
}
