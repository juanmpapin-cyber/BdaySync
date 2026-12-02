import { Component, type ErrorInfo, type ReactNode } from 'react';
import { copy } from '../copy/es';
import { Button } from '../ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
  /** Qué componente reventó: sin esto el mensaje no dice dónde mirar. */
  where: string;
}

/**
 * Sin esto, cualquier error durante el render deja la página en blanco: React
 * desmonta el árbol entero y no queda nada que leer. "No muestra nada" es el
 * peor mensaje de error posible — no dice qué pasó ni qué hacer, y los datos
 * siguen intactos en disco aunque parezca que se perdieron.
 *
 * Muestra el error de verdad, sin adornos: quien lo lea probablemente sea quien
 * tenga que arreglarlo.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, where: '' };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Las primeras líneas del stack de componentes bastan para saber dónde
    // mirar; el resto es el andamiaje del router y sobra.
    const where = (info.componentStack ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 4)
      .join('\n');
    this.setState({ where });
    console.error('Error al renderizar:', error, info.componentStack);
  }

  override render(): ReactNode {
    const { error, where } = this.state;
    if (error === null) return this.props.children;

    return (
      <section className="section">
        <div className="empty">
          <h4>{copy.error.title}</h4>
          <p className="text-muted">{copy.error.body}</p>
          <pre className="error-detail">
            {error.message}
            {where === '' ? '' : `\n\n${where}`}
          </pre>
          <Button variant="primary" onClick={() => window.location.reload()}>
            {copy.error.reload}
          </Button>
        </div>
      </section>
    );
  }
}
