import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { copy } from '../../copy/es';
import { makePerson, makeTeam } from '../../test/factories';
import { setupStores } from '../../test/renderWithStores';
import { PersonDrawer } from './PersonDrawer';

const teams = [makeTeam({ id: 't1', name: 'Ventas' }), makeTeam({ id: 't2', name: 'IT' })];

async function fill(name: string, day: string, month: string) {
  await userEvent.type(screen.getByLabelText(copy.person.name), name);
  await userEvent.selectOptions(screen.getByLabelText(copy.person.day), day);
  await userEvent.selectOptions(screen.getByLabelText(copy.person.month), month);
}

describe('PersonDrawer', () => {
  it('rechaza una fecha imposible (31/4)', async () => {
    const repo = await setupStores({ teams });
    render(<PersonDrawer open onClose={() => {}} />);
    await fill('Ana', '31', '4');
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect(screen.getByText(copy.person.invalidBirthday)).toBeInTheDocument();
    expect(await repo.listPeople()).toEqual([]);
  });

  it('pide nombre y fecha', async () => {
    const repo = await setupStores({ teams });
    render(<PersonDrawer open onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect(screen.getByText(copy.person.nameRequired)).toBeInTheDocument();
    expect(screen.getByText(copy.person.invalidBirthday)).toBeInTheDocument();
    expect(await repo.listPeople()).toEqual([]);
  });

  it('rechaza un email mal escrito', async () => {
    await setupStores({ teams });
    render(<PersonDrawer open onClose={() => {}} />);
    await fill('Ana', '3', '12');
    await userEvent.type(screen.getByLabelText(copy.person.email), 'ana-sin-arroba');
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect(screen.getByText(copy.person.invalidEmail)).toBeInTheDocument();
  });

  it('guarda con el email normalizado, el equipo y las marcas', async () => {
    const repo = await setupStores({ teams });
    const onClose = vi.fn();
    render(<PersonDrawer open onClose={onClose} />);
    await fill('Ana', '29', '2');
    await userEvent.selectOptions(screen.getByLabelText(copy.person.team), 't2');
    await userEvent.type(screen.getByLabelText(copy.person.email), ' Ana@X.com ');
    await userEvent.click(screen.getByLabelText(copy.person.excludedFromOrganizing));
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    const [saved] = await repo.listPeople();
    expect(saved).toMatchObject({
      name: 'Ana', birthday: { month: 2, day: 29 }, teamId: 't2', email: 'ana@x.com',
      excludedFromOrganizing: true, excludedFromParticipating: false, active: true,
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('edita una persona existente', async () => {
    const ana = makePerson({ id: 'a', name: 'Ana', teamId: 't1', birthday: { month: 5, day: 9 } });
    const repo = await setupStores({ teams, people: [ana] });
    render(<PersonDrawer open person={ana} onClose={() => {}} />);
    expect(screen.getByLabelText(copy.person.name)).toHaveValue('Ana');
    await userEvent.clear(screen.getByLabelText(copy.person.name));
    await userEvent.type(screen.getByLabelText(copy.person.name), 'Ana María');
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect((await repo.listPeople())[0]).toMatchObject({ id: 'a', name: 'Ana María', birthday: { month: 5, day: 9 } });
  });
});
