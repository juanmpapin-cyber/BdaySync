import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { makeCelebration, makePerson, makeTeam } from '../test/factories';
import { useUiStore } from '../store/uiStore';
import { renderAt, setupStores } from '../test/renderWithStores';
import { Draw } from './Draw';

const teams = [makeTeam({ id: 't1', name: 'Ventas' }), makeTeam({ id: 't2', name: 'IT' })];
const ventas = [
  makePerson({ id: 'a', name: 'Ana', birthday: { month: 3, day: 1 } }),
  makePerson({ id: 'b', name: 'Beto', birthday: { month: 4, day: 1 } }),
  makePerson({ id: 'c', name: 'Caro', birthday: { month: 5, day: 1 } }),
];

async function chooseYear(year: string) {
  await userEvent.selectOptions(screen.getByLabelText(copy.draw.year), year);
}

/** Fila cuyo cumpleañero (2.ª columna) es `name`. */
function rowOf(container: HTMLElement, name: string): HTMLElement {
  const row = within(container).getAllByRole('row')
    .find((r) => (r as HTMLTableRowElement).cells[1]?.textContent === name);
  if (row === undefined) throw new Error(`No hay fila para ${name}`);
  return row;
}

function card(teamName: string): HTMLElement {
  return screen.getByRole('region', { name: teamName });
}

