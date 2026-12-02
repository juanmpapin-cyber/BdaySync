import { beforeEach, describe, expect, it } from 'vitest';
import { makeCelebration, makePerson, makeTeam } from '../test/factories';
import type { BdayRepository } from './repository';

/**
 * Tests que TODA implementación de BdayRepository debe pasar. Los corren
 * memoryRepository.test.ts y firestoreRepository.emulator.test.ts.
 */
export function describeRepositoryContract(name: string, create: () => Promise<BdayRepository>): void {
  describe(`${name} (contrato de BdayRepository)`, () => {
    let repo: BdayRepository;

    beforeEach(async () => {
      repo = await create();
    });

    it('un commit con varios put se lee de vuelta', async () => {
      const team = makeTeam({ id: 't1' });
      const person = makePerson({ id: 'p1' });
      const cel = makeCelebration({ personId: 'p1' });
      await repo.commit([
        { op: 'put', collection: 'teams', doc: team },
        { op: 'put', collection: 'people', doc: person },
        { op: 'put', collection: 'celebrations', doc: cel },
        { op: 'put', collection: 'access', doc: { email: 'a@x.com', role: 'admin' } },
        { op: 'put', collection: 'settings', doc: { currency: '$' } },
      ]);
      expect(await repo.listTeams()).toEqual([team]);
      expect(await repo.listPeople()).toEqual([person]);
      expect(await repo.listCelebrations(2027)).toEqual([cel]);
      expect(await repo.getAccess('a@x.com')).toEqual({ email: 'a@x.com', role: 'admin' });
      expect(await repo.listAccess()).toEqual([{ email: 'a@x.com', role: 'admin' }]);
      expect(await repo.getSettings()).toEqual({ currency: '$' });
    });

    it('put hace upsert por id', async () => {
      const team = makeTeam({ id: 't1', name: 'A' });
      await repo.commit([{ op: 'put', collection: 'teams', doc: team }]);
      await repo.commit([{ op: 'put', collection: 'teams', doc: { ...team, name: 'B' } }]);
      expect((await repo.listTeams()).map((t) => t.name)).toEqual(['B']);
    });

    it('delete borra', async () => {
      await repo.commit([{ op: 'put', collection: 'teams', doc: makeTeam({ id: 't1' }) }]);
      await repo.commit([{ op: 'delete', collection: 'teams', id: 't1' }]);
      expect(await repo.listTeams()).toEqual([]);
    });

    it('listCelebrations filtra por año', async () => {
      await repo.commit([
        { op: 'put', collection: 'celebrations', doc: makeCelebration({ personId: 'p1', year: 2026, date: '2026-06-15' }) },
        { op: 'put', collection: 'celebrations', doc: makeCelebration({ personId: 'p1', year: 2027 }) },
      ]);
      expect((await repo.listCelebrations(2027)).map((c) => c.id)).toEqual(['2027_p1']);
    });

    it('listOrganizedBy filtra por email del organizador', async () => {
      await repo.commit([
        { op: 'put', collection: 'celebrations', doc: makeCelebration({ personId: 'p1', organizerId: 'o1', organizerEmail: 'o1@x.com' }) },
        { op: 'put', collection: 'celebrations', doc: makeCelebration({ personId: 'p2', organizerId: 'o2', organizerEmail: 'o2@x.com' }) },
      ]);
      expect((await repo.listOrganizedBy('o1@x.com')).map((c) => c.id)).toEqual(['2027_p1']);
    });

    it('updateCollection solo cambia la colecta y updatedAt', async () => {
      const cel = makeCelebration({ personId: 'p1', organizerId: 'o1', organizerEmail: 'o1@x.com' });
      await repo.commit([{ op: 'put', collection: 'celebrations', doc: cel }]);
      const collection = { amountPerPerson: 100, contributors: { a: { name: 'A', paid: true } } };
      await repo.updateCollection(cel.id, collection, '2027-01-01T00:00:00.000Z');
      const [stored] = await repo.listCelebrations(2027);
      expect(stored).toEqual({ ...cel, collection, updatedAt: '2027-01-01T00:00:00.000Z' });
    });

    it('los pedidos de mails se guardan y se borran', async () => {
      const req = { id: '2026_t1', teamId: 't1', year: 2026, requestedAt: '2026-12-02T10:00:00.000Z', requestedBy: 'a@x.com' };
      await repo.commit([{ op: 'put', collection: 'mailRequests', doc: req }]);
      expect(await repo.listMailRequests()).toEqual([req]);
      await repo.commit([{ op: 'delete', collection: 'mailRequests', id: req.id }]);
      expect(await repo.listMailRequests()).toEqual([]);
    });

    it('getAccess de un email inexistente da null', async () => {
      expect(await repo.getAccess('nadie@x.com')).toBeNull();
    });

    it('getSettings sin ajustes da null', async () => {
      expect(await repo.getSettings()).toBeNull();
    });
  });
}
