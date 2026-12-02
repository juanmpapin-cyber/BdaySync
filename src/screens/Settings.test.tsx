import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { renderAt, setupStores } from '../test/renderWithStores';
import { Settings } from './Settings';

function adminRow(email: string): HTMLElement {
  return screen.getByText(email).closest('li') as HTMLElement;
}

describe('Ajustes', () => {
  it('agrega un admin con el email normalizado', async () => {
    const repo = await setupStores({ access: [{ email: 'admin@x.com', role: 'admin' }] });
    renderAt(<Settings />);
    await userEvent.type(screen.getByLabelText(copy.settings.addAdmin), ' Juan@X.com ');
    await userEvent.click(screen.getByRole('button', { name: copy.settings.add }));
    expect((await repo.getAccess('juan@x.com'))?.role).toBe('admin');
    expect(screen.getByText('juan@x.com')).toBeInTheDocument();
  });

  it('rechaza un email inválido', async () => {
    await setupStores({ access: [{ email: 'admin@x.com', role: 'admin' }] });
    renderAt(<Settings />);
    await userEvent.type(screen.getByLabelText(copy.settings.addAdmin), 'nada');
    await userEvent.click(screen.getByRole('button', { name: copy.settings.add }));
    expect(screen.getByText(copy.person.invalidEmail)).toBeInTheDocument();
  });

  it('no deja quitarse a uno mismo', async () => {
    await setupStores({ access: [{ email: 'admin@x.com', role: 'admin' }, { email: 'dos@x.com', role: 'admin' }] });
    renderAt(<Settings />);
    expect(within(adminRow('admin@x.com')).getByRole('button', { name: copy.settings.remove })).toBeDisabled();
    expect(within(adminRow('dos@x.com')).getByRole('button', { name: copy.settings.remove })).toBeEnabled();
  });

  it('con un solo admin no se puede quitar', async () => {
    await setupStores(
      { access: [{ email: 'admin@x.com', role: 'admin' }, { email: 'm@x.com', role: 'member' }] },
      { email: 'otro@x.com' },
    );
    renderAt(<Settings />);
    expect(within(adminRow('admin@x.com')).getByRole('button', { name: copy.settings.remove })).toBeDisabled();
    expect(screen.queryByText('m@x.com')).not.toBeInTheDocument();
  });

  it('quita a otro admin', async () => {
    const repo = await setupStores({ access: [{ email: 'admin@x.com', role: 'admin' }, { email: 'dos@x.com', role: 'admin' }] });
    renderAt(<Settings />);
    await userEvent.click(within(adminRow('dos@x.com')).getByRole('button', { name: copy.settings.remove }));
    expect(await repo.getAccess('dos@x.com')).toBeNull();
  });

  it('guarda moneda y monto sugerido', async () => {
    const repo = await setupStores({});
    renderAt(<Settings />);
    await userEvent.clear(screen.getByLabelText(copy.settings.currency));
    await userEvent.type(screen.getByLabelText(copy.settings.currency), 'ARS');
    await userEvent.clear(screen.getByLabelText(copy.settings.defaultAmount));
    await userEvent.type(screen.getByLabelText(copy.settings.defaultAmount), '5000');
    await userEvent.click(screen.getByRole('button', { name: copy.drawer.save }));
    expect(await repo.getSettings()).toEqual({ currency: 'ARS', defaultAmountPerPerson: 5000 });
  });
});
