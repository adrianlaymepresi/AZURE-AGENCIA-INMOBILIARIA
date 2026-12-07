'use client';

import { FormEvent, useEffect, useState } from 'react';
import { CalendarCheck2, Plus, RefreshCcw, Search, X } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioVisita } from '@/src/components/formularios/FormularioVisita';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaVisitas } from '@/src/components/tablas/TablaVisitas';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  formatearEstadoRegistro,
  formatearFechaDetalle,
} from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  AccionCitaRapida,
  construirDetallePropiedadVisita,
  construirNombreArchivoVisita,
  construirResumenAsesor,
  construirResumenCliente,
  formatearEstadoCita,
  formatearFechaHoraVisita,
  formatearRangoHorarioVisita,
  obtenerFechaHoyLaPaz,
  obtenerMensajeConfirmacionVisita,
  obtenerTextoConfirmarVisita,
  obtenerTituloConfirmacionVisita,
  obtenerVarianteConfirmacionVisita,
} from '@/src/lib/utils/visitas';
import {
  actualizarVisita,
  cancelarVisita,
  confirmarVisita,
  crearVisita,
  eliminarVisita,
  listarVisitas,
  marcarNoAsistioAsesorVisita,
  marcarNoAsistioClienteVisita,
  reactivarVisita,
  realizarVisita,
} from '@/src/services/visitas.service';
import { EstadoRegistro, MetadatosPaginacion } from '@/src/types/api.types';
import {
  ActualizarVisitaPayload,
  CrearVisitaPayload,
  Visita,
} from '@/src/types/visitas.types';

interface ConfirmacionPendiente {
  accion: AccionCitaRapida;
  visita: Visita;
}

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

function construirSeccionesDetalleVisita(visita: Visita) {
  return [
    {
      titulo: 'Agenda de la cita',
      items: [
        {
          etiqueta: 'Fecha inicio',
          valor: formatearFechaHoraVisita(visita.fecha_inicio_cita),
        },
        {
          etiqueta: 'Fecha fin',
          valor: formatearFechaHoraVisita(visita.fecha_fin_cita),
        },
        {
          etiqueta: 'Horario',
          valor: formatearRangoHorarioVisita(
            visita.fecha_inicio_cita,
            visita.fecha_fin_cita,
          ),
        },
        {
          etiqueta: 'Duracion',
          valor: `${visita.duracion_minutos_cita} minutos`,
        },
        {
          etiqueta: 'Lugar de encuentro',
          valor: visita.lugar_encuentro_cita ?? 'Sin dato',
        },
        {
          etiqueta: 'Estado',
          valor: formatearEstadoCita(visita.estado_cita),
        },
        {
          etiqueta: 'Nota de la cita',
          valor: visita.nota_cita ?? 'Sin dato',
        },
      ],
    },
    {
      titulo: 'Relaciones',
      items: [
        {
          etiqueta: 'Asesor',
          valor: construirResumenAsesor(visita.asesor),
        },
        {
          etiqueta: 'Cliente',
          valor: construirResumenCliente(visita.cliente, {
            clienteAnonimo: visita.id_cliente === null,
          }),
        },
        {
          etiqueta: 'Propiedad',
          valor: construirDetallePropiedadVisita(visita.propiedad),
        },
      ],
    },
    {
      titulo: 'Resultado y auditoria',
      items: [
        {
          etiqueta: 'Motivo cancelacion',
          valor: visita.motivo_cancelacion_cita ?? 'Sin dato',
        },
        {
          etiqueta: 'Observacion resultado',
          valor: visita.observacion_resultado_cita ?? 'Sin dato',
        },
        {
          etiqueta: 'Recordatorio',
          valor: `${visita.recordatorio_minutos_cita} minutos`,
        },
        {
          etiqueta: 'Registro activo',
          valor: formatearEstadoRegistro(visita.es_activo_cita),
        },
        {
          etiqueta: 'Creado',
          valor: formatearFechaDetalle(visita.created_at),
        },
        {
          etiqueta: 'Actualizado',
          valor: formatearFechaDetalle(visita.updated_at),
        },
      ],
    },
  ];
}

