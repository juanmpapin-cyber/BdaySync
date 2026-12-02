import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryRepository } from '../data/memoryRepository';
import type { BdayRepository } from '../data/repository';
import { copy } from '../copy/es';
import type { Access } from '../domain/types';
import { makeCelebration, makePerson, makeTeam } from '../test/factories';
import { useDataStore } from './dataStore';
import { useSessionStore } from './sessionStore';

const TODAY = '2026-12-02';
let repo: BdayRepository;

async function setup(seed: Parameters<typeof createMemoryRepository>[0] = {}) {
  repo = createMemoryRepository({
    teams: [makeTeam({ id: 't1' }), makeTeam({ id: 't2' })],
    access: [{ email: 'admin@x.com', role: 'admin' }],
    ...seed,
  });
  useSessionStore.setState({ role: 'admin', email: 'admin@x.com' });
  useDataStore.getState().configure(repo, () => TODAY);
  await useDataStore.getState().loadAdmin();
}

describe('dataStore', () => {
  beforeEach(async () => {
    await setup();
  });

  it('carga ajustes por defecto si no existen', () => {
    expect(useDataStore.getState().settings).toEqual({ currency: '$', defaultAmountPerPerson: 0 });
  });

  it('savePerson normaliza el email y crea su acceso de member', async () => {
    await useDataStore.getState().savePerson(makePerson({ id: 'a', email: ' Ana@X.com' }));
    expect((await repo.listPeople())[0]?.email).toBe('ana@x.com');
    expect(await repo.getAccess('ana@x.com')).toEqual({ email: 'ana@x.com', role: 'member', personId: 'a' });
  });

  it('desactivar a la persona borra su acceso de member', async () => {
    const ana = makePerson({ id: 'a', email: 'ana@x.com' });
    await useDataStore.getState().savePerson(ana);
    await useDataStore.getState().savePerson({ ...ana, active: false });
    expect(await repo.getAccess('ana@x.com')).toBeNull();
  });

  it('cambiar el email mueve el acceso', async () => {
    const ana = makePerson({ id: 'a', email: 'ana@x.com' });
    await useDataStore.getState().savePerson(ana);
    await useDataStore.getState().savePerson({ ...ana, email: 'ana2@x.com' });
    expect(await repo.getAccess('ana@x.com')).toBeNull();
    expect((await repo.getAccess('ana2@x.com'))?.role).toBe('member');
  });

  it('savePerson no degrada a un admin', async () => {
    await useDataStore.getState().savePerson(makePerson({ id: 'a', email: 'admin@x.com' }));
    expect((await repo.getAccess('admin@x.com'))?.role).toBe('admin');
  });

  it('savePerson aplica los efectos en las celebraciones', async () => {
    await setup({
      people: [makePerson({ id: 'a', name: 'Ana' }), makePerson({ id: 'b' })],
      celebrations: [makeCelebration({ personId: 'b', organizerId: 'a', organizerName: 'Ana' })],
    });
    await useDataStore.getState().savePerson(makePerson({ id: 'a', name: 'Ana María' }));
    expect((await repo.listCelebrations(2027))[0]?.organizerName).toBe('Ana María');
  });

  it('assignOrganizer rechaza a alguien de otro equipo', async () => {
    await setup({
      people: [makePerson({ id: 'a' }), makePerson({ id: 'x', teamId: 't2' })],
      celebrations: [makeCelebration({ personId: 'a' })],
    });
    await expect(useDataStore.getState().assignOrganizer('2027_a', 'x')).rejects.toThrow(copy.draw.invalidOrganizer);
  });

  it('assignOrganizer rechaza al propio cumpleañero', async () => {
    await setup({ people: [makePerson({ id: 'a' })], celebrations: [makeCelebration({ personId: 'a' })] });
    await expect(useDataStore.getState().assignOrganizer('2027_a', 'a')).rejects.toThrow(copy.draw.invalidOrganizer);
  });

  it('assignOrganizer guarda una asignación manual', async () => {
    await setup({
      people: [makePerson({ id: 'a' }), makePerson({ id: 'b', name: 'Beto', email: 'b@x.com' })],
      celebrations: [makeCelebration({ personId: 'a' })],
    });
    await useDataStore.getState().assignOrganizer('2027_a', 'b');
    expect((await repo.listCelebrations(2027))[0]).toMatchObject({
      organizerId: 'b', organizerName: 'Beto', organizerEmail: 'b@x.com', assignment: 'manual',
    });
  });

  it('setAdmin no deja quitar al último admin', async () => {
    useSessionStore.setState({ email: 'otro@x.com' });
    await expect(useDataStore.getState().setAdmin('admin@x.com', false)).rejects.toThrow(copy.settings.lastAdmin);
  });

  it('setAdmin no deja quitarse a uno mismo', async () => {
    await useDataStore.getState().setAdmin('dos@x.com', true);
    await expect(useDataStore.getState().setAdmin('admin@x.com', false)).rejects.toThrow(copy.settings.cannotRemoveSelf);
  });

  it('setAdmin agrega normalizado y quitar a quien es persona lo deja como member', async () => {
    await setup({ people: [makePerson({ id: 'j', email: 'juan@x.com' })] });
    await useDataStore.getState().setAdmin(' Juan@X.com ', true);
    expect((await repo.getAccess('juan@x.com'))?.role).toBe('admin');
    await useDataStore.getState().setAdmin('juan@x.com', false);
    expect(await repo.getAccess('juan@x.com')).toEqual<Access>({ email: 'juan@x.com', role: 'member', personId: 'j' });
  });

  it('deleteTeam falla si el equipo tiene personas', async () => {
    await setup({ people: [makePerson({ id: 'a', teamId: 't1' })] });
    await expect(useDataStore.getState().deleteTeam('t1')).rejects.toThrow(copy.teams.hasPeople);
    await useDataStore.getState().deleteTeam('t2');
    expect((await repo.listTeams()).map((t) => t.id)).toEqual(['t1']);
  });

  it('previewDraw + confirmDraw persiste el sorteo del año', async () => {
    await setup({ people: [makePerson({ id: 'a' }), makePerson({ id: 'b' })] });
    useDataStore.setState({ year: 2027 });
    const result = useDataStore.getState().previewDraw('t1', 'fill', 1);
    expect(result.all).toHaveLength(2);
    await useDataStore.getState().confirmDraw(result);
    expect((await repo.listCelebrations(2027)).map((c) => c.organizerId).sort()).toEqual(['a', 'b']);
    expect(useDataStore.getState().celebrations).toHaveLength(2);
  });

  it('resolveReview keep quita la marca y delete borra', async () => {
    await setup({
      celebrations: [
        makeCelebration({ personId: 'a', needsReview: true }),
        makeCelebration({ personId: 'b', needsReview: true }),
      ],
    });
    await useDataStore.getState().resolveReview('2027_a', 'keep');
    await useDataStore.getState().resolveReview('2027_b', 'delete');
    const left = await repo.listCelebrations(2027);
    expect(left.map((c) => c.id)).toEqual(['2027_a']);
    expect(left[0]?.needsReview).toBeUndefined();
  });

  it('deletePerson sin historial la borra junto con su acceso', async () => {
    await useDataStore.getState().savePerson(makePerson({ id: 'a', email: 'a@x.com' }));
    await useDataStore.getState().deletePerson('a');
    expect(await repo.listPeople()).toEqual([]);
    expect(await repo.getAccess('a@x.com')).toBeNull();
  });

  it('deletePerson con celebraciones la deja inactiva', async () => {
    await setup({
      people: [makePerson({ id: 'a' })],
      celebrations: [makeCelebration({ personId: 'a', collection: { amountPerPerson: 1, contributors: {} } })],
    });
    await useDataStore.getState().deletePerson('a');
    expect((await repo.listPeople())[0]?.active).toBe(false);
  });

  it('loadMine trae lo que organiza, las personas y los ajustes', async () => {
    await setup({
      people: [makePerson({ id: 'a' })],
      celebrations: [makeCelebration({ personId: 'a', organizerId: 'o', organizerEmail: 'o@x.com' })],
      settings: { currency: 'ARS', defaultAmountPerPerson: 500 },
    });
    await useDataStore.getState().loadMine('o@x.com');
    const s = useDataStore.getState();
    expect(s.mine.map((c) => c.id)).toEqual(['2027_a']);
    expect(s.people).toHaveLength(1);
    expect(s.settings.currency).toBe('ARS');
  });

  it('saveCollection guarda y actualiza mine', async () => {
    await setup({ celebrations: [makeCelebration({ personId: 'a', organizerId: 'o', organizerEmail: 'o@x.com' })] });
    await useDataStore.getState().loadMine('o@x.com');
    const col = { amountPerPerson: 100, contributors: {} };
    await useDataStore.getState().saveCollection('2027_a', col);
    expect(useDataStore.getState().mine[0]?.collection).toEqual(col);
    expect((await repo.listCelebrations(2027))[0]?.collection).toEqual(col);
  });

  it('cambiar de equipo y completar el nuevo equipo no borra una colecta empezada', async () => {
    const collection = { amountPerPerson: 1000, contributors: { x: { name: 'X', paid: true } } };
    await setup({
      people: [makePerson({ id: 'a', teamId: 't1' }), makePerson({ id: 'b', teamId: 't1' }),
        makePerson({ id: 'c', teamId: 't2' }), makePerson({ id: 'd', teamId: 't2' })],
      celebrations: [makeCelebration({ personId: 'a', teamId: 't1', organizerId: 'b', collection })],
    });
    await useDataStore.getState().savePerson(makePerson({ id: 'a', teamId: 't2' }));
    useDataStore.setState({ year: 2027 });
    await useDataStore.getState().confirmDraw(useDataStore.getState().previewDraw('t2', 'fill', 1));
    const a = (await repo.listCelebrations(2027)).find((c) => c.personId === 'a');
    expect(a?.collection).toEqual(collection);
    expect(a?.needsReview).toBe(true);
  });
});
