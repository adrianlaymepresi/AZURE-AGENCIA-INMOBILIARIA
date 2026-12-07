'use client';

import type { TextareaHTMLAttributes } from 'react';

interface TextareaCampoProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  etiqueta: string;
  ayuda?: string;
  requerido?: boolean;
}

export function TextareaCampo({
  etiqueta,
  ayuda,
  requerido,
  id,
  className = '',
  ...props
}: TextareaCampoProps) {
  const textareaId = id ?? props.name;
  const esRequerido = requerido ?? Boolean(props.required);

  return (
    <label className={`campo ${className}`} htmlFor={textareaId}>
      <span className="campo__etiqueta">
        {etiqueta}
        <small>{esRequerido ? 'Obligatorio' : 'Opcional'}</small>
      </span>
      <textarea id={textareaId} className="campo__control campo__control--textarea" {...props} />
      {ayuda ? <span className="campo__ayuda">{ayuda}</span> : null}
    </label>
  );
}
