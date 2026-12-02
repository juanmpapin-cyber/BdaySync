import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createMemoryRepository } from '../data/memoryRepository';
import type { BdayRepository } from '../data/repository';
import { useDataStore } from '../store/dataStore';
import { useSessionStore, type Role } from '../store/sessionStore';

export const TEST_TODAY = '2026-12-02';

type Seed = Parameters<typeof createMemoryRepository>[0];

/** Configura los stores con un repositorio en memoria y carga los datos como lo haría la app. */
export async function setupStores(seed: Seed = {}, opts: { role?: Role; email?: string } = {}): Promise<BdayRepository> {
  const repo = createMemoryRepository(seed);
  const email = opts.email ?? 'admin@x.com';
  useSessionStore.setState({ repo, role: opts.role ?? 'admin', email });
  useDataStore.getState().configure(repo, () => TEST_TODAY);
  if ((opts.role ?? 'admin') === 'admin') await useDataStore.getState().loadAdmin();
  await useDataStore.getState().loadMine(email);
  return repo;
}

export function renderAt(ui: ReactElement, route = '/', path = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path={path} element={ui} />
        <Route path="*" element={<p>otra ruta</p>} />
      </Routes>
    </MemoryRouter>,
  );
}