describe('Sorteo', () => {
  it('sortea con vista previa y al confirmar guarda un organizador por cumpleaños', async () => {
    const repo = await setupStores({ teams, people: ventas });
    useUiStore.setState({ confetti: 0 });
    renderAt(<Draw />);
    await chooseYear('2027');
    expect(within(card('Ventas')).getByText(copy.draw.statusNone)).toBeInTheDocument();
    await userEvent.click(within(card('Ventas')).getByRole('button', { name: copy.draw.drawButton }));
    const preview = screen.getByRole('dialog');
    expect(within(preview).queryByText(copy.home.noOrganizer)).not.toBeInTheDocument();
    await userEvent.click(within(preview).getByRole('button', { name: copy.draw.confirm }));
    const saved = await repo.listCelebrations(2027);
    expect(saved).toHaveLength(3);
    expect(useUiStore.getState().confetti).toBeGreaterThan(0);
    for (const c of saved) {
      expect(c.organizerId).toBeDefined();
      expect(c.organizerId).not.toBe(c.personId);
    }
    expect(within(card('Ventas')).getByText(copy.draw.statusDone)).toBeInTheDocument();
  });

  it('"Cambiar" solo ofrece personas del mismo equipo que no sean el cumpleañero', async () => {
    await setupStores({
      teams,
      people: [...ventas, makePerson({ id: 'x', name: 'Xavi', teamId: 't2' }),
        makePerson({ id: 'n', name: 'Nora', excludedFromOrganizing: true })],
      celebrations: [makeCelebration({ personId: 'a', personName: 'Ana', date: '2027-03-01', organizerId: 'b', organizerName: 'Beto' })],
    });
    renderAt(<Draw />);
    await chooseYear('2027');
    const row = within(card('Ventas')).getByText('Ana').closest('tr') as HTMLElement;
    await userEvent.click(within(row).getByRole('button', { name: copy.draw.change }));
    const select = within(screen.getByRole('dialog')).getByLabelText(copy.draw.organizer);
    const labels = within(select).getAllByRole('option').map((o) => o.textContent ?? '');
    expect(labels.some((l) => l.includes('Beto'))).toBe(true);
    expect(labels.some((l) => l.includes('Caro'))).toBe(true);
    expect(labels.some((l) => l.includes('Ana'))).toBe(false);
    expect(labels.some((l) => l.includes('Xavi'))).toBe(false);
    expect(labels.some((l) => l.includes('Nora'))).toBe(false);
  });

  it('cambiar el organizador lo guarda como manual', async () => {
    const repo = await setupStores({
      teams,
      people: ventas,
      celebrations: [makeCelebration({ personId: 'a', personName: 'Ana', date: '2027-03-01', organizerId: 'b', organizerName: 'Beto' })],
    });
    renderAt(<Draw />);
    await chooseYear('2027');
    const row = within(card('Ventas')).getByText('Ana').closest('tr') as HTMLElement;
    await userEvent.click(within(row).getByRole('button', { name: copy.draw.change }));
    await userEvent.selectOptions(within(screen.getByRole('dialog')).getByLabelText(copy.draw.organizer), 'c');
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect((await repo.listCelebrations(2027))[0]).toMatchObject({ organizerId: 'c', assignment: 'manual' });
    expect(within(card('Ventas')).getByText(copy.draw.manual)).toBeInTheDocument();
  });

  it('oculta el organizador del cumpleaños propio en la vista previa y en el listado', async () => {
    const people = [...ventas, makePerson({ id: 'yo', name: 'Admin', email: 'admin@x.com', birthday: { month: 6, day: 1 } })];
    await setupStores({ teams, people });
    renderAt(<Draw />);
    await chooseYear('2027');
    await userEvent.click(within(card('Ventas')).getByRole('button', { name: copy.draw.drawButton }));
    const preview = screen.getByRole('dialog');
    const ownPreviewRow = rowOf(preview, 'Admin');
    expect(ownPreviewRow).toHaveTextContent(copy.home.ownHidden);
    for (const n of ['Ana', 'Beto', 'Caro']) expect(ownPreviewRow).not.toHaveTextContent(n);
    await userEvent.click(within(preview).getByRole('button', { name: copy.draw.confirm }));
    const ownRow = rowOf(card('Ventas'), 'Admin');
    expect(ownRow).toHaveTextContent(copy.home.ownHidden);
    for (const n of ['Ana', 'Beto', 'Caro']) expect(ownRow).not.toHaveTextContent(n);
    expect(within(ownRow).queryByRole('button', { name: copy.draw.change })).not.toBeInTheDocument();
  });

  it('avisa cuando nadie puede organizar un cumpleaños', async () => {
    await setupStores({ teams, people: [makePerson({ id: 'solo', name: 'Sola', teamId: 't2' })] });
    renderAt(<Draw />);
    await chooseYear('2027');
    await userEvent.click(within(card('IT')).getByRole('button', { name: copy.draw.drawButton }));
    expect(within(screen.getByRole('dialog')).getByText(copy.draw.warnNoOrganizer('Sola'))).toBeInTheDocument();
  });

  it('volver a sortear muestra la advertencia sobre las manuales', async () => {
    await setupStores({
      teams,
      people: ventas,
      celebrations: [makeCelebration({ personId: 'a', personName: 'Ana', date: '2027-03-01', organizerId: 'b', organizerName: 'Beto' })],
    });
    renderAt(<Draw />);
    await chooseYear('2027');
    await userEvent.click(within(card('Ventas')).getByRole('button', { name: copy.draw.redrawButton }));
    expect(within(screen.getByRole('dialog')).getByText(copy.draw.redrawWarning)).toBeInTheDocument();
  });

  it('la carga por organizador no delata quién organiza el cumpleaños propio', async () => {
    const people = [...ventas, makePerson({ id: 'yo', name: 'Admin', email: 'admin@x.com', birthday: { month: 6, day: 1 } })];
    await setupStores({ teams, people });
    renderAt(<Draw />);
    await chooseYear('2027');
    await userEvent.click(within(card('Ventas')).getByRole('button', { name: copy.draw.drawButton }));
    const preview = screen.getByRole('dialog');
    const shown = within(preview).getAllByRole('listitem')
      .reduce((sum, li) => sum + Number((li.textContent ?? '').split(': ')[1]), 0);
    expect(shown).toBe(3); // 4 cumpleaños, el propio no cuenta
  });

  it('"Cambiar" no cuenta el cumpleaños propio en la carga de cada candidato', async () => {
    await setupStores({
      teams,
      people: [...ventas, makePerson({ id: 'yo', name: 'Admin', email: 'admin@x.com' })],
      celebrations: [
        makeCelebration({ personId: 'yo', personName: 'Admin', personEmail: 'admin@x.com', date: '2027-06-15', organizerId: 'b', organizerName: 'Beto' }),
        makeCelebration({ personId: 'a', personName: 'Ana', date: '2027-03-01', organizerId: 'c', organizerName: 'Caro' }),
      ],
    });
    renderAt(<Draw />);
    await chooseYear('2027');
    await userEvent.click(within(rowOf(card('Ventas'), 'Ana')).getByRole('button', { name: copy.draw.change }));
    const select = within(screen.getByRole('dialog')).getByLabelText(copy.draw.organizer);
    expect(within(select).getByRole('option', { name: copy.draw.loadOption('Beto', 0) })).toBeInTheDocument();
  });
});

describe('Sorteo sin sortear todavía', () => {
  const novDic = [
    makePerson({ id: 'm', name: 'Mañana', birthday: { month: 12, day: 3 } }),
    makePerson({ id: 'd', name: 'Diciembre', birthday: { month: 12, day: 20 } }),
    makePerson({ id: 'n', name: 'Noviembre', birthday: { month: 11, day: 10 } }),
  ];

  it('lista los cumpleaños por sortear en vez de decir que no hay', async () => {
    await setupStores({ teams, people: novDic });
    renderAt(<Draw />);
    const c = card('Ventas');
    expect(within(c).queryByText(copy.draw.emptyTeam)).not.toBeInTheDocument();
    expect(within(c).getByText('Mañana')).toBeInTheDocument();
    expect(within(c).getByText('Diciembre')).toBeInTheDocument();
    expect(within(c).queryByText('Noviembre')).not.toBeInTheDocument();
    expect(within(rowOf(c, 'Mañana')).getByText(copy.home.notDrawn)).toBeInTheDocument();
  });

  it('en 2027 lista a los tres', async () => {
    await setupStores({ teams, people: novDic });
    renderAt(<Draw />);
    await chooseYear('2027');
    const c = card('Ventas');
    for (const name of ['Mañana', 'Diciembre', 'Noviembre']) expect(within(c).getByText(name)).toBeInTheDocument();
  });

  it('dice que no hay cumpleaños solo cuando realmente no quedan', async () => {
    await setupStores({ teams, people: [makePerson({ id: 'n', name: 'Noviembre', birthday: { month: 11, day: 10 } })] });
    renderAt(<Draw />);
    expect(within(card('Ventas')).getByText(copy.draw.emptyTeam)).toBeInTheDocument();
  });
});