export default function VisitasPage() {
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [visitaEdicion, setVisitaEdicion] = useState<Visita | null>(null);
  const [visitaDetalle, setVisitaDetalle] = useState<Visita | null>(null);
  const [confirmacion, setConfirmacion] =
    useState<ConfirmacionPendiente | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState(obtenerFechaHoyLaPaz());
  const [campoBusqueda, setCampoBusqueda] = useState('fecha');
  const [estadoRegistro, setEstadoRegistro] =
    useState<EstadoRegistro>('activos');
  const erroresFormulario = useErroresFormulario();

  async function cargarVisitas(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
    estadoActual = estadoRegistro,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarVisitas({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
        estadoRegistro: estadoActual,
      });
      setVisitas(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de citas',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearVisitaPayload) {
    try {
      await crearVisita(datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      await cargarVisitas(1);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear la cita',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idCita: string,
    datos: ActualizarVisitaPayload,
  ) {
    try {
      await actualizarVisita(idCita, datos);
      erroresFormulario.limpiar();
      setVisitaEdicion(null);
      setModalFormularioAbierto(false);
      await cargarVisitas(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar la cita',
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
      if (confirmacion.accion === 'confirmar') {
        await confirmarVisita(confirmacion.visita.id_cita);
      }

      if (confirmacion.accion === 'cancelar') {
        await cancelarVisita(confirmacion.visita.id_cita);
      }

      if (confirmacion.accion === 'realizar') {
        await realizarVisita(confirmacion.visita.id_cita);
      }

      if (confirmacion.accion === 'no_asistio_cliente') {
        await marcarNoAsistioClienteVisita(confirmacion.visita.id_cita);
      }

      if (confirmacion.accion === 'no_asistio_asesor') {
        await marcarNoAsistioAsesorVisita(confirmacion.visita.id_cita);
      }

      if (confirmacion.accion === 'reactivar') {
        await reactivarVisita(confirmacion.visita.id_cita);
      }

      if (confirmacion.accion === 'eliminar') {
        await eliminarVisita(confirmacion.visita.id_cita);
      }

      setConfirmacion(null);
      await cargarVisitas(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo completar la accion sobre la cita',
      );
    } finally {
      setProcesando(false);
    }
  }

  useEffect(() => {
    let estaMontado = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarVisitas({
          pagina: 1,
          limite: 10,
          busqueda: obtenerFechaHoyLaPaz(),
          campoBusqueda: 'fecha',
          estadoRegistro: 'activos',
        });

        if (estaMontado) {
          setVisitas(respuesta.registros);
          setPaginacion(respuesta.paginacion);
          setError(null);
        }
      } catch (errorDesconocido) {
        if (estaMontado) {
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudo obtener la lista de citas',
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

  function manejarBuscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void cargarVisitas(1, busqueda, campoBusqueda, estadoRegistro);
  }

  function limpiarBusqueda() {
    const fechaHoy = obtenerFechaHoyLaPaz();
    setBusqueda(fechaHoy);
    setCampoBusqueda('fecha');
    setEstadoRegistro('activos');
    void cargarVisitas(1, fechaHoy, 'fecha', 'activos');
  }

  return (
    <ContenedorPagina
      titulo="Visitas"
      descripcion="Agenda de citas con clientes, filtrado por asesor, propiedad, cliente y fecha."
      acciones={
        <>
          <Boton
            icono={<Plus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setVisitaEdicion(null);
              setModalFormularioAbierto(true);
            }}
            type="button"
          >
            Nueva cita
          </Boton>
          <Boton
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() =>
              void cargarVisitas(paginacion.pagina, busqueda, campoBusqueda, estadoRegistro)
            }
            type="button"
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <form className="barra-busqueda" onSubmit={manejarBuscar}>
        {campoBusqueda === 'fecha' ? (
          <InputTexto
            etiqueta="Buscar"
            ayuda="Opcional. Selecciona una fecha especifica."
            type="date"
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
          />
        ) : (
          <InputTexto
            etiqueta="Buscar"
            ayuda="Opcional. Escribe el dato de la cita que deseas ubicar."
            value={busqueda}
            maxLength={80}
            placeholder="Ejemplo: 12345678"
            onChange={(evento) => setBusqueda(evento.target.value)}
          />
        )}
        <SelectCampo
          etiqueta="Filtrar por"
          ayuda="Obligatorio."
          value={campoBusqueda}
          required
          onChange={(evento) => {
            const nuevoCampo = evento.target.value;
            setCampoBusqueda(nuevoCampo);
            setBusqueda(nuevoCampo === 'fecha' ? obtenerFechaHoyLaPaz() : '');
          }}
        >
          <option value="fecha">Fecha</option>
          <option value="asesor_ci">Asesor CI</option>
          <option value="asesor_nombre">Asesor nombre</option>
          <option value="propiedad_codigo">Propiedad codigo</option>
          <option value="propiedad_titulo">Propiedad titulo</option>
          <option value="cliente_ci">Cliente CI</option>
          <option value="cliente_nombre">Cliente nombre</option>
        </SelectCampo>
        <SelectCampo
          etiqueta="Mostrar"
          ayuda="Obligatorio."
          value={estadoRegistro}
          required
          onChange={(evento) =>
            setEstadoRegistro(evento.target.value as EstadoRegistro)
          }
        >
          <option value="activos">Activos</option>
          <option value="archivados">Archivados</option>
          <option value="todos">Ambos</option>
        </SelectCampo>
        <div className="barra-busqueda__acciones">
          <Boton type="submit" icono={<Search size={17} />}>
            Buscar
          </Boton>
          <Boton
            type="button"
            variante="fantasma"
            icono={<X size={17} />}
            onClick={limpiarBusqueda}
          >
            Limpiar
          </Boton>
        </div>
      </form>

      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando agenda de visitas" />
        ) : (
          <>
            <div className="mensaje-validacion">
              <strong>
                <CalendarCheck2 size={16} aria-hidden="true" /> Reglas de la agenda
              </strong>
              <ul>
                <li>Las citas usan bloques de media hora con duraciones de 180, 210 o 240 minutos entre las 06:00 y las 22:00.</li>
                <li>La fecha y hora deben respetar una anticipacion minima de 24 horas respecto al momento actual en Bolivia.</li>
                <li>El asesor solo puede recibir propiedades disponibles donde sea captador o colocador.</li>
                <li>La visita puede registrarse con cliente real o como CLIENTE ANONIMO si aun no existe el dato.</li>
                <li>Antes de iniciar la cita puedes confirmarla, cancelarla o editarla.</li>
                <li>Cuando llega la hora programada solo puedes marcarla como realizada o registrar una inasistencia.</li>
              </ul>
            </div>
            <TablaVisitas
              visitas={visitas}
              alVerDetalle={setVisitaDetalle}
              alEditar={(visita) => {
                erroresFormulario.limpiar();
                setVisitaEdicion(visita);
                setModalFormularioAbierto(true);
              }}
              alConfirmar={(visita) =>
                setConfirmacion({
                  accion: 'confirmar',
                  visita,
                })
              }
              alCancelar={(visita) =>
                setConfirmacion({
                  accion: 'cancelar',
                  visita,
                })
              }
              alMarcarRealizada={(visita) =>
                setConfirmacion({
                  accion: 'realizar',
                  visita,
                })
              }
              alMarcarNoAsistioCliente={(visita) =>
                setConfirmacion({
                  accion: 'no_asistio_cliente',
                  visita,
                })
              }
              alMarcarNoAsistioAsesor={(visita) =>
                setConfirmacion({
                  accion: 'no_asistio_asesor',
                  visita,
                })
              }
              alReactivar={(visita) =>
                setConfirmacion({
                  accion: 'reactivar',
                  visita,
                })
              }
              alEliminar={(visita) =>
                setConfirmacion({
                  accion: 'eliminar',
                  visita,
                })
              }
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarVisitas(pagina, busqueda, campoBusqueda, estadoRegistro)
              }
            />
          </>
        )}
      </section>

      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={visitaEdicion ? 'Editar cita' : 'Nueva cita'}
        descripcion="Asigna asesor, una propiedad disponible y un cliente real o anonimo. Luego define fecha, duracion, horario disponible y estado."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setVisitaEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioVisita
          key={visitaEdicion?.id_cita ?? 'nueva'}
          visitaEdicion={visitaEdicion}
          alCrear={manejarCrear}
          alActualizar={manejarActualizar}
          alCancelarEdicion={() => {
            erroresFormulario.limpiar();
            setVisitaEdicion(null);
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
        abierto={Boolean(visitaDetalle)}
        titulo={
          visitaDetalle
            ? `Cita ${construirResumenCliente(visitaDetalle.cliente, {
                clienteAnonimo: visitaDetalle.id_cliente === null,
              })}`
            : 'Detalle cita'
        }
        nombreArchivo={visitaDetalle ? construirNombreArchivoVisita(visitaDetalle) : 'visita'}
        secciones={visitaDetalle ? construirSeccionesDetalleVisita(visitaDetalle) : []}
        alCerrar={() => setVisitaDetalle(null)}
      />

      <ModalConfirmacion
        abierto={Boolean(confirmacion)}
        titulo={obtenerTituloConfirmacionVisita(confirmacion?.accion)}
        mensaje={obtenerMensajeConfirmacionVisita(confirmacion?.accion)}
        textoConfirmar={obtenerTextoConfirmarVisita(confirmacion?.accion)}
        variante={obtenerVarianteConfirmacionVisita(confirmacion?.accion)}
        cargando={procesando}
        alCancelar={() => setConfirmacion(null)}
        alConfirmar={confirmarAccion}
      />
    </ContenedorPagina>
  );
}
