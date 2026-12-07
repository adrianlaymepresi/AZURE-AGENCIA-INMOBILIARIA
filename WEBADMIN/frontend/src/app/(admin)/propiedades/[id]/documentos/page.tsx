'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, FileText, RefreshCcw } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioDocumentoPropiedad } from '@/src/components/formularios/FormularioDocumentoPropiedad';
import { GaleriaDocumentosPropiedad } from '@/src/components/galerias/GaleriaDocumentosPropiedad';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  formatearFechaDetalle,
  formatearFechaSimpleDetalle,
} from '@/src/lib/utils/detalle-registro';
import {
  construirNombreArchivoDocumento,
  formatearTamanoDocumento,
  formatearTipoDocumentoPropiedad,
  obtenerExtensionDocumento,
} from '@/src/lib/utils/documentos-propiedad';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  construirResumenDireccion,
  construirResumenPropietario,
} from '@/src/lib/utils/propiedades';
import {
  actualizarDocumentoPropiedad,
  crearDocumentoPropiedad,
  eliminarDocumentoPropiedad,
  listarDocumentosPropiedad,
  obtenerDescargaDocumentoPropiedad,
} from '@/src/services/documentos-propiedad.service';
import { obtenerPropiedad } from '@/src/services/propiedades.service';
import { MetadatosPaginacion } from '@/src/types/api.types';
import {
  ActualizarDocumentoPropiedadPayload,
  CrearDocumentoPropiedadPayload,
  DocumentoPropiedad,
} from '@/src/types/documentos-propiedad.types';
import { Propiedad } from '@/src/types/propiedades.types';

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 12,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

function construirSeccionesDetalleDocumento(
  propiedad: Propiedad,
  documento: DocumentoPropiedad,
) {
  return [
    {
      titulo: 'Propiedad vinculada',
      items: [
        {
          etiqueta: 'Codigo publico',
          valor: propiedad.codigo_publico_propiedad,
        },
        {
          etiqueta: 'Titulo',
          valor: propiedad.titulo_propiedad,
        },
        {
          etiqueta: 'Propietario',
          valor: construirResumenPropietario(propiedad.propietario),
        },
        {
          etiqueta: 'Direccion',
          valor: construirResumenDireccion(propiedad.direccion),
        },
      ],
    },
    {
      titulo: 'Documento',
      items: [
        {
          etiqueta: 'Nombre',
          valor: documento.nombre_archivo_original ?? 'Sin nombre',
        },
        {
          etiqueta: 'Tipo de documento',
          valor: formatearTipoDocumentoPropiedad(documento.tipo_documento),
        },
        {
          etiqueta: 'Observaciones',
          valor: documento.observaciones_documento ?? 'Sin observaciones',
        },
        {
          etiqueta: 'Peso',
          valor: formatearTamanoDocumento(documento.tamano_bytes_documento),
        },
        {
          etiqueta: 'Tipo MIME',
          valor: documento.tipo_mime_documento ?? 'Sin dato',
        },
        {
          etiqueta: 'Bucket',
          valor: documento.nombre_bucket,
        },
        {
          etiqueta: 'Ruta archivo',
          valor: documento.ruta_archivo_documento,
        },
        {
          etiqueta: 'Extension',
          valor: obtenerExtensionDocumento(
            documento.ruta_archivo_documento,
            documento.tipo_mime_documento,
          ),
        },
      ],
    },
    {
      titulo: 'Auditoria',
      items: [
        {
          etiqueta: 'Fecha subida',
          valor: formatearFechaDetalle(documento.fecha_subida_documento),
        },
        {
          etiqueta: 'Creado',
          valor: formatearFechaDetalle(documento.created_at),
        },
        {
          etiqueta: 'Actualizado',
          valor: formatearFechaDetalle(documento.updated_at),
        },
        {
          etiqueta: 'Fecha publicacion propiedad',
          valor: formatearFechaSimpleDetalle(
            propiedad.fecha_publicacion_propiedad,
          ),
        },
      ],
    },
  ];
}

function descargarArchivo(urlDescarga: string, nombreDescarga: string) {
  const enlace = document.createElement('a');
  enlace.href = urlDescarga;
  enlace.target = '_blank';
  enlace.rel = 'noreferrer';
  enlace.download = nombreDescarga;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
}

