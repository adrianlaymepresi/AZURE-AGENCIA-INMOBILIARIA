'use client';

import { useEffect, useState } from 'react';
import { Plus, RefreshCcw } from 'lucide-react';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioDireccion } from '@/src/components/formularios/FormularioDireccion';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaDirecciones } from '@/src/components/tablas/TablaDirecciones';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { formatearFechaDetalle } from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  actualizarDireccion,
  crearDireccion,
  listarDirecciones,
} from '@/src/services/direcciones.service';
import { MetadatosPaginacion } from '@/src/types/api.types';
import {
  ActualizarDireccionPayload,
  CrearDireccionPayload,
  Direccion,
} from '@/src/types/direcciones.types';

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

function formatearCoordenadas(direccion: Direccion) {
  return `${direccion.latitud_direccion.toFixed(8)} / ${direccion.longitud_direccion.toFixed(8)}`;
}

function construirNombreArchivo(direccion: Direccion) {
  const base = `${direccion.ciudad_direccion}-${direccion.calle_direccion}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `direccion-${base || 'registro'}`;
}

export default function DireccionesPage() {
  const [direcciones, setDirecciones] = useState<Direccion[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [direccionEdicion, setDireccionEdicion] = useState<Direccion | null>(
    null,
  );
  const [direccionDetalle, setDireccionDetalle] = useState<Direccion | null>(
    null,
  );
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('calle');
  const erroresFormulario = useErroresFormulario();

  async function cargarDirecciones(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarDirecciones({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
      });
      setDirecciones(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de direcciones',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearDireccionPayload) {
    try {
      await crearDireccion(datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      await cargarDirecciones(1);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear la direccion',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idDireccion: string,
    datos: ActualizarDireccionPayload,
  ) {
    try {
      await actualizarDireccion(idDireccion, datos);
      erroresFormulario.limpiar();
      setDireccionEdicion(null);
      setModalFormularioAbierto(false);
      await cargarDirecciones(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar la direccion',
      );
      throw errorDesconocido;
    }
  }

  useEffect(() => {
    let estaMontado = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarDirecciones({
          pagina: 1,
          limite: 10,
          campoBusqueda: 'calle',
        });

        if (estaMontado) {
          setDirecciones(respuesta.registros);
          setPaginacion(respuesta.paginacion);
          setError(null);
        }
      } catch (errorDesconocido) {
        if (estaMontado) {
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudo obtener la lista de direcciones',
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
      titulo="Direcciones"
      descripcion="Gestion de direcciones con busqueda, mapa interactivo, detalle y actualizacion."
      acciones={
        <>
          <Boton
            icono={<Plus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setDireccionEdicion(null);
              setModalFormularioAbierto(true);
            }}
            type="button"
          >
            Nueva direccion
          </Boton>
          <Boton
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => void cargarDirecciones(paginacion.pagina)}
            type="button"
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'calle', etiqueta: 'Calle' },
          { valor: 'zona', etiqueta: 'Zona' },
          { valor: 'ciudad', etiqueta: 'Ciudad' },
          { valor: 'departamento', etiqueta: 'Departamento' },
        ]}
        campoInicial="calle"
        placeholder="Buscar direccion"
        alBuscar={(valor, campo) => {
          setBusqueda(valor);
          setCampoBusqueda(campo);
          void cargarDirecciones(1, valor, campo);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('calle');
          void cargarDirecciones(1, '', 'calle');
        }}
      />
      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando direcciones" />
        ) : (
          <>
            <TablaDirecciones
              direcciones={direcciones}
              alVerDetalle={setDireccionDetalle}
              alEditar={(direccion) => {
                erroresFormulario.limpiar();
                setDireccionEdicion(direccion);
                setModalFormularioAbierto(true);
              }}
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarDirecciones(pagina, busqueda, campoBusqueda)
              }
            />
          </>
        )}
      </section>
      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={direccionEdicion ? 'Editar direccion' : 'Nueva direccion'}
        descripcion="Selecciona el punto en el mapa y confirma los datos que se almacenaran."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setDireccionEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioDireccion
          key={direccionEdicion?.id_direccion ?? 'nueva'}
          direccionEdicion={direccionEdicion}
          alCrear={manejarCrear}
          alActualizar={manejarActualizar}
          alCancelarEdicion={() => {
            erroresFormulario.limpiar();
            setDireccionEdicion(null);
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
        abierto={Boolean(direccionDetalle)}
        titulo={
          direccionDetalle
            ? `Direccion ${direccionDetalle.ciudad_direccion}`
            : 'Detalle direccion'
        }
        nombreArchivo={
          direccionDetalle
            ? construirNombreArchivo(direccionDetalle)
            : 'direccion'
        }
        secciones={
          direccionDetalle
            ? [
                {
                  titulo: 'Ubicacion principal',
                  items: [
                    {
                      etiqueta: 'Departamento',
                      valor: direccionDetalle.departamento_direccion,
                    },
                    {
                      etiqueta: 'Ciudad',
                      valor: direccionDetalle.ciudad_direccion,
                    },
                    {
                      etiqueta: 'Zona',
                      valor: direccionDetalle.zona_direccion ?? 'Sin dato',
                    },
                    {
                      etiqueta: 'Calle o referencia',
                      valor: direccionDetalle.calle_direccion,
                    },
                    {
                      etiqueta: 'Coordenadas',
                      valor: formatearCoordenadas(direccionDetalle),
                    },
                  ],
                },
                {
                  titulo: 'Auditoria',
                  items: [
                    {
                      etiqueta: 'Creado',
                      valor: formatearFechaDetalle(direccionDetalle.created_at),
                    },
                    {
                      etiqueta: 'Actualizado',
                      valor: formatearFechaDetalle(
                        direccionDetalle.updated_at,
                      ),
                    },
                  ],
                },
              ]
            : []
        }
        alCerrar={() => setDireccionDetalle(null)}
      />
    </ContenedorPagina>
  );
}
