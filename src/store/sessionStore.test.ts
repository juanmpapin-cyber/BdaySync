import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryRepository } from '../data/memoryRepository';
import { useSessionStore } from './sessionStore';

describe('sessionStore', () => {
  beforeEach(() => {
    useSessionStore.getState().configure(createMemoryRepository({
      access: [{ email: 'admin@x.com', role: 'admin' }, { email: 'ana@x.com', role: 'member' }],
    }));
  });

  it('un admin resuelve como admin', async () => {
    await useSessionStore.getState().resolve('admin@x.com');
    expect(useSessionStore.getState()).toMatchObject({ role: 'admin', email: 'admin@x.com' });
  });

  it('normaliza el email del login', async () => {
    await useSessionStore.getState().resolve(' Ana@X.com');
    expect(useSessionStore.getState()).toMatchObject({ role: 'member', email: 'ana@x.com' });
  });

  it('sin acceso resuelve none', async () => {
    await useSessionStore.getState().resolve('nadie@x.com');
    expect(useSessionStore.getState().role).toBe('none');
  });

  it('sin usuario vuelve a loading', async () => {
    await useSessionStore.getState().resolve(null);
    expect(useSessionStore.getState()).toMatchObject({ role: 'loading', email: null });
  });
});
