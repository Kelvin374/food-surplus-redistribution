
import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export default function Input({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: InputProps) {
  const inputId = id || props.name;

  return (
    <div className="form-group">
      <label className="form-label" htmlFor={inputId}>
        {label}
        {props.required && <span className="required-mark"> *</span>}
      </label>

      <input
        id={inputId}
        className={`form-input ${error ? 'input-error' : ''} ${className}`}
        aria-invalid={!!error}
        {...props}
      />

      {error && <span className="field-error">{error}</span>}
      {!error && hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}