describe('Borrar sorteo', () => {
  const people = [
    makePerson({ id: 'a', name: 'Ana', birthday: { month: 12, day: 10 } }),
    makePerson({ id: 'b', name: 'Beto', birthday: { month: 12, day: 20 } }),
    makePerson({ id: 'c', name: 'Caro', birthday: { month: 11, day: 1 } }),
  ];
  const cels = [
    makeCelebration({ personId: 'a', personName: 'Ana', year: 2026, date: '2026-12-10', organizerId: 'b', organizerName: 'Beto', assignment: 'manual' }),
    makeCelebration({
      personId: 'b', personName: 'Beto', year: 2026, date: '2026-12-20', organizerId: 'a', organizerName: 'Ana',
      collection: { amountPerPerson: 1000, contributors: { c: { name: 'Caro', paid: true } } },
    }),
    makeCelebration({ personId: 'c', personName: 'Caro', year: 2026, date: '2026-11-01', organizerId: 'a', organizerName: 'Ana' }),
  ];

  it('borra los futuros, mantiene los pasados y los que tienen colecta, y avisa', async () => {
    const repo = await setupStores({ teams, people, celebrations: cels });
    useUiStore.setState({ toast: null });
    renderAt(<Draw />);
    const c = card('Ventas');
    await userEvent.click(within(c).getByRole('button', { name: copy.draw.clearButton }));
    expect(within(c).getByText(copy.draw.clearWarning('Ventas', 2026))).toBeInTheDocument();
    await userEvent.click(within(c).getByRole('button', { name: copy.draw.clearConfirm }));
    const left = (await repo.listCelebrations(2026)).map((x) => x.personId).sort();
    expect(left).toEqual(['b', 'c']);
    expect(useUiStore.getState().toast).toBe(copy.draw.cleared(1));
    expect(within(rowOf(card('Ventas'), 'Ana')).getByText(copy.home.notDrawn)).toBeInTheDocument();
  });

  it('cancelar no borra nada', async () => {
    const repo = await setupStores({ teams, people, celebrations: cels });
    renderAt(<Draw />);
    const c = card('Ventas');
    await userEvent.click(within(c).getByRole('button', { name: copy.draw.clearButton }));
    await userEvent.click(within(c).getByRole('button', { name: copy.draw.clearCancel }));
    expect(await repo.listCelebrations(2026)).toHaveLength(3);
  });
});

describe('Enviar emails', () => {
  const people = [
    makePerson({ id: 'a', name: 'Ana', email: 'ana@x.com', birthday: { month: 12, day: 10 } }),
    makePerson({ id: 'b', name: 'Beto', email: 'beto@x.com', birthday: { month: 12, day: 20 } }),
  ];
  const cels = [
    makeCelebration({ personId: 'a', personName: 'Ana', year: 2026, date: '2026-12-10', organizerId: 'b', organizerName: 'Beto', organizerEmail: 'beto@x.com' }),
    makeCelebration({ personId: 'b', personName: 'Beto', year: 2026, date: '2026-12-20', organizerId: 'a', organizerName: 'Ana', organizerEmail: 'ana@x.com', notifiedTo: 'ana@x.com' }),
  ];

  it('muestra cuántos avisos faltan y al tocarlo deja el pedido en cola', async () => {
    const repo = await setupStores({ teams, people, celebrations: cels });
    renderAt(<Draw />);
    const c = card('Ventas');
    await userEvent.click(within(c).getByRole('button', { name: copy.draw.sendEmails(1) }));
    expect(await repo.listMailRequests()).toEqual([expect.objectContaining({ id: '2026_t1', teamId: 't1', year: 2026 })]);
    expect(within(card('Ventas')).getByText(copy.draw.emailsQueued)).toBeInTheDocument();
    expect(within(card('Ventas')).queryByRole('button', { name: copy.draw.sendEmails(1) })).not.toBeInTheDocument();
  });

  it('sin avisos pendientes no muestra el botón', async () => {
    await setupStores({ teams, people, celebrations: cels.map((c) => ({ ...c, notifiedTo: c.organizerEmail ?? '' })) });
    renderAt(<Draw />);
    expect(within(card('Ventas')).queryByRole('button', { name: /Enviar emails/ })).not.toBeInTheDocument();
  });
});
