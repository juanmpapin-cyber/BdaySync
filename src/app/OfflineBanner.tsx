import { copy } from '../copy/es';
import { useOnline } from '../ui/useOnline';

/** Sin red se puede seguir usando la app: Firestore guarda en la caché y sincroniza al volver. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <p className="offline-banner" role="status">
      {copy.connection.offline}
    </p>
  );
}
