'use client';

import { useState } from 'react';
import { PropiedadPublicaDetalle } from '@/types/publico.types';

interface GaleriaPropiedadProps {
  imagenes: PropiedadPublicaDetalle['galeria'];
  titulo: string;
}

export function GaleriaPropiedad({
  imagenes,
  titulo,
}: GaleriaPropiedadProps) {
  const [indiceActivo, setIndiceActivo] = useState(0);
  const [expandida, setExpandida] = useState(false);

  if (imagenes.length === 0) {
    return (
      <div className="galeria-propiedad__placeholder">
        Imagenes disponibles pronto
      </div>
    );
  }

  const imagenActual = imagenes[indiceActivo] ?? imagenes[0];

  return (
    <>
      <div className="galeria-propiedad">
        <div className="galeria-propiedad__principal">
          <img
            alt={imagenActual.descripcion_imagen ?? titulo}
            src={imagenActual.url_imagen ?? ''}
          />

          <div className="galeria-propiedad__controles">
            <button
              className="boton boton--secundario"
              disabled={indiceActivo === 0}
              onClick={() => setIndiceActivo((actual) => Math.max(actual - 1, 0))}
              type="button"
            >
              Anterior
            </button>
            <button
              className="boton boton--terciario"
              onClick={() => setExpandida(true)}
              type="button"
            >
              Ampliar
            </button>
            <button
              className="boton boton--secundario"
              disabled={indiceActivo === imagenes.length - 1}
              onClick={() =>
                setIndiceActivo((actual) => Math.min(actual + 1, imagenes.length - 1))
              }
              type="button"
            >
              Siguiente
            </button>
          </div>
        </div>

        <div className="galeria-propiedad__miniaturas">
          {imagenes.map((imagen, indice) => (
            <button
              className={`galeria-propiedad__miniatura ${indice === indiceActivo ? 'galeria-propiedad__miniatura--activa' : ''}`}
              key={`${imagen.url_imagen}-${indice}`}
              onClick={() => setIndiceActivo(indice)}
              type="button"
            >
              <img
                alt={imagen.descripcion_imagen ?? `${titulo} ${indice + 1}`}
                src={imagen.url_imagen ?? ''}
              />
            </button>
          ))}
        </div>
      </div>

      {expandida ? (
        <div
          className="galeria-propiedad__modal"
          onClick={() => setExpandida(false)}
          role="presentation"
        >
          <button
            className="galeria-propiedad__cerrar"
            onClick={() => setExpandida(false)}
            type="button"
          >
            Cerrar
          </button>
          <img
            alt={imagenActual.descripcion_imagen ?? titulo}
            className="galeria-propiedad__modal-imagen"
            src={imagenActual.url_imagen ?? ''}
          />
        </div>
      ) : null}
    </>
  );
}
