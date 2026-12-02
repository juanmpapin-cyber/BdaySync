import { create } from 'zustand';
import { createMemoryRepository } from '../data/memoryRepository';
import type { BdayRepository } from '../data/repository';
import { normalizeEmail } from '../domain/birthday';

export type Role = 'loading' | 'none' | 'admin' | 'member';

interface SessionState {
  repo: BdayRepository;
  role: Role;
  /** Email normalizado del usuario logueado. */
  email: string | null;
  configure(repo: BdayRepository): void;
  /** Lee access/{email} y fija el rol. `null` = sin sesión. */
  resolve(email: string | null): Promise<void>;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  repo: createMemoryRepository(),
  role: 'loading',
  email: null,

  configure(repo) {
    set({ repo });
  },

  async resolve(rawEmail) {
    if (rawEmail === null) {
      set({ role: 'loading', email: null });
      return;
    }
    const email = normalizeEmail(rawEmail);
    set({ role: 'loading', email });
    try {
      const access = await get().repo.getAccess(email);
      set({ role: access?.role ?? 'none' });
    } catch {
      set({ role: 'none' });
    }
  },
}));
