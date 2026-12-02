export type Id = string;

export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}

export interface Birthday {
  month: number; // 1-12
  day: number; // 1-31
}

export interface Team extends Timestamps {
  id: Id;
  name: string;
}

export interface Person extends Timestamps {
  id: Id;
  name: string;
  birthday: Birthday;
  teamId: Id;
  /** Normalizado (minúsculas, sin espacios). Vincula a la persona con su login. */
  email?: string;
  excludedFromParticipating: boolean;
  excludedFromOrganizing: boolean;
  active: boolean;
}

export interface Contributor {
  name: string;
  paid: boolean;
  /** Monto distinto al de `amountPerPerson` para esta persona. */
  amount?: number;
}

export interface Collection {
  amountPerPerson: number;
  giftCost?: number;
  giftDescription?: string;
  notes?: string;
  contributors: Record<Id, Contributor>;
}

/** Un cumpleaños de una persona en un año. Id: `${year}_${personId}`. */
export interface Celebration extends Timestamps {
  id: Id;
  year: number;
  /** YYYY-MM-DD de ese año (29/2 → 28/2 si no es bisiesto). */
  date: string;
  personId: Id;
  personName: string;
  personEmail?: string;
  teamId: Id;
  organizerId?: Id;
  organizerName?: string;
  organizerEmail?: string;
  assignment: 'draw' | 'manual';
  needsReview?: boolean;
  collection?: Collection;
}

export interface Access {
  email: string;
  role: 'admin' | 'member';
  personId?: Id;
}

export interface Settings {
  currency: string;
  defaultAmountPerPerson?: number;
}