export default function DocumentosPropiedadPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const idPropiedad = Array.isArray(params.id) ? params.id[0] : params.id;
  const [propiedad, setPropiedad] = useState<Propiedad | null>(null);
  const [documentos, setDocumentos] = useState<DocumentoPropiedad[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('nombre');
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [idDocumentoDescargando, setIdDocumentoDescargando] = useState<
    string | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [documentoEdicion, setDocumentoEdicion] =
    useState<DocumentoPropiedad | null>(null);
  const [documentoDetalle, setDocumentoDetalle] =
    useState<DocumentoPropiedad | null>(null);
  const [documentoEliminar, setDocumentoEliminar] =
    useState<DocumentoPropiedad | null>(null);
  const erroresFormulario = useErroresFormulario();

  async function cargarDocumentos(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
  ) {
    if (!idPropiedad) {
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarDocumentosPropiedad(idPropiedad, {
        pagina,
        limite: 12,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
      });
      setDocumentos(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de documentos',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearDocumentoPropiedadPayload) {
    if (!idPropiedad) {
      return;
    }

    try {
      await crearDocumentoPropiedad(idPropiedad, datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      setDocumentoEdicion(null);
      await cargarDocumentos(1, busqueda, campoBusqueda);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo registrar el documento de la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idDocumento: string,
    datos: ActualizarDocumentoPropiedadPayload,
  ) {
    if (!idPropiedad) {
      return;
    }

    try {
      await actualizarDocumentoPropiedad(idPropiedad, idDocumento, datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      setDocumentoEdicion(null);
      await cargarDocumentos(paginacion.pagina, busqueda, campoBusqueda);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el documento de la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function manejarDescarga(documento: DocumentoPropiedad) {
    if (!idPropiedad) {
      return;
    }

    setIdDocumentoDescargando(documento.id_documento);

    try {
      const respuesta = await obtenerDescargaDocumentoPropiedad(
        idPropiedad,
        documento.id_documento,
      );
      descargarArchivo(respuesta.url_descarga, respuesta.nombre_descarga);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo descargar el documento seleccionado',
        ),
      );
    } finally {
      setIdDocumentoDescargando(null);
    }
  }

  async function confirmarEliminar() {
    if (!idPropiedad || !documentoEliminar) {
      return;
    }

    setProcesando(true);

    try {
      await eliminarDocumentoPropiedad(idPropiedad, documentoEliminar.id_documento);
      setDocumentoEliminar(null);
      await cargarDocumentos(paginacion.pagina, busqueda, campoBusqueda);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo eliminar el documento seleccionado',
        ),
      );
    } finally {
      setProcesando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      if (!idPropiedad) {
        return;
      }

      setCargando(true);
      setError(null);

      try {
        const [propiedadActual, respuestaDocumentos] = await Promise.all([
          obtenerPropiedad(idPropiedad),
          listarDocumentosPropiedad(idPropiedad, {
            pagina: 1,
            limite: 12,
            campoBusqueda: 'nombre',
          }),
        ]);

        if (!activo) {
          return;
        }

        setPropiedad(propiedadActual);
        setDocumentos(respuestaDocumentos.registros);
        setPaginacion(respuestaDocumentos.paginacion);
      } catch (errorDesconocido) {
        if (!activo) {
          return;
        }

        setError(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudo cargar la lista de documentos',
          ),
        );
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void cargarInicial();

    return () => {
      activo = false;
    };
  }, [idPropiedad]);

  return (
    <ContenedorPagina
      titulo={
        propiedad
          ? `Documentos de ${propiedad.codigo_publico_propiedad}`
          : 'Documentos de propiedad'
      }
      descripcion={
        propiedad
          ? `${propiedad.titulo_propiedad}. Aqui administras los archivos comerciales y legales vinculados a esta propiedad.`
          : 'Gestion de documentos vinculados a una propiedad.'
      }
      acciones={
        <>
          <Boton
            type="button"
            variante="fantasma"
            icono={<ArrowLeft size={17} />}
            onClick={() => router.push('/propiedades')}
          >
            Volver a propiedades
          </Boton>
          <Boton
            type="button"
            icono={<FileText size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setDocumentoEdicion(null);
              setModalFormularioAbierto(true);
            }}
          >
            Nuevo documento
          </Boton>
          <Boton
            type="button"
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => void cargarDocumentos(paginacion.pagina)}
          >
            Actualizar
          </Boton>
        </>
      }
    >
      {propiedad ? (
        <section className="panel-tabla">
          <div className="selector-relacion__resumen">
            <strong>{propiedad.codigo_publico_propiedad}</strong>
            <span>{propiedad.titulo_propiedad}</span>
            <span>{construirResumenPropietario(propiedad.propietario)}</span>
            <span>{construirResumenDireccion(propiedad.direccion)}</span>
          </div>
        </section>
      ) : null}

      <BarraBusqueda
        opciones={[
          { valor: 'nombre', etiqueta: 'Nombre' },
          { valor: 'tipo', etiqueta: 'Tipo documento' },
          { valor: 'observaciones', etiqueta: 'Observaciones' },
          { valor: 'peso', etiqueta: 'Peso en KB' },
        ]}
        campoInicial="nombre"
        placeholder="Buscar documento"
        alBuscar={(valor, campo) => {
          setBusqueda(valor);
          setCampoBusqueda(campo);
          void cargarDocumentos(1, valor, campo);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('nombre');
          void cargarDocumentos(1, '', 'nombre');
        }}
      />

      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando documentos de la propiedad" />
        ) : (
          <>
            <div className="mensaje-validacion">
              <strong>
                <FileText size={16} aria-hidden="true" /> Reglas de documentos
              </strong>
              <ul>
                <li>Solo se aceptan archivos PDF, Word y Excel.</li>
                <li>El peso maximo permitido por documento es de 5 MB.</li>
                <li>La descarga se realiza desde el registro exacto almacenado para esta propiedad.</li>
              </ul>
            </div>
            <GaleriaDocumentosPropiedad
              documentos={documentos}
              idDocumentoDescargando={idDocumentoDescargando}
              alVerDetalle={setDocumentoDetalle}
              alEditar={(documento) => {
                erroresFormulario.limpiar();
                setDocumentoEdicion(documento);
                setModalFormularioAbierto(true);
              }}
              alDescargar={(documento) => void manejarDescarga(documento)}
              alEliminar={setDocumentoEliminar}
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarDocumentos(pagina, busqueda, campoBusqueda)
              }
            />
          </>
        )}
      </section>

      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={documentoEdicion ? 'Editar documento' : 'Nuevo documento'}
        descripcion="Carga el archivo, define el nombre comercial del documento y agrega una observacion breve si hace falta."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setDocumentoEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioDocumentoPropiedad
          documentoEdicion={documentoEdicion}
          alCrear={async (datos) => {
            await manejarCrear(datos);
          }}
          alActualizar={async (idDocumento, datos) => {
            await manejarActualizar(idDocumento, datos);
          }}
          alCancelar={() => {
            erroresFormulario.limpiar();
            setDocumentoEdicion(null);
            setModalFormularioAbierto(false);
          }}
        />
      </ModalFormulario>

      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={erroresFormulario.limpiar}
      />

      <ModalDetalleRegistro
        abierto={Boolean(documentoDetalle && propiedad)}
        titulo={
          documentoDetalle && propiedad
            ? `Documento de ${propiedad.codigo_publico_propiedad}`
            : 'Detalle documento'
        }
        nombreArchivo={
          documentoDetalle && propiedad
            ? construirNombreArchivoDocumento(
                propiedad.codigo_publico_propiedad,
                documentoDetalle,
              )
            : 'documento-propiedad'
        }
        secciones={
          documentoDetalle && propiedad
            ? construirSeccionesDetalleDocumento(propiedad, documentoDetalle)
            : []
        }
        alCerrar={() => setDocumentoDetalle(null)}
      />

      <ModalConfirmacion
        abierto={Boolean(documentoEliminar)}
        titulo="Eliminar documento"
        mensaje="Seguro que deseas eliminar este registro de forma permanente? Esta accion no se puede deshacer y podrias perder informacion relacionada."
        textoConfirmar="Eliminar"
        variante="peligro"
        cargando={procesando}
        alCancelar={() => setDocumentoEliminar(null)}
        alConfirmar={() => void confirmarEliminar()}
      />
    </ContenedorPagina>
  );
}
