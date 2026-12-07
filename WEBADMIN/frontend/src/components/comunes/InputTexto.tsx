'use client';

import type { InputHTMLAttributes } from 'react';

interface InputTextoProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string;
  ayuda?: string;
  requerido?: boolean;
}

export function InputTexto({
  etiqueta,
  ayuda,
  requerido,
  id,
  className = '',
  ...props
}: InputTextoProps) {
  const inputId = id ?? props.name;
  const esRequerido = requerido ?? Boolean(props.required);

  return (
    <label className={`campo ${className}`} htmlFor={inputId}>
      <span className="campo__etiqueta">
        {etiqueta}
        <small>{esRequerido ? 'Obligatorio' : 'Opcional'}</small>
      </span>
      <input id={inputId} className="campo__control" {...props} />
      {ayuda ? <span className="campo__ayuda">{ayuda}</span> : null}
    </label>
  );
}
