'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Camera, Trash2, Upload, X } from 'lucide-react';
import { AvatarUsuario } from '@/src/components/comunes/AvatarUsuario';
import { Boton } from '@/src/components/comunes/Boton';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { formatearFechaHoraZonaHoraria } from '@/src/lib/utils/fechas';
import {
  LIMITE_IMAGEN_BYTES,
  LIMITE_IMAGEN_KB,
  TIPOS_IMAGEN_ACEPTADOS,
  formatearTamanoImagen,
} from '@/src/lib/utils/imagenes';
import { formatearRolPorSexo } from '@/src/lib/utils/roles';
import { ApiError } from '@/src/types/api.types';
import {
  ActualizarFotoPerfilPayload,
  SesionActiva,
} from '@/src/types/auth.types';

interface FormularioPerfilUsuarioProps {
  sesion: SesionActiva;
  cargando?: boolean;
  quitandoFoto?: boolean;
  alGuardar: (datos: ActualizarFotoPerfilPayload) => Promise<void>;
  alSolicitarEliminarFoto: () => void;
  alCancelar: () => void;
}

export function FormularioPerfilUsuario({
  sesion,
  cargando = false,
  quitandoFoto = false,
  alGuardar,
  alSolicitarEliminarFoto,
  alCancelar,
}: FormularioPerfilUsuarioProps) {
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(
    null,
  );
  const erroresLocales = useErroresFormulario();
  const tieneFotoRegistrada = Boolean(sesion.url_foto_usuario);
  const bloqueado = cargando || quitandoFoto;
  const rolVisible = formatearRolPorSexo(sesion.rol, sesion.sexo_empleado);

  const urlVistaPrevia = useMemo(() => {
    if (!archivoSeleccionado) {
      return null;
    }

    return URL.createObjectURL(archivoSeleccionado);
  }, [archivoSeleccionado]);

  useEffect(() => {
    return () => {
      if (urlVistaPrevia) {
        URL.revokeObjectURL(urlVistaPrevia);
      }
    };
  }, [urlVistaPrevia]);

  const resumenArchivo = useMemo(() => {
    if (archivoSeleccionado) {
      return `${archivoSeleccionado.name} - ${formatearTamanoImagen(
        archivoSeleccionado.size,
      )}`;
    }

    if (tieneFotoRegistrada) {
      return `Actual: ${formatearTamanoImagen(sesion.tamano_bytes_foto_usuario)}`;
    }

    return 'Aun no seleccionaste una imagen';
  }, [archivoSeleccionado, tieneFotoRegistrada, sesion.tamano_bytes_foto_usuario]);

  function mostrarErroresLocales(
    mensaje: string,
    errores: Array<{ campo: string; mensajes: string[] }>,
  ) {
    erroresLocales.mostrar(new ApiError(mensaje, 400, errores), mensaje);
  }

  function validarArchivo() {
    if (!archivoSeleccionado) {
      mostrarErroresLocales('Debes seleccionar una imagen', [
        {
          campo: 'archivo',
          mensajes: ['Debes seleccionar una imagen antes de continuar'],
        },
      ]);
      return false;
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

    await alGuardar({
      archivo: archivoSeleccionado as File,
    });
  }

  return (
    <>
      <form className="formulario perfil-modal" onSubmit={manejarEnvio}>
        <section className="formulario__bloque perfil-modal__resumen">
          <AvatarUsuario
            nombre={sesion.nombre_completo}
            url={urlVistaPrevia ?? sesion.url_foto_usuario}
            tamano={144}
          />
          <div className="perfil-modal__identidad">
            <span className="encabezado__eyebrow">Cuenta activa</span>
            <h4>{sesion.nombre_completo}</h4>
            <p>
              {rolVisible} / {sesion.nombre_usuario}
            </p>
            <div className="perfil-modal__meta">
              <span>CI {sesion.ci_empleado}</span>
              <span>{sesion.correo_electronico_empleado ?? 'Sin correo'}</span>
              <span>{sesion.telefono_empleado ?? 'Sin telefono'}</span>
            </div>
          </div>
        </section>

        <section className="formulario__bloque">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>Foto publica del usuario</h4>
              <p>
                Puedes registrar una foto nueva, reemplazar la existente o
                quitarla por completo. Solo se permiten imagenes de hasta{' '}
                {LIMITE_IMAGEN_KB} KB.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <Camera size={18} aria-hidden="true" />
            </span>
          </div>

          <label className="campo">
            <span className="campo__etiqueta">
              Archivo de imagen
              <small>Obligatorio para guardar</small>
            </span>
            <input
              className="campo__control campo__control--archivo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={bloqueado}
              onChange={(evento) =>
                setArchivoSeleccionado(evento.target.files?.[0] ?? null)
              }
            />
            <span className="campo__ayuda">
              JPG, PNG, WEBP o AVIF. Maximo {LIMITE_IMAGEN_KB} KB.
            </span>
          </label>

          <div className="selector-relacion__resumen">
            <strong>Estado actual</strong>
            <span>
              {tieneFotoRegistrada
                ? 'Ya tienes una foto registrada. Si subes otra, la actual se reemplazara automaticamente.'
                : 'Todavia no tienes una foto registrada. Se mostrara el avatar predeterminado hasta que subas una imagen.'}
            </span>
          </div>

          <div className="selector-relacion__resumen">
            <strong>Archivo seleccionado</strong>
            <span>{resumenArchivo}</span>
          </div>

          {tieneFotoRegistrada ? (
            <div className="perfil-modal__meta">
              <span>{formatearTamanoImagen(sesion.tamano_bytes_foto_usuario)}</span>
              <span>{sesion.tipo_mime_foto_usuario ?? 'Tipo no disponible'}</span>
              <span>
                Actualizada:{' '}
                {formatearFechaHoraZonaHoraria(
                  sesion.fecha_actualizacion_foto_usuario,
                )}
              </span>
            </div>
          ) : null}
        </section>

        <div className="formulario__acciones">
          <Boton
            type="submit"
            icono={<Upload size={18} />}
            cargando={cargando}
            disabled={!archivoSeleccionado || quitandoFoto}
          >
            {tieneFotoRegistrada ? 'Reemplazar foto' : 'Guardar foto'}
          </Boton>
          {archivoSeleccionado ? (
            <Boton
              type="button"
              variante="secundario"
              icono={<X size={18} />}
              disabled={bloqueado}
              onClick={() => setArchivoSeleccionado(null)}
            >
              Quitar seleccion
            </Boton>
          ) : null}
          {tieneFotoRegistrada ? (
            <Boton
              type="button"
              variante="peligro"
              icono={<Trash2 size={18} />}
              disabled={bloqueado}
              onClick={alSolicitarEliminarFoto}
            >
              Quitar foto
            </Boton>
          ) : null}
          <Boton
            type="button"
            variante="fantasma"
            disabled={bloqueado}
            onClick={alCancelar}
          >
            Cerrar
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
