'use client';

import type { InputHTMLAttributes } from 'react';

interface CheckboxCampoProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  etiqueta: string;
  ayuda?: string;
}

export function CheckboxCampo({
  etiqueta,
  ayuda,
  id,
  className = '',
  ...props
}: CheckboxCampoProps) {
  const checkboxId = id ?? props.name;

  return (
    <label className={`checkbox-campo ${className}`} htmlFor={checkboxId}>
      <span className="checkbox-campo__control">
        <input id={checkboxId} type="checkbox" {...props} />
      </span>
      <span className="checkbox-campo__contenido">
        <strong>{etiqueta}</strong>
        {ayuda ? <small>{ayuda}</small> : null}
      </span>
    </label>
  );
}
