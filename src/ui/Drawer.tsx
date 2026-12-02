import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { copy } from '../copy/es';
import { Button } from './Button';

interface Props {
  open: boolean;
  title: string;
  submitLabel: string;
  onClose(): void;
  onSubmit(event: FormEvent<HTMLFormElement>): void;
  onDelete?: () => void;
  deleteWarning?: string;
  children: ReactNode;
}

/**
 * Un solo drawer para todas las altas y ediciones, parametrizado por su
 * contenido. Escape y click en el fondo cierran; borrar exige confirmar,
 * porque las cascadas se llevan cosas por delante.
 */
export function Drawer({
  open, title, submitLabel, onClose, onSubmit, onDelete, deleteWarning, children,
}: Props) {
  const panel = useRef<HTMLFormElement>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirming(false);
      return;
    }
    // Solo dentro del cuerpo: el botón de cerrar del header aparece antes en
    // el DOM y robaría el foco de entrada.
    const focusable = panel.current?.querySelector<HTMLElement>(
      '.drawer-body input, .drawer-body select, .drawer-body textarea, .drawer-body button',
    );
    focusable?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="drawer-backdrop" data-testid="drawer-backdrop" onMouseDown={onClose}>
      <form
        ref={panel}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
      >
        <header className="drawer-head">
          <h4>{title}</h4>
          <Button variant="ghost" onClick={onClose} aria-label={copy.drawer.close}>
            {copy.drawer.close}
          </Button>
        </header>

        <div className="drawer-body">{children}</div>

        <footer className="drawer-foot">
          {onDelete === undefined ? null : confirming ? (
            <>
              {deleteWarning === undefined ? null : (
                <p className="text-muted">{deleteWarning}</p>
              )}
              <Button variant="primary" onClick={onDelete}>
                {copy.drawer.confirmDelete}
              </Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => setConfirming(true)}>
              {copy.drawer.delete}
            </Button>
          )}
          <div className="row-actions">
            <Button variant="secondary" onClick={onClose}>
              {copy.drawer.cancel}
            </Button>
            <Button variant="primary" type="submit">
              {submitLabel}
            </Button>
          </div>
        </footer>
      </form>
    </div>
  );
}
