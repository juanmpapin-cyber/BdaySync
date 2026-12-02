import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copy } from '../copy/es';
import { UpdateBanner } from './UpdateBanner';

// Un useRegisterSW falso: el test controla si hay versión nueva y ve qué le
// pide el componente.
const sw = vi.hoisted(() => ({
  initial: false,
  setNeedRefresh: undefined as ((value: boolean) => void) | undefined,
  setterCalls: [] as boolean[],
  updateServiceWorker: undefined as unknown as ReturnType<typeof vi.fn>,
  options: undefined as { onRegisteredSW?: (url: string, registration: ServiceWorkerRegistration | undefined) => void } | undefined,
}));

vi.mock('./pwa', () => ({
  useRegisterSW(options: typeof sw.options) {
    sw.options = options;
    const [needRefresh, setNeedRefresh] = useState(sw.initial);
    sw.setNeedRefresh = setNeedRefresh;
    return {
      needRefresh: [needRefresh, (value: boolean) => { sw.setterCalls.push(value); setNeedRefresh(value); }],
      offlineReady: [false, () => {}],
      updateServiceWorker: sw.updateServiceWorker,
    };
  },
}));

describe('UpdateBanner', () => {
  beforeEach(() => {
    sw.initial = false;
    sw.setterCalls = [];
    sw.updateServiceWorker = vi.fn(async () => {});
  });
  afterEach(() => { vi.useRealTimers(); });

  it('no muestra nada sin versión nueva', () => {
    render(<UpdateBanner />);
    expect(screen.queryByText(copy.update.available)).not.toBeInTheDocument();
  });

  it('con versión nueva muestra el aviso', () => {
    sw.initial = true;
    render(<UpdateBanner />);
    expect(screen.getByRole('status')).toHaveTextContent(copy.update.available);
  });

  it('Actualizar activa la versión nueva', async () => {
    sw.initial = true;
    render(<UpdateBanner />);
    await userEvent.click(screen.getByRole('button', { name: copy.update.apply }));
    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('Más tarde oculta el aviso', async () => {
    sw.initial = true;
    render(<UpdateBanner />);
    await userEvent.click(screen.getByRole('button', { name: copy.update.later }));
    expect(sw.setterCalls).toEqual([false]);
    expect(screen.queryByText(copy.update.available)).not.toBeInTheDocument();
  });

  it('si después llega otra versión nueva, vuelve a aparecer', async () => {
    sw.initial = true;
    render(<UpdateBanner />);
    await userEvent.click(screen.getByRole('button', { name: copy.update.later }));
    act(() => { sw.setNeedRefresh?.(true); });
    expect(screen.getByText(copy.update.available)).toBeInTheDocument();
  });

  it('un solo chequeo por hora aunque el componente se monte varias veces', () => {
    vi.useFakeTimers();
    const update = vi.fn(async () => {});
    const registration = Object.assign(new EventTarget(), { update }) as never;
    const first = render(<UpdateBanner />);
    sw.options?.onRegisteredSW?.('/sw.js', registration);
    first.unmount();
    render(<UpdateBanner />);
    sw.options?.onRegisteredSW?.('/sw.js', registration);
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('registra la búsqueda de versión cada hora', () => {
    vi.useFakeTimers();
    render(<UpdateBanner />);
    const update = vi.fn(async () => {});
    sw.options?.onRegisteredSW?.('/sw.js', Object.assign(new EventTarget(), { update }) as never);
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
