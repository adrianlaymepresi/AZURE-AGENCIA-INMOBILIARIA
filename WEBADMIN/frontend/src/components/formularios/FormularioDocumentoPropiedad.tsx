'use client';

import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { FileText, Pencil, Upload, X } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { TextareaCampo } from '@/src/components/comunes/TextareaCampo';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  LIMITE_DOCUMENTO_BYTES,
  LIMITE_DOCUMENTO_MB,
  TIPOS_DOCUMENTO_ACEPTADOS,
  formatearTamanoDocumento,
  normalizarNombreDocumento,
  normalizarObservacionesDocumento,
  obtenerNombreBaseDocumento,
} from '@/src/lib/utils/documentos-propiedad';
import { ApiError } from '@/src/types/api.types';
import {
  ActualizarDocumentoPropiedadPayload,
  CrearDocumentoPropiedadPayload,
  DocumentoPropiedad,
  TipoDocumentoPropiedad,
} from '@/src/types/documentos-propiedad.types';

interface FormularioDocumentoPropiedadProps {
  documentoEdicion?: DocumentoPropiedad | null;
  alCrear: (datos: CrearDocumentoPropiedadPayload) => Promise<void>;
  alActualizar: (
    idDocumento: string,
    datos: ActualizarDocumentoPropiedadPayload,
  ) => Promise<void>;
  alCancelar: () => void;
}

const OPCIONES_TIPO_DOCUMENTO: Array<{
  valor: TipoDocumentoPropiedad;
  etiqueta: string;
}> = [
  { valor: 'exclusividad', etiqueta: 'Exclusividad' },
  { valor: 'contrato', etiqueta: 'Contrato' },
  { valor: 'titulo', etiqueta: 'Titulo' },
  { valor: 'plano', etiqueta: 'Plano' },
  { valor: 'otro', etiqueta: 'Otro' },
];

