import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { copy } from '../copy/es';
import { useAuthStore } from '../store/authStore';
import { App } from './App';

function renderApp() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
}

describe('App', () => {
  beforeEach(() => {
    useAuthStore.setState({ status: 'loading', user: null, error: null });
  });

  it('muestra el botón de Google sin sesión', () => {
    useAuthStore.setState({ status: 'signedOut' });
    renderApp();
    expect(screen.getByRole('button', { name: copy.login.action })).toBeInTheDocument();
  });

  it('muestra el estado de carga mientras arranca', () => {
    renderApp();
    expect(screen.getByText(copy.login.loading)).toBeInTheDocument();
  });
});
