/* eslint-disable @next/next/no-img-element */
'use client';

import { ChevronLeft, ChevronRight, Eye, ImageOff, Pencil, Star, Trash2 } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import {
  formatearTamanoImagen,
  obtenerPesoBusquedaKb,
} from '@/src/lib/utils/imagenes-propiedad';
import { ImagenPropiedad } from '@/src/types/imagenes-propiedad.types';

interface GaleriaImagenesPropiedadProps {
  imagenes: ImagenPropiedad[];
  alVerDetalle: (imagen: ImagenPropiedad) => void;
  alEditar: (imagen: ImagenPropiedad) => void;
  alEliminar: (imagen: ImagenPropiedad) => void;
  alMarcarPortada: (imagen: ImagenPropiedad) => void;
  alSolicitarReordenamiento: (datos: {
    idsNoPortada: string[];
    imagen: ImagenPropiedad;
    posicionActual: number;
    posicionNueva: number;
  }) => void;
}

function reordenarIds(
  ids: string[],
  idOrigen: string,
  idDestino: string,
) {
  const indiceOrigen = ids.indexOf(idOrigen);
  const indiceDestino = ids.indexOf(idDestino);

  if (indiceOrigen === -1 || indiceDestino === -1 || indiceOrigen === indiceDestino) {
    return ids;
  }

  const copia = [...ids];
  const [movido] = copia.splice(indiceOrigen, 1);
  copia.splice(indiceDestino, 0, movido);
  return copia;
}

