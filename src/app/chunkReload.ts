const KEY = 'chunk-reload-at';
/** Si la carga vuelve a fallar dentro de esta ventana después de recargar, no se insiste. */
const WINDOW_MS = 30_000;

interface Deps {
  reload(): void;
  isOnline(): boolean;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  now(): number;
}

const browserDeps: Deps = {
  reload: () => window.location.reload(),
  isOnline: () => navigator.onLine,
  storage: {
    // sessionStorage puede no estar disponible (modo privado, bloqueado):
    // sin él no hay forma de evitar el loop, así que se trata como "ya recargó".
    getItem: (k) => { try { return sessionStorage.getItem(k); } catch { return String(Date.now()); } },
    setItem: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* sin storage */ } },
  },
  now: () => Date.now(),
};

/**
 * Envuelve la carga de una pantalla. Si falla, casi siempre es una pestaña
 * abierta desde antes de un deploy pidiendo un archivo que ya no existe: se
 * recarga la página una vez para tomar los archivos nuevos. Si vuelve a fallar
 * enseguida, el error sigue de largo (lo muestra el ErrorBoundary) en vez de
 * recargar en loop.
 */
export function reloadOnceOnChunkError<T>(load: () => Promise<T>, deps: Deps = browserDeps): () => Promise<T> {
  return () => load().catch((error: unknown) => {
    // Sin red, recargar mostraría la página de "sin internet" del navegador:
    // mejor el error de la app, que deja seguir usando el resto.
    if (!deps.isOnline()) throw error;
    const last = deps.storage.getItem(KEY);
    if (last !== null && deps.now() - Number(last) < WINDOW_MS) throw error;
    deps.storage.setItem(KEY, String(deps.now()));
    deps.reload();
    // Mientras la página recarga, no mostrar la pantalla de error.
    return new Promise<T>(() => {});
  });
}