export function FormularioDocumentoPropiedad({
  documentoEdicion,
  alCrear,
  alActualizar,
  alCancelar,
}: FormularioDocumentoPropiedadProps) {
  const [nombreDocumento, setNombreDocumento] = useState(
    documentoEdicion?.nombre_archivo_original ?? '',
  );
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumentoPropiedad>(
    documentoEdicion?.tipo_documento ?? 'contrato',
  );
  const [observacionesDocumento, setObservacionesDocumento] = useState(
    documentoEdicion?.observaciones_documento ?? '',
  );
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(
    null,
  );
  const [enviando, setEnviando] = useState(false);
  const erroresLocales = useErroresFormulario();
  const estaEditando = Boolean(documentoEdicion);

  const resumenArchivo = useMemo(() => {
    if (archivoSeleccionado) {
      return `${archivoSeleccionado.name} - ${formatearTamanoDocumento(
        archivoSeleccionado.size,
      )}`;
    }

    if (documentoEdicion) {
      return `Actual: ${formatearTamanoDocumento(
        documentoEdicion.tamano_bytes_documento,
      )}`;
    }

    return 'Aun no seleccionaste un documento';
  }, [archivoSeleccionado, documentoEdicion]);

  function mostrarErroresLocales(
    mensaje: string,
    errores: Array<{ campo: string; mensajes: string[] }>,
  ) {
    erroresLocales.mostrar(new ApiError(mensaje, 400, errores), mensaje);
  }

  function manejarCambioArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0] ?? null;
    setArchivoSeleccionado(archivo);

    if (!archivo) {
      return;
    }

    if (!nombreDocumento.trim()) {
      setNombreDocumento(normalizarNombreDocumento(obtenerNombreBaseDocumento(archivo.name)));
    }
  }

  function validarFormulario() {
    if (!archivoSeleccionado && !estaEditando) {
      mostrarErroresLocales('Debes seleccionar un documento', [
        {
          campo: 'archivo',
          mensajes: ['Debes seleccionar un documento antes de continuar'],
        },
      ]);
      return false;
    }

    if (archivoSeleccionado) {
      if (!TIPOS_DOCUMENTO_ACEPTADOS.includes(archivoSeleccionado.type)) {
        mostrarErroresLocales('El formato del documento no esta permitido', [
          {
            campo: 'archivo',
            mensajes: ['Solo se permiten archivos PDF, DOC, DOCX, XLS o XLSX'],
          },
        ]);
        return false;
      }

      if (archivoSeleccionado.size > LIMITE_DOCUMENTO_BYTES) {
        mostrarErroresLocales('El documento supera el limite permitido', [
          {
            campo: 'archivo',
            mensajes: [
              `El documento supera el limite de ${LIMITE_DOCUMENTO_MB} MB permitido`,
            ],
          },
        ]);
        return false;
      }
    }

    if (!nombreDocumento.trim()) {
      mostrarErroresLocales('Debes asignar un nombre al documento', [
        {
          campo: 'nombre_archivo_original',
          mensajes: ['Debes indicar el nombre con el que se guardara el documento'],
        },
      ]);
      return false;
    }

    return true;
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!validarFormulario()) {
      return;
    }

    setEnviando(true);

    try {
      if (documentoEdicion) {
        await alActualizar(documentoEdicion.id_documento, {
          nombre_archivo_original: nombreDocumento.trim(),
          tipo_documento: tipoDocumento,
          observaciones_documento: observacionesDocumento || undefined,
          archivo: archivoSeleccionado,
        });
      } else if (archivoSeleccionado) {
        await alCrear({
          nombre_archivo_original: nombreDocumento.trim(),
          tipo_documento: tipoDocumento,
          observaciones_documento: observacionesDocumento || undefined,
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
              <h4>{estaEditando ? 'Actualizar documento' : 'Subir documento'}</h4>
              <p>
                Solo se permiten archivos PDF, Word y Excel. El limite maximo es de{' '}
                {LIMITE_DOCUMENTO_MB} MB por documento.
              </p>
            </div>
            <span className="formulario__bloque-icono">
              <FileText size={18} aria-hidden="true" />
            </span>
          </div>

          <label className="campo">
            <span className="campo__etiqueta">
              Archivo del documento
              <small>{estaEditando ? 'Opcional' : 'Obligatorio'}</small>
            </span>
            <input
              className="campo__control campo__control--archivo"
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={manejarCambioArchivo}
            />
            <span className="campo__ayuda">
              PDF, DOC, DOCX, XLS o XLSX. Maximo {LIMITE_DOCUMENTO_MB} MB.
            </span>
          </label>

          <div className="selector-relacion__resumen">
            <strong>Archivo seleccionado</strong>
            <span>{resumenArchivo}</span>
          </div>

          <InputTexto
            etiqueta="Nombre del documento"
            ayuda="Obligatorio. Ejemplo: Contrato de alquiler mayo 2026"
            placeholder="Contrato de alquiler mayo 2026"
            maxLength={255}
            required
            value={nombreDocumento}
            onChange={(evento) =>
              setNombreDocumento(normalizarNombreDocumento(evento.target.value))
            }
          />

          <SelectCampo
            etiqueta="Tipo de documento"
            ayuda="Obligatorio. Selecciona la categoria comercial del documento."
            required
            value={tipoDocumento}
            onChange={(evento) =>
              setTipoDocumento(evento.target.value as TipoDocumentoPropiedad)
            }
          >
            {OPCIONES_TIPO_DOCUMENTO.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </SelectCampo>

          <TextareaCampo
            etiqueta="Observaciones del documento"
            ayuda="Opcional. Ejemplo: Version firmada por el propietario y la inmobiliaria."
            value={observacionesDocumento}
            maxLength={400}
            rows={4}
            placeholder="Version firmada por el propietario y la inmobiliaria."
            onChange={(evento) =>
              setObservacionesDocumento(
                normalizarObservacionesDocumento(evento.target.value),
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
            {estaEditando ? 'Guardar documento' : 'Subir documento'}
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