export function GaleriaImagenesPropiedad({
  imagenes,
  alVerDetalle,
  alEditar,
  alEliminar,
  alMarcarPortada,
  alSolicitarReordenamiento,
}: GaleriaImagenesPropiedadProps) {
  const imagenesOrdenadas = [...imagenes].sort(
    (a, b) => a.orden_imagen - b.orden_imagen,
  );
  const imagenPortada = imagenesOrdenadas.find(
    (imagen) => imagen.es_portada_imagen,
  );
  const imagenesSecundarias = imagenesOrdenadas.filter(
    (imagen) => !imagen.es_portada_imagen,
  );

  function moverImagen(idImagen: string, direccion: 'antes' | 'despues') {
    const ids = imagenesSecundarias.map((imagen) => imagen.id_imagen);
    const indiceActual = ids.indexOf(idImagen);

    if (indiceActual === -1) {
      return;
    }

    const indiceDestino =
      direccion === 'antes' ? indiceActual - 1 : indiceActual + 1;

    if (indiceDestino < 0 || indiceDestino >= ids.length) {
      return;
    }

    const copia = [...ids];
    const [movido] = copia.splice(indiceActual, 1);
    copia.splice(indiceDestino, 0, movido);
    const imagenActual = imagenesSecundarias[indiceActual];
    const imagenDestino = imagenesSecundarias[indiceDestino];

    alSolicitarReordenamiento({
      idsNoPortada: copia,
      imagen: imagenActual,
      posicionActual: imagenActual.orden_imagen,
      posicionNueva: imagenDestino.orden_imagen,
    });
  }

  function manejarDrop(idOrigen: string, idDestino: string) {
    const idsActuales = imagenesSecundarias.map((imagen) => imagen.id_imagen);
    const idsReordenados = reordenarIds(idsActuales, idOrigen, idDestino);
    const imagenOrigen = imagenesSecundarias.find(
      (imagen) => imagen.id_imagen === idOrigen,
    );
    const imagenDestino = imagenesSecundarias.find(
      (imagen) => imagen.id_imagen === idDestino,
    );

    if (
      idsReordenados.join(',') !== idsActuales.join(',') &&
      imagenOrigen &&
      imagenDestino
    ) {
      alSolicitarReordenamiento({
        idsNoPortada: idsReordenados,
        imagen: imagenOrigen,
        posicionActual: imagenOrigen.orden_imagen,
        posicionNueva: imagenDestino.orden_imagen,
      });
    }
  }

  if (imagenesOrdenadas.length === 0) {
    return (
      <div className="tabla-vacia">
        <strong>No hay imagenes registradas</strong>
        <span>Sube la primera imagen para empezar la galeria de esta propiedad.</span>
      </div>
    );
  }

  return (
    <div className="galeria-propiedad">
      {imagenPortada ? (
        <article className="galeria-propiedad__portada">
          <div className="galeria-propiedad__media">
            {imagenPortada.url_imagen ? (
              <img
                alt={imagenPortada.descripcion_imagen ?? 'Imagen portada'}
                className="galeria-propiedad__imagen"
                src={imagenPortada.url_imagen}
              />
            ) : (
              <div className="galeria-propiedad__placeholder">
                <ImageOff size={24} aria-hidden="true" />
                <span>Sin vista previa</span>
              </div>
            )}
          </div>
          <div className="galeria-propiedad__contenido">
            <div className="galeria-propiedad__encabezado">
              <div>
                <span className="galeria-propiedad__insignia">
                  Portada principal
                </span>
                <h3>Orden 0</h3>
              </div>
              <button
                className="galeria-propiedad__estrella galeria-propiedad__estrella--activa"
                type="button"
                aria-label="Imagen portada"
              >
                <Star size={18} aria-hidden="true" />
              </button>
            </div>
            <p>{imagenPortada.descripcion_imagen ?? 'Sin descripcion'}</p>
            <div className="galeria-propiedad__meta">
              <span>{formatearTamanoImagen(imagenPortada.tamano_bytes_imagen)}</span>
              <span>{imagenPortada.tipo_mime_imagen ?? 'Sin tipo MIME'}</span>
              <span>{obtenerPesoBusquedaKb(imagenPortada.tamano_bytes_imagen)} KB</span>
            </div>
            <div className="tabla__acciones">
              <Boton
                type="button"
                variante="fantasma"
                icono={<Eye size={16} />}
                onClick={() => alVerDetalle(imagenPortada)}
              >
                Ver info
              </Boton>
              <Boton
                type="button"
                variante="secundario"
                icono={<Pencil size={16} />}
                onClick={() => alEditar(imagenPortada)}
              >
                Editar
              </Boton>
              <Boton
                type="button"
                variante="peligro"
                icono={<Trash2 size={16} />}
                onClick={() => alEliminar(imagenPortada)}
              >
                Eliminar
              </Boton>
            </div>
          </div>
        </article>
      ) : null}

      <div className="galeria-propiedad__grid">
        {imagenesSecundarias.map((imagen, indice) => (
          <article
            key={imagen.id_imagen}
            className="galeria-card"
            draggable
            onDragStart={(evento) => {
              evento.dataTransfer.setData('text/plain', imagen.id_imagen);
              evento.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(evento) => {
              evento.preventDefault();
              evento.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(evento) => {
              evento.preventDefault();
              manejarDrop(
                evento.dataTransfer.getData('text/plain'),
                imagen.id_imagen,
              );
            }}
          >
            <div className="galeria-card__media">
              {imagen.url_imagen ? (
                <img
                  alt={imagen.descripcion_imagen ?? 'Imagen de propiedad'}
                  className="galeria-card__imagen"
                  src={imagen.url_imagen}
                />
              ) : (
                <div className="galeria-propiedad__placeholder">
                  <ImageOff size={22} aria-hidden="true" />
                  <span>Sin vista previa</span>
                </div>
              )}
              <button
                className="galeria-propiedad__estrella"
                type="button"
                onClick={() => alMarcarPortada(imagen)}
                aria-label="Marcar como portada"
              >
                <Star size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="galeria-card__contenido">
              <div className="galeria-card__cabecera">
                <strong>Orden {imagen.orden_imagen}</strong>
                <span>{formatearTamanoImagen(imagen.tamano_bytes_imagen)}</span>
              </div>
              <p>{imagen.descripcion_imagen ?? 'Sin descripcion'}</p>
              <div className="galeria-card__meta">
                <span>{imagen.tipo_mime_imagen ?? 'Sin tipo MIME'}</span>
                <span>{obtenerPesoBusquedaKb(imagen.tamano_bytes_imagen)} KB</span>
              </div>
              <div className="tabla__acciones">
                <Boton
                  type="button"
                  variante="fantasma"
                  icono={<Eye size={16} />}
                  onClick={() => alVerDetalle(imagen)}
                >
                  Ver info
                </Boton>
                <Boton
                  type="button"
                  variante="secundario"
                  icono={<Pencil size={16} />}
                  onClick={() => alEditar(imagen)}
                >
                  Editar
                </Boton>
                <Boton
                  type="button"
                  variante="peligro"
                  icono={<Trash2 size={16} />}
                  onClick={() => alEliminar(imagen)}
                >
                  Eliminar
                </Boton>
              </div>
              <div className="tabla__acciones">
                <Boton
                  type="button"
                  variante="fantasma"
                  icono={<ChevronLeft size={16} />}
                  disabled={indice === 0}
                  onClick={() => moverImagen(imagen.id_imagen, 'antes')}
                >
                  Subir
                </Boton>
                <Boton
                  type="button"
                  variante="fantasma"
                  icono={<ChevronRight size={16} />}
                  disabled={indice === imagenesSecundarias.length - 1}
                  onClick={() => moverImagen(imagen.id_imagen, 'despues')}
                >
                  Bajar
                </Boton>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
