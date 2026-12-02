import { describe, expect, it, vi } from 'vitest';
import { reloadOnceOnChunkError } from './chunkReload';

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
}

describe('reloadOnceOnChunkError', () => {
  it('si la pantalla carga, no recarga nada', async () => {
    const reload = vi.fn();
    const load = reloadOnceOnChunkError(async () => 'pantalla', { reload, storage: memoryStorage(), now: () => 0, isOnline: () => true });
    await expect(load()).resolves.toBe('pantalla');
    expect(reload).not.toHaveBeenCalled();
  });

  it('si falla (archivo de un deploy anterior), recarga la página una vez', async () => {
    const reload = vi.fn();
    const load = reloadOnceOnChunkError(() => Promise.reject(new Error('404')), {
      reload, storage: memoryStorage(), now: () => 1_000, isOnline: () => true,
    });
    void load();
    await vi.waitFor(() => { expect(reload).toHaveBeenCalledTimes(1); });
  });

  it('si vuelve a fallar enseguida después de recargar, muestra el error en vez de entrar en loop', async () => {
    const storage = memoryStorage();
    const reload = vi.fn();
    let now = 1_000;
    const load = reloadOnceOnChunkError(() => Promise.reject(new Error('404')), { reload, storage, now: () => now, isOnline: () => true });
    void load();
    await vi.waitFor(() => { expect(reload).toHaveBeenCalledTimes(1); });

    now = 5_000; // la página "recargada", 4 s después
    await expect(load()).rejects.toThrow('404');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('sin conexión no recarga: el navegador mostraría su página de "sin internet"', async () => {
    const reload = vi.fn();
    const load = reloadOnceOnChunkError(() => Promise.reject(new Error('sin red')), {
      reload, storage: memoryStorage(), now: () => 1_000, isOnline: () => false,
    });
    await expect(load()).rejects.toThrow('sin red');
    expect(reload).not.toHaveBeenCalled();
  });

  it('un fallo mucho después vuelve a recargar (otro deploy)', async () => {
    const storage = memoryStorage();
    const reload = vi.fn();
    let now = 1_000;
    const load = reloadOnceOnChunkError(() => Promise.reject(new Error('404')), { reload, storage, now: () => now, isOnline: () => true });
    void load();
    await vi.waitFor(() => { expect(reload).toHaveBeenCalledTimes(1); });

    now = 1_000 + 60 * 60 * 1000;
    void load();
    await vi.waitFor(() => { expect(reload).toHaveBeenCalledTimes(2); });
  });
});
