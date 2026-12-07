'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioPropiedad } from '@/src/components/formularios/FormularioPropiedad';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaPropiedades } from '@/src/components/tablas/TablaPropiedades';
import { useConfiguracionSistema } from '@/src/context/ConfiguracionSistemaContext';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  formatearEstadoRegistro,
  formatearFechaDetalle,
  formatearFechaSimpleDetalle,
} from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { formatearMontoDual } from '@/src/lib/utils/monedas';
import {
  construirNombreArchivoPropiedad,
  construirResumenDireccion,
  construirResumenPropietario,
  construirResumenUsuario,
  formatearEstadoPropiedad,
  formatearTipoOperacionPropiedad,
  obtenerCaracteristicasDisponibles,
} from '@/src/lib/utils/propiedades';
import {
  actualizarDetallePropiedad,
  actualizarPropiedad,
  archivarPropiedad,
  crearDetallePropiedad,
  crearPropiedad,
  listarPropiedades,
  reactivarPropiedad,
} from '@/src/services/propiedades.service';
import {
  EstadoRegistro,
  MetadatosPaginacion,
} from '@/src/types/api.types';
import {
  ActualizarDetallePropiedadPayload,
  ActualizarPropiedadPayload,
  CrearDetallePropiedadPayload,
  CrearPropiedadPayload,
  Propiedad,
} from '@/src/types/propiedades.types';

type AccionConfirmacion = 'archivar' | 'reactivar';

interface ConfirmacionPendiente {
  accion: AccionConfirmacion;
  propiedad: Propiedad;
}

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

function construirSeccionesDetalle(
  propiedad: Propiedad,
  tipoCambioUsdBob: number,
) {
  const detalle = propiedad.detallepropiedad;
  const caracteristicas = obtenerCaracteristicasDisponibles(detalle);
  const itemsDetalle = [
    {
      etiqueta: 'Dormitorios',
      valor: detalle ? String(detalle.num_dormitorios) : 'Sin dato',
    },
    {
      etiqueta: 'Banos',
      valor: detalle ? String(detalle.num_banos) : 'Sin dato',
    },
    {
      etiqueta: 'Ambientes',
      valor: detalle ? String(detalle.num_ambientes) : 'Sin dato',
    },
    {
      etiqueta: 'Pisos',
      valor:
        detalle?.num_pisos !== null && detalle?.num_pisos !== undefined
          ? detalle.num_pisos === 0
            ? 'Planta baja'
            : String(detalle.num_pisos)
          : 'Sin dato',
    },
    {
      etiqueta: 'Piso interno',
      valor: detalle?.piso_propiedad ?? 'Sin dato',
    },
    {
      etiqueta: 'Unidad',
      valor: detalle?.numero_unidad_propiedad ?? 'Sin dato',
    },
    {
      etiqueta: 'Estacionamiento',
      valor: detalle
        ? detalle.capacidad_estacionamiento === 0
          ? 'No hay estacionamiento'
          : String(detalle.capacidad_estacionamiento)
        : 'Sin dato',
    },
    {
      etiqueta: 'Superficie construida',
      valor:
        detalle?.superficie_construida !== null &&
        detalle?.superficie_construida !== undefined
          ? `${detalle.superficie_construida} m2`
          : 'Sin dato',
    },
    {
      etiqueta: 'Antiguedad',
      valor:
        detalle?.antiguedad_anios !== null &&
        detalle?.antiguedad_anios !== undefined
          ? `${detalle.antiguedad_anios} anios`
          : 'Sin dato',
    },
    {
      etiqueta: 'Estado construccion',
      valor: detalle?.estado_construccion ?? 'Sin dato',
    },
  ];

  if (caracteristicas.length > 0) {
    itemsDetalle.push({
      etiqueta: 'Caracteristicas disponibles',
      valor: caracteristicas.join(', '),
    });
  }

  return [
    {
      titulo: 'Propiedad principal',
      items: [
        {
          etiqueta: 'Codigo publico',
          valor: propiedad.codigo_publico_propiedad,
        },
        {
          etiqueta: 'Codigo catastral',
          valor: propiedad.codigo_catastral_propiedad ?? 'Sin dato',
        },
        {
          etiqueta: 'Titulo',
          valor: propiedad.titulo_propiedad,
        },
        {
          etiqueta: 'Descripcion',
          valor: propiedad.descripcion_propiedad ?? 'Sin dato',
        },
        {
          etiqueta: 'Operacion',
          valor: formatearTipoOperacionPropiedad(
            propiedad.tipo_operacion_propiedad,
          ),
        },
        {
          etiqueta: 'Estado de la propiedad',
          valor: formatearEstadoPropiedad(propiedad.estado_propiedad),
        },
        {
          etiqueta: 'Precio publicado',
          valor: formatearMontoDual(
            propiedad.precio_publicado_propiedad,
            tipoCambioUsdBob,
          ),
        },
        {
          etiqueta: 'Superficie terreno',
          valor:
            propiedad.superficie_propiedad !== null
              ? `${propiedad.superficie_propiedad} m2`
              : 'Sin dato',
        },
        {
          etiqueta: 'Direccion',
          valor: construirResumenDireccion(propiedad.direccion),
        },
        {
          etiqueta: 'Propietario',
          valor: construirResumenPropietario(propiedad.propietario),
        },
        {
          etiqueta: 'Usuario captador',
          valor: construirResumenUsuario(propiedad.captador),
        },
        {
          etiqueta: 'Usuario colocador',
          valor: construirResumenUsuario(propiedad.colocador),
        },
        {
          etiqueta: 'Fecha captacion',
          valor: formatearFechaSimpleDetalle(
            propiedad.fecha_captacion_propiedad,
          ),
        },
        {
          etiqueta: 'Fecha publicacion',
          valor: formatearFechaSimpleDetalle(
            propiedad.fecha_publicacion_propiedad,
          ),
        },
        {
          etiqueta: 'Fecha cierre',
          valor: propiedad.fecha_cierre_propiedad
            ? formatearFechaSimpleDetalle(propiedad.fecha_cierre_propiedad)
            : 'Se asignara al finalizar el contrato',
        },
        {
          etiqueta: 'Porcentaje captacion',
          valor: `${propiedad.porcentaje_captacion_propiedad}%`,
        },
        {
          etiqueta: 'Porcentaje colocacion',
          valor: `${propiedad.porcentaje_colocacion_propiedad}%`,
        },
        {
          etiqueta: 'Porcentaje empresa',
          valor: `${propiedad.porcentaje_ganancia_empresa_propiedad}%`,
        },
      ],
    },
    {
      titulo: 'Detalle propiedad',
      items: itemsDetalle,
    },
    {
      titulo: 'Estado y auditoria',
      items: [
        {
          etiqueta: 'Registro activo',
          valor: formatearEstadoRegistro(propiedad.es_activo_propiedad),
        },
        {
          etiqueta: 'Creado',
          valor: formatearFechaDetalle(propiedad.created_at),
        },
        {
          etiqueta: 'Actualizado',
          valor: formatearFechaDetalle(propiedad.updated_at),
        },
        {
          etiqueta: 'Archivado',
          valor: formatearFechaDetalle(propiedad.deleted_at),
        },
      ],
    },
  ];
}

