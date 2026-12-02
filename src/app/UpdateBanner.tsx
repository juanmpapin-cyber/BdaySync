import { copy } from '../copy/es';
import { Button } from '../ui/Button';
import { useRegisterSW } from './pwa';

/** Cada cuánto se pregunta si hay versión nueva mientras la app está abierta. */
const CHECK_EVERY_MS = 60 * 60 * 1000;

/**
 * Registraciones ya atendidas. El componente se vuelve a montar con cada
 * inicio de sesión y el plugin vuelve a registrar el service worker, pero el
 * navegador devuelve la misma registración: un chequeo por cada una, no uno
 * por montaje.
 */
const watched = new WeakSet<ServiceWorkerRegistration>();

/**
 * Registra el service worker de la PWA y avisa cuando hay una versión nueva.
 * La versión nueva queda en espera hasta que el usuario toca "Actualizar": un
 * deploy nunca cambia la app con un formulario abierto. "Más tarde" la
 * posterga hasta la próxima apertura.
 */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration === undefined || watched.has(registration)) return;
      watched.add(registration);
      // Sin red, update() rechaza: no hay nada que hacer hasta el próximo.
      setInterval(() => { registration.update().catch(() => {}); }, CHECK_EVERY_MS);
    },
  });

  if (!needRefresh) return null;

  return (
    <div className="update-banner" role="status">
      <span>{copy.update.available}</span>
      <Button variant="primary" onClick={() => void updateServiceWorker(true)}>
        {copy.update.apply}
      </Button>
      <Button onClick={() => setNeedRefresh(false)}>{copy.update.later}</Button>
    </div>
  );
}
