import { useEffect } from 'react';
import { useUiStore } from '../store/uiStore';

const AUTO_DISMISS_MS = 4000;

/**
 * Vive en `App`, fuera de Home/Welcome/Layout, a propósito: una acción como
 * importar una copia sin viajes cambia de pantalla en el mismo tick en que
 * debería avisar que funcionó, y un aviso anclado a la pantalla que
 * desaparece nunca llega a pintarse. Acá sobrevive el cambio de shell.
 */
export function Toast() {
  const toast = useUiStore((s) => s.toast);
  const dismissToast = useUiStore((s) => s.dismissToast);

  useEffect(() => {
    if (toast === null) return;
    const id = setTimeout(dismissToast, AUTO_DISMISS_MS);
    return () => clearTimeout(id);
  }, [toast, dismissToast]);

  if (toast === null) return null;

  return (
    <p className="toast" role="status">
      {toast}
    </p>
  );
}