export default function PropiedadesPage() {
  const router = useRouter();
  const { tipoCambioUsdBob } = useConfiguracionSistema();
  const [propiedades, setPropiedades] = useState<Propiedad[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [propiedadEdicion, setPropiedadEdicion] = useState<Propiedad | null>(
    null,
  );
  const [propiedadDetalle, setPropiedadDetalle] = useState<Propiedad | null>(
    null,
  );
  const [confirmacion, setConfirmacion] =
    useState<ConfirmacionPendiente | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('codigo_publico');
  const [estadoRegistro, setEstadoRegistro] =
    useState<EstadoRegistro>('activos');
  const erroresFormulario = useErroresFormulario();

  async function cargarPropiedades(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
    estadoActual = estadoRegistro,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarPropiedades({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
        estadoRegistro: estadoActual,
      });
      setPropiedades(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de propiedades',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearPropiedadPayload) {
    try {
      const propiedad = await crearPropiedad(datos);
      erroresFormulario.limpiar();
      await cargarPropiedades(1);
      return propiedad;
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idPropiedad: string,
    datos: ActualizarPropiedadPayload,
  ) {
    try {
      const propiedad = await actualizarPropiedad(idPropiedad, datos);
      erroresFormulario.limpiar();
      await cargarPropiedades(paginacion.pagina);
      return propiedad;
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function manejarCrearDetalle(
    idPropiedad: string,
    datos: CrearDetallePropiedadPayload,
  ) {
    try {
      const propiedad = await crearDetallePropiedad(idPropiedad, datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      setPropiedadEdicion(null);
      await cargarPropiedades(paginacion.pagina);
      return propiedad;
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear el detalle de la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizarDetalle(
    idPropiedad: string,
    datos: ActualizarDetallePropiedadPayload,
  ) {
    try {
      const propiedad = await actualizarDetallePropiedad(idPropiedad, datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      setPropiedadEdicion(null);
      await cargarPropiedades(paginacion.pagina);
      return propiedad;
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el detalle de la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function confirmarAccion() {
    if (!confirmacion) {
      return;
    }

    setProcesando(true);

    try {
      if (confirmacion.accion === 'archivar') {
        await archivarPropiedad(confirmacion.propiedad.id_propiedad);
      }

      if (confirmacion.accion === 'reactivar') {
        await reactivarPropiedad(confirmacion.propiedad.id_propiedad);
      }

      setConfirmacion(null);
      await cargarPropiedades(paginacion.pagina);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(errorDesconocido, 'No se pudo completar la accion'),
      );
    } finally {
      setProcesando(false);
    }
  }

  useEffect(() => {
    let estaMontado = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarPropiedades({
          pagina: 1,
          limite: 10,
          campoBusqueda: 'codigo_publico',
          estadoRegistro: 'activos',
        });

        if (estaMontado) {
          setPropiedades(respuesta.registros);
          setPaginacion(respuesta.paginacion);
          setError(null);
        }
      } catch (errorDesconocido) {
        if (estaMontado) {
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudo obtener la lista de propiedades',
            ),
          );
        }
      } finally {
        if (estaMontado) {
          setCargando(false);
        }
      }
    }

    void cargarInicial();

    return () => {
      estaMontado = false;
    };
  }, []);

  return (
    <ContenedorPagina
      titulo="Propiedades"
      descripcion="Gestion de propiedades y su detalle, con relaciones guiadas, copia base y reactivacion."
      acciones={
        <>
          <Boton
            icono={<Plus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setPropiedadEdicion(null);
              setModalFormularioAbierto(true);
            }}
            type="button"
          >
            Nueva propiedad
          </Boton>
          <Boton
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => void cargarPropiedades(paginacion.pagina)}
            type="button"
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'codigo_publico', etiqueta: 'Codigo publico' },
          { valor: 'codigo_catastral', etiqueta: 'Codigo catastral' },
          { valor: 'titulo', etiqueta: 'Titulo' },
          { valor: 'operacion', etiqueta: 'Operacion' },
          { valor: 'estado', etiqueta: 'Estado propiedad' },
        ]}
        campoInicial="codigo_publico"
        estadoInicial="activos"
        mostrarFiltroEstado
        placeholder="Buscar propiedad"
        alBuscar={(valor, campo, estado) => {
          const estadoActual = estado ?? 'activos';
          setBusqueda(valor);
          setCampoBusqueda(campo);
          setEstadoRegistro(estadoActual);
          void cargarPropiedades(1, valor, campo, estadoActual);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('codigo_publico');
          setEstadoRegistro('activos');
          void cargarPropiedades(1, '', 'codigo_publico', 'activos');
        }}
      />
      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando propiedades" />
        ) : (
          <>
            <TablaPropiedades
              propiedades={propiedades}
              alVerDetalle={setPropiedadDetalle}
              alGestionarImagenes={(propiedad) =>
                router.push(`/propiedades/${propiedad.id_propiedad}/imagenes`)
              }
              alGestionarDocumentos={(propiedad) =>
                router.push(`/propiedades/${propiedad.id_propiedad}/documentos`)
              }
              alEditar={(propiedad) => {
                erroresFormulario.limpiar();
                setPropiedadEdicion(propiedad);
                setModalFormularioAbierto(true);
              }}
              alCambiarEstado={(propiedad) =>
                setConfirmacion({
                  accion: propiedad.es_activo_propiedad
                    ? 'archivar'
                    : 'reactivar',
                  propiedad,
                })
              }
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarPropiedades(
                  pagina,
                  busqueda,
                  campoBusqueda,
                  estadoRegistro,
                )
              }
            />
          </>
        )}
      </section>

      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={propiedadEdicion ? 'Editar propiedad' : 'Nueva propiedad'}
        descripcion="Primero guarda la propiedad principal y luego completa su detalle."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setPropiedadEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioPropiedad
          key={propiedadEdicion?.id_propiedad ?? 'nueva'}
          propiedadEdicion={propiedadEdicion}
          alCrear={manejarCrear}
          alActualizar={manejarActualizar}
          alCrearDetalle={manejarCrearDetalle}
          alActualizarDetalle={manejarActualizarDetalle}
          alCancelarEdicion={() => {
            erroresFormulario.limpiar();
            setPropiedadEdicion(null);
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
        abierto={Boolean(propiedadDetalle)}
        titulo={
          propiedadDetalle
            ? `Propiedad ${propiedadDetalle.codigo_publico_propiedad}`
            : 'Detalle propiedad'
        }
        nombreArchivo={
          propiedadDetalle
            ? construirNombreArchivoPropiedad(propiedadDetalle)
            : 'propiedad'
        }
        secciones={
          propiedadDetalle
            ? construirSeccionesDetalle(propiedadDetalle, tipoCambioUsdBob)
            : []
        }
        alCerrar={() => setPropiedadDetalle(null)}
      />

      <ModalConfirmacion
        abierto={Boolean(confirmacion)}
        titulo={
          confirmacion?.accion === 'archivar'
            ? 'Archivar propiedad'
            : 'Reactivar propiedad'
        }
        mensaje={
          confirmacion?.accion === 'archivar'
            ? 'Seguro que deseas archivar este registro? Dejara de estar disponible en las listas activas, pero se conservara el historial.'
            : 'Seguro que deseas reactivar este registro? Volvera a mostrarse en las listas activas.'
        }
        textoConfirmar={
          confirmacion?.accion === 'archivar' ? 'Archivar' : 'Reactivar'
        }
        variante="secundario"
        cargando={procesando}
        alCancelar={() => setConfirmacion(null)}
        alConfirmar={confirmarAccion}
      />
    </ContenedorPagina>
  );
}
