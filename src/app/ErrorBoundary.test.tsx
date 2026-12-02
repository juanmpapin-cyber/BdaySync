import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';
import { copy } from '../copy/es';

function Explota(): never {
  throw new Error('Fecha inválida: undefined');
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // React escribe el error en consola aunque lo atrapemos; silenciarlo evita
    // ensuciar la salida de los tests con un fallo que es el objetivo.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('deja pasar el contenido cuando no hay error', () => {
    render(
      <ErrorBoundary>
        <p>Contenido</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('Contenido')).toBeInTheDocument();
  });

  it('muestra un mensaje en vez de dejar la pantalla en blanco', () => {
    render(
      <ErrorBoundary>
        <Explota />
      </ErrorBoundary>,
    );

    expect(screen.getByText(copy.error.title)).toBeInTheDocument();
    // El detalle real, que es lo que hace falta para arreglarlo.
    expect(screen.getByText(/Fecha inválida: undefined/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.error.reload })).toBeInTheDocument();
  });

  it('dice que los datos no se perdieron: es lo primero que se piensa', () => {
    render(
      <ErrorBoundary>
        <Explota />
      </ErrorBoundary>,
    );
    expect(screen.getByText(/datos siguen guardados/i)).toBeInTheDocument();
  });
});
