'use client';

import type { SelectHTMLAttributes } from 'react';

interface SelectCampoProps extends SelectHTMLAttributes<HTMLSelectElement> {
  etiqueta: string;
  ayuda?: string;
  requerido?: boolean;
}

export function SelectCampo({
  etiqueta,
  ayuda,
  requerido,
  id,
  className = '',
  children,
  ...props
}: SelectCampoProps) {
  const selectId = id ?? props.name;
  const esRequerido = requerido ?? Boolean(props.required);

  return (
    <label className={`campo ${className}`} htmlFor={selectId}>
      <span className="campo__etiqueta">
        {etiqueta}
        <small>{esRequerido ? 'Obligatorio' : 'Opcional'}</small>
      </span>
      <select id={selectId} className="campo__control" {...props}>
        {children}
      </select>
      {ayuda ? <span className="campo__ayuda">{ayuda}</span> : null}
    </label>
  );
}
