import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Toggle } from './Toggle';

describe('Toggle', () => {
  it('muestra la etiqueta del estado activo', () => {
    render(<Toggle checked labelOn="Reservada" labelOff="Por reservar" onChange={vi.fn()} />);
    expect(screen.getByRole('switch')).toHaveAccessibleName('Reservada');
  });

  it('muestra la etiqueta del estado inactivo', () => {
    render(<Toggle checked={false} labelOn="Reservada" labelOff="Por reservar" onChange={vi.fn()} />);
    expect(screen.getByRole('switch')).toHaveAccessibleName('Por reservar');
  });

  it('avisa del valor nuevo al hacer click', async () => {
    const onChange = vi.fn();
    render(<Toggle checked={false} labelOn="Pagada" labelOff="Pendiente" onChange={onChange} />);
    await userEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('se puede accionar con el teclado', async () => {
    const onChange = vi.fn();
    render(<Toggle checked={false} labelOn="Pagada" labelOff="Pendiente" onChange={onChange} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
