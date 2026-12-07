'use client';

import { FormEvent, useMemo, useState } from 'react';
import { ImagePlus, Pencil, Upload, X } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { TextareaCampo } from '@/src/components/comunes/TextareaCampo';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  LIMITE_IMAGEN_BYTES,
  LIMITE_IMAGEN_KB,
  TIPOS_IMAGEN_ACEPTADOS,
  formatearTamanoImagen,
  normalizarDescripcionImagen,
} from '@/src/lib/utils/imagenes-propiedad';
import { ApiError } from '@/src/types/api.types';
import {
  ActualizarImagenPropiedadPayload,
  CrearImagenPropiedadPayload,
  ImagenPropiedad,
} from '@/src/types/imagenes-propiedad.types';

interface FormularioImagenPropiedadProps {
  imagenEdicion?: ImagenPropiedad | null;
  alCrear: (datos: CrearImagenPropiedadPayload) => Promise<void>;
  alActualizar: (
    idImagen: string,
    datos: ActualizarImagenPropiedadPayload,
  ) => Promise<void>;
  alCancelar: () => void;
}

export function FormularioImagenPropiedad({
  imagenEdicion,
  alCrear,
  alActualizar,
  alCancelar,
}: FormularioImagenPropiedadProps) {
  const [descripcionImagen, setDescripcionImagen] = useState(
    imagenEdicion?.descripcion_imagen ?? '',
  );
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(
    null,
  );
  const [enviando, setEnviando] = useState(false);
  const erroresLocales = useErroresFormulario();
  const estaEditando = Boolean(imagenEdicion);

  const resumenArchivo = useMemo(() => {
    if (archivoSeleccionado) {
      return `${archivoSeleccionado.name} - ${formatearTamanoImagen(
        archivoSeleccionado.size,
      )}`;
    }

    if (imagenEdicion) {
      return `Actual: ${formatearTamanoImagen(imagenEdicion.tamano_bytes_imagen)}`;
    }

    return 'Aun no seleccionaste una imagen';
  }, [archivoSeleccionado, imagenEdicion]);

  function mostrarErroresLocales(
    mensaje: string,
    errores: Array<{ campo: string; mensajes: string[] }>,
  ) {
    erroresLocales.mostrar(new ApiError(mensaje, 400, errores), mensaje);
  }

  function validarArchivo() {
    if (!archivoSeleccionado && !estaEditando) {
      mostrarErroresLocales('Debes seleccionar una imagen', [
        {
          campo: 'archivo',
          mensajes: ['Debes seleccionar una imagen antes de continuar'],
        },
      ]);
      return false;
    }

    if (!archivoSeleccionado) {
      return true;
    }

    if (!TIPOS_IMAGEN_ACEPTADOS.includes(archivoSeleccionado.type)) {
      mostrarErroresLocales('El formato de la imagen no esta permitido', [
        {
          campo: 'archivo',
          mensajes: ['Solo se permiten imagenes JPG, PNG, WEBP o AVIF'],
        },
      ]);
      return false;
    }

    if (archivoSeleccionado.size > LIMITE_IMAGEN_BYTES) {
      mostrarErroresLocales('La imagen supera el limite permitido', [
        {
          campo: 'archivo',
          mensajes: [
            `La imagen supera el limite de ${LIMITE_IMAGEN_KB} KB permitido`,
          ],
        },
      ]);
      return false;
    }

    return true;
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!validarArchivo()) {
      return;
    }

    setEnviando(true);

    try {
      if (imagenEdicion) {
        await alActualizar(imagenEdicion.id_imagen, {
          descripcion_imagen: descripcionImagen || undefined,
          archivo: archivoSeleccionado,
        });
      } else if (archivoSeleccionado) {
        await alCrear({
          descripcion_imagen: descripcionImagen || undefined,
          archivo: archivoSeleccionado,
        });
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <form className="formulario" onSubmit={manejarEnvio}>
        <div className="formulario__bloque">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>{estaEditando ? 'Actualizar imagen' : 'Subir imagen'}</h4>
              <p>
                Usa imagenes livianas y claras. El limite maximo es de{' '}
                {LIMITE_IMAGEN_KB} KB por archivo.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <ImagePlus size={18} aria-hidden="true" />
            </span>
          </div>

          <label className="campo">
            <span className="campo__etiqueta">
              Archivo de imagen
              <small>{estaEditando ? 'Opcional' : 'Obligatorio'}</small>
            </span>
            <input
              className="campo__control campo__control--archivo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(evento) =>
                setArchivoSeleccionado(evento.target.files?.[0] ?? null)
              }
            />
            <span className="campo__ayuda">
              JPG, PNG, WEBP o AVIF. Maximo {LIMITE_IMAGEN_KB} KB.
            </span>
          </label>

          <div className="selector-relacion__resumen">
            <strong>Archivo seleccionado</strong>
            <span>{resumenArchivo}</span>
          </div>

          <TextareaCampo
            etiqueta="Descripcion de la imagen"
            ayuda="Opcional. Explica el contexto o lo mas relevante que muestra la imagen."
            value={descripcionImagen}
            maxLength={200}
            rows={4}
            placeholder="Fachada principal con ingreso independiente y buena iluminacion."
            onChange={(evento) =>
              setDescripcionImagen(
                normalizarDescripcionImagen(evento.target.value),
              )
            }
          />
        </div>

        <div className="formulario__acciones">
          <Boton
            type="submit"
            icono={estaEditando ? <Pencil size={18} /> : <Upload size={18} />}
            cargando={enviando}
          >
            {estaEditando ? 'Guardar imagen' : 'Subir imagen'}
          </Boton>
          <Boton
            type="button"
            variante="fantasma"
            icono={<X size={18} />}
            onClick={alCancelar}
          >
            Cancelar
          </Boton>
        </div>
      </form>

      <ModalErroresFormulario
        abierto={erroresLocales.abierto}
        mensaje={erroresLocales.mensaje}
        errores={erroresLocales.errores}
        alCerrar={erroresLocales.limpiar}
      />
    </>
  );
}
