/**
 * Reservada/Por reservar y Pagada/Pendiente son ejes independientes, así que
 * cada uno es su propio switch. El nombre accesible es la etiqueta del estado
 * actual: es lo que un lector de pantalla necesita oír.
 */
interface Props {
  checked: boolean;
  labelOn: string;
  labelOff: string;
  onChange(next: boolean): void;
}

export function Toggle({ checked, labelOn, labelOff, onChange }: Props) {
  const label = checked ? labelOn : labelOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`tag ${checked ? 'tag-accent' : 'tag-outline'} toggle`}
      onClick={() => onChange(!checked)}
    >
      {label}
    </button>
  );
}
