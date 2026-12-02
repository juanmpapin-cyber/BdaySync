import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Drawer } from './Drawer';
import { copy } from '../copy/es';

const setup = (over: Partial<Parameters<typeof Drawer>[0]> = {}) => {
  const onClose = vi.fn();
  const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
  render(
    <Drawer open title="Añadir ciudad" onClose={onClose} onSubmit={onSubmit} submitLabel="Guardar" {...over}>
      <input aria-label="Ciudad" />
    </Drawer>,
  );
  return { onClose, onSubmit };
};

describe('Drawer', () => {
  it('no renderiza nada cuando está cerrado', () => {
    const { container } = render(
      <Drawer open={false} title="X" onClose={vi.fn()} onSubmit={vi.fn()} submitLabel="Guardar">
        <input aria-label="Ciudad" />
      </Drawer>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('anuncia su título como diálogo', () => {
    setup();
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Añadir ciudad');
  });

  it('mueve el foco al primer campo al abrirse', () => {
    setup();
    expect(screen.getByLabelText('Ciudad')).toHaveFocus();
  });

  it('cierra con Escape', async () => {
    const { onClose } = setup();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('cierra al hacer click en el fondo', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByTestId('drawer-backdrop'));
    expect(onClose).toHaveBeenCalled();
  });

  it('no cierra al hacer click dentro del panel', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByLabelText('Ciudad'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('envía el formulario al pulsar guardar', async () => {
    const { onSubmit } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it('pide confirmación antes de borrar', async () => {
    const onDelete = vi.fn();
    setup({ onDelete, deleteWarning: 'Se borran también 2 actividades.' });

    await userEvent.click(screen.getByRole('button', { name: copy.drawer.delete }));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('Se borran también 2 actividades.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: copy.drawer.confirmDelete }));
    expect(onDelete).toHaveBeenCalled();
  });
});
