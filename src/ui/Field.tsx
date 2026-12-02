import type {
  InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes,
} from 'react';

/** Error de validación de un campo de formulario. */
export interface ValidationError {
  field: string;
  message: string;
}

/** Props de error para un `Field`: `{...fieldError(errors, 'price')}`. */
export function fieldError(
  errors: readonly ValidationError[],
  field: string,
): { error: string } | Record<string, never> {
  const message = errors.find((e) => e.field === field)?.message;
  return message === undefined ? {} : { error: message };
}

export function Field({
  label, htmlFor, error, children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error === undefined ? null : (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input" type="text" {...props} />;
}

export function NumberInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input" type="number" inputMode="decimal" step="0.01" min="0" {...props} />;
}

export function DateInput(props: InputHTMLAttributes<HTMLInputElement>) {
  // type="date" ya habla en 'YYYY-MM-DD', que es exactamente nuestro PlainDate.
  return <input className="input" type="date" {...props} />;
}

export function SelectInput({
  options, ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  return (
    <select className="input" {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function TimeInput(props: InputHTMLAttributes<HTMLInputElement>) {
  // type="time" ya habla en 'HH:MM', que es exactamente nuestro PlainTime.
  return <input className="input" type="time" {...props} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="input" rows={3} {...props} />;
}
