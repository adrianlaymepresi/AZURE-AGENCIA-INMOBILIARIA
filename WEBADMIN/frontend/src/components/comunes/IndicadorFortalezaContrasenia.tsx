'use client';

import { Check, Circle } from 'lucide-react';
import { evaluarFortalezaContrasenia } from '@/src/lib/utils/contrasenias';

interface IndicadorFortalezaContraseniaProps {
  contrasenia: string;
}

export function IndicadorFortalezaContrasenia({
  contrasenia,
}: IndicadorFortalezaContraseniaProps) {
  const fortaleza = evaluarFortalezaContrasenia(contrasenia);

  return (
    <section
      className={`fortaleza-contrasenia fortaleza-contrasenia--${fortaleza.nivel}`}
      aria-live="polite"
    >
      <div className="fortaleza-contrasenia__cabecera">
        <strong>Fortaleza de la contraseña</strong>
        <span className="fortaleza-contrasenia__nivel">
          {fortaleza.etiqueta}
        </span>
      </div>
      <div
        className="fortaleza-contrasenia__barra"
        aria-label={`Nivel de seguridad: ${fortaleza.etiqueta}`}
        role="img"
      >
        {Array.from({ length: 4 }).map((_, indice) => (
          <span
            key={indice}
            className={`fortaleza-contrasenia__segmento ${
              indice < fortaleza.segmentosActivos
                ? 'fortaleza-contrasenia__segmento--activo'
                : ''
            }`}
          />
        ))}
      </div>
      <ul className="fortaleza-contrasenia__criterios">
        {fortaleza.criterios.map((criterio) => (
          <li
            className={
              criterio.cumplido
                ? 'fortaleza-contrasenia__criterio--cumplido'
                : undefined
            }
            key={criterio.id}
          >
            {criterio.cumplido ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Circle size={12} aria-hidden="true" />
            )}
            <span>{criterio.etiqueta}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
