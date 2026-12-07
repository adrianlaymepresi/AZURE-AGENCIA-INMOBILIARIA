'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  RefreshCcw,
  Sparkles,
  UserRoundCheck,
  UserX,
  WandSparkles,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalAviso } from '@/src/components/modales/ModalAviso';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { formatearFechaSimpleZonaHoraria } from '@/src/lib/utils/fechas';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  AccionCitaRapida,
  construirResumenCliente,
  construirResumenPropiedadVisita,
  formatearEstadoCita,
  formatearRangoHorarioVisita,
  obtenerClaseEstadoCita,
  obtenerMensajeConfirmacionVisita,
  obtenerTextoConfirmarVisita,
  obtenerTituloConfirmacionVisita,
  obtenerVarianteConfirmacionVisita,
  ordenarVisitasPorInicio,
  puedeConfirmarVisita,
  puedeMarcarNoAsistioAsesorVisita,
  puedeMarcarNoAsistioClienteVisita,
  puedeMarcarRealizadaVisita,
  requiereCierreVisita,
} from '@/src/lib/utils/visitas';
import {
  confirmarVisita,
  marcarConfirmadasVencidasComoNoAsistioAsesor,
  marcarNoAsistioAsesorVisita,
  marcarNoAsistioClienteVisita,
  obtenerResumenDashboardVisitas,
  realizarVisita,
} from '@/src/services/visitas.service';
import {
  ResumenDashboardVisitas,
  Visita,
} from '@/src/types/visitas.types';

type AccionDashboard = Extract<
  AccionCitaRapida,
  'confirmar' | 'realizar' | 'no_asistio_cliente' | 'no_asistio_asesor'
>;

interface ConfirmacionPendiente {
  accion: AccionDashboard;
  visita: Visita;
}

interface GrupoAgendaAsesor {
  clave: string;
  nombre: string;
  descripcion: string;
  visitas: Visita[];
  totalAbiertas: number;
  totalCerradas: number;
}

function obtenerNombreAsesor(asesor?: Visita['asesor'] | null) {
  if (!asesor) {
    return 'Asesor no identificado';
  }

  if (asesor.empleado) {
    return `${asesor.empleado.nombres_completo_empleado} ${asesor.empleado.apellidos_completo_empleado}`.trim();
  }

  return asesor.nombre_usuario;
}

function obtenerDescripcionAsesor(asesor?: Visita['asesor'] | null) {
  if (!asesor) {
    return 'Sin datos del asesor';
  }

  const segmentos = [
    asesor.empleado?.ci_empleado ? `CI ${asesor.empleado.ci_empleado}` : '',
    asesor.nombre_usuario,
  ].filter(Boolean);

  return segmentos.join(' / ');
}

function agruparAgendaPorAsesor(visitas: Visita[]) {
  const mapa = new Map<string, GrupoAgendaAsesor>();

  for (const visita of ordenarVisitasPorInicio(visitas)) {
    const clave = visita.asesor?.id_usuario ?? visita.id_usuario_asesor;
    const grupoActual = mapa.get(clave);

    if (!grupoActual) {
      mapa.set(clave, {
        clave,
        nombre: obtenerNombreAsesor(visita.asesor),
        descripcion: obtenerDescripcionAsesor(visita.asesor),
        visitas: [visita],
        totalAbiertas:
          visita.es_activo_cita &&
          ['pendiente', 'confirmada'].includes(visita.estado_cita)
            ? 1
            : 0,
        totalCerradas:
          !visita.es_activo_cita ||
          ['realizada', 'cancelada', 'no_asistio_cliente', 'no_asistio_asesor'].includes(
            visita.estado_cita,
          )
            ? 1
            : 0,
      });
      continue;
    }

    grupoActual.visitas.push(visita);

    if (
      visita.es_activo_cita &&
      ['pendiente', 'confirmada'].includes(visita.estado_cita)
    ) {
      grupoActual.totalAbiertas += 1;
    }

    if (
      !visita.es_activo_cita ||
      ['realizada', 'cancelada', 'no_asistio_cliente', 'no_asistio_asesor'].includes(
        visita.estado_cita,
      )
    ) {
      grupoActual.totalCerradas += 1;
    }
  }

  return Array.from(mapa.values()).sort((grupoActual, grupoSiguiente) => {
    const primeraActual = grupoActual.visitas[0]?.fecha_inicio_cita ?? '';
    const primeraSiguiente = grupoSiguiente.visitas[0]?.fecha_inicio_cita ?? '';
    return (
      new Date(primeraActual).getTime() - new Date(primeraSiguiente).getTime()
    );
  });
}

function construirMensajeAyudaMasiva(totalCitasActualizadas: number) {
  if (totalCitasActualizadas === 0) {
    return 'No habia citas confirmadas vencidas pendientes de actualizar.';
  }

  if (totalCitasActualizadas === 1) {
    return 'Se actualizo 1 cita confirmada vencida como no asistio asesor.';
  }

  return `Se actualizaron ${totalCitasActualizadas} citas confirmadas vencidas como no asistio asesor.`;
}

export function DashboardPageClient() {
  const [resumen, setResumen] = useState<ResumenDashboardVisitas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalAyudaAbierto, setModalAyudaAbierto] = useState(false);
  const [confirmacion, setConfirmacion] =
    useState<ConfirmacionPendiente | null>(null);
  const [confirmacionMasivaAbierta, setConfirmacionMasivaAbierta] =
    useState(false);
  const [procesandoAccion, setProcesandoAccion] = useState(false);
  const [procesandoAyudaMasiva, setProcesandoAyudaMasiva] = useState(false);
  const [mensajeAyudaMasiva, setMensajeAyudaMasiva] = useState<string | null>(
    null,
  );
  const erroresFormulario = useErroresFormulario();

  async function cargarDashboard(mostrarCarga = true) {
    if (mostrarCarga) {
      setCargando(true);
    }

    setError(null);

    try {
      const respuesta = await obtenerResumenDashboardVisitas();
      setResumen(respuesta);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener el dashboard operativo de visitas',
        ),
      );
    } finally {
      if (mostrarCarga) {
        setCargando(false);
      }
    }
  }

  async function confirmarAccionVisita() {
    if (!confirmacion) {
      return;
    }

    setProcesandoAccion(true);

    try {
      if (confirmacion.accion === 'confirmar') {
        await confirmarVisita(confirmacion.visita.id_cita);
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

      setConfirmacion(null);
      await cargarDashboard(false);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo completar la accion sobre la cita',
      );
    } finally {
      setProcesandoAccion(false);
    }
  }

  async function ejecutarAyudaMasiva() {
    setProcesandoAyudaMasiva(true);

    try {
      const respuesta = await marcarConfirmadasVencidasComoNoAsistioAsesor();
      setConfirmacionMasivaAbierta(false);
      setModalAyudaAbierto(false);
      setMensajeAyudaMasiva(
        construirMensajeAyudaMasiva(respuesta.total_citas_actualizadas),
      );
      await cargarDashboard(false);
    } catch (errorDesconocido) {
      setConfirmacionMasivaAbierta(false);
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo aplicar la ayuda operativa del dashboard',
      );
    } finally {
      setProcesandoAyudaMasiva(false);
    }
  }

  useEffect(() => {
    let estaMontado = true;

    async function cargarInicial() {
      setCargando(true);
      setError(null);

      try {
        const respuesta = await obtenerResumenDashboardVisitas();

        if (estaMontado) {
          setResumen(respuesta);
        }
      } catch (errorDesconocido) {
        if (estaMontado) {
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudo obtener el dashboard operativo de visitas',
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

  const visitasHoy = useMemo(
    () => ordenarVisitasPorInicio(resumen?.visitas_hoy ?? []),
    [resumen],
  );

  const citasConfirmadasVencidas = useMemo(
    () => ordenarVisitasPorInicio(resumen?.citas_confirmadas_vencidas ?? []),
    [resumen],
  );

  const gruposAgenda = useMemo(
    () => agruparAgendaPorAsesor(visitasHoy),
    [visitasHoy],
  );

  const visitasAbiertasHoy = useMemo(
    () =>
      visitasHoy.filter(
        (visita) =>
          visita.es_activo_cita &&
          ['pendiente', 'confirmada'].includes(visita.estado_cita),
      ),
    [visitasHoy],
  );

  const visitasRequierenCierreHoy = useMemo(
    () => visitasAbiertasHoy.filter((visita) => requiereCierreVisita(visita)),
    [visitasAbiertasHoy],
  );

  const proximasVisitasHoy = useMemo(
    () =>
      visitasAbiertasHoy.filter(
        (visita) => !requiereCierreVisita(visita),
      ),
    [visitasAbiertasHoy],
  );

  const totalCerradasHoy = useMemo(
    () =>
      visitasHoy.filter(
        (visita) =>
          !visita.es_activo_cita ||
          ['realizada', 'cancelada', 'no_asistio_cliente', 'no_asistio_asesor'].includes(
            visita.estado_cita,
          ),
      ).length,
    [visitasHoy],
  );

  return (
    <ContenedorPagina
      titulo="Dashboard"
      descripcion="Control operativo de las visitas del dia, con apoyo para cierre y seguimiento comercial."
      acciones={
        <>
          <Boton
            type="button"
            variante="secundario"
            icono={<WandSparkles size={17} />}
            onClick={() => setModalAyudaAbierto(true)}
          >
            Ayuda operativa
          </Boton>
          <Boton
            type="button"
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => void cargarDashboard()}
          >
            Actualizar
          </Boton>
          <Link className="enlace-accion" href="/visitas">
            <span>Ir a visitas</span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </>
      }
    >
      {error ? <MensajeError mensaje={error} /> : null}

      {cargando ? (
        <SpinnerCarga texto="Cargando dashboard operativo" />
      ) : (
        <>
          <section className="dashboard-operativo">
            <article className="dashboard-operativo__hero">
              <span className="panel-informativo__eyebrow">
                Agenda del dia
              </span>
              <h3>
                {formatearFechaSimpleZonaHoraria(resumen?.fecha_operativa ?? null)}
              </h3>
              <p>
                Aqui ves todas las visitas programadas para hoy entre las 00:00
                y las 23:59 de Bolivia. El panel resalta las que todavia deben
                atenderse y las que ya debieron cerrarse para que no queden en
                estado abierto.
              </p>
              <div className="dashboard-operativo__hero-meta">
                <span>{visitasHoy.length} visitas hoy</span>
                <span>{gruposAgenda.length} asesores con agenda</span>
                <span>{visitasRequierenCierreHoy.length} requieren cierre</span>
              </div>
            </article>

            <article className="dashboard-ayuda-card">
              <span className="panel-informativo__eyebrow">
                Ayuda de cierre
              </span>
              <h3>Confirmadas de dias anteriores</h3>
              <p>
                Si una cita sigue confirmada y su fecha ya paso, el sistema la
                detecta aqui para que puedas revisarla primero y luego marcarla
                masivamente como <strong>no asistio asesor</strong>.
              </p>
              <div className="dashboard-ayuda-card__indicadores">
                <span>{citasConfirmadasVencidas.length} pendientes antiguas</span>
                <span>
                  {citasConfirmadasVencidas.length > 0
                    ? 'Requieren limpieza operativa'
                    : 'Sin rezago confirmado'}
                </span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Sparkles size={17} />}
                onClick={() => setModalAyudaAbierto(true)}
              >
                Revisar ayuda
              </Boton>
            </article>
          </section>

          <div className="metricas">
            {[
              {
                titulo: 'Visitas del dia',
                valor: String(visitasHoy.length),
                detalle: 'Total programado para hoy',
                icono: CalendarClock,
              },
              {
                titulo: 'Asesores con agenda',
                valor: String(gruposAgenda.length),
                detalle: 'Personas que atenderan visitas hoy',
                icono: UserRoundCheck,
              },
              {
                titulo: 'Por atender',
                valor: String(visitasAbiertasHoy.length),
                detalle: 'Citas abiertas entre pendiente y confirmada',
                icono: Clock3,
              },
              {
                titulo: 'Requieren cierre',
                valor: String(visitasRequierenCierreHoy.length),
                detalle: 'Ya paso la hora y aun siguen abiertas',
                icono: AlertTriangle,
              },
              {
                titulo: 'Cerradas hoy',
                valor: String(totalCerradasHoy),
                detalle: 'Realizadas, canceladas o con inasistencia registrada',
                icono: CheckCircle2,
              },
            ].map((metrica) => {
              const Icono = metrica.icono;

              return (
                <article className="metrica" key={metrica.titulo}>
                  <div className="metrica__icono">
                    <Icono size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <span>{metrica.titulo}</span>
                    <strong>{metrica.valor}</strong>
                    <p>{metrica.detalle}</p>
                  </div>
                </article>
              );
            })}
          </div>

          <section className="dashboard-grid">
            <div className="dashboard-grid__principal">
              <section className="panel-tabla dashboard-panel">
                <div className="dashboard-panel__cabecera">
                  <div>
                    <span className="panel-informativo__eyebrow">
                      Agenda por asesor
                    </span>
                    <h3>Visitas programadas para hoy</h3>
                    <p>
                      Cada bloque muestra la propiedad, el cliente, el horario y
                      las acciones rapidas que realmente sirven durante la
                      operacion del dia.
                    </p>
                  </div>
                </div>

                {gruposAgenda.length === 0 ? (
                  <div className="tabla-vacia">
                    <strong>No hay visitas registradas para hoy</strong>
                    <span>
                      Cuando se programen citas para la fecha operativa de
                      Bolivia, apareceran aqui agrupadas por asesor.
                    </span>
                  </div>
                ) : (
                  <div className="dashboard-agenda">
                    {gruposAgenda.map((grupo) => (
                      <article className="dashboard-asesor" key={grupo.clave}>
                        <header className="dashboard-asesor__cabecera">
                          <div>
                            <h4>{grupo.nombre}</h4>
                            <p>{grupo.descripcion}</p>
                          </div>
                          <div className="dashboard-asesor__meta">
                            <span>{grupo.visitas.length} visitas</span>
                            <span>{grupo.totalAbiertas} abiertas</span>
                            <span>{grupo.totalCerradas} cerradas</span>
                          </div>
                        </header>

                        <div className="dashboard-asesor__lista">
                          {grupo.visitas.map((visita) => {
                            const necesitaCierre = requiereCierreVisita(visita);

                            return (
                              <article
                                className={`dashboard-visita ${
                                  necesitaCierre
                                    ? 'dashboard-visita--alerta'
                                    : ''
                                }`}
                                key={visita.id_cita}
                              >
                                <div className="dashboard-visita__cabecera">
                                  <div>
                                    <strong>
                                      {construirResumenPropiedadVisita(
                                        visita.propiedad,
                                      )}
                                    </strong>
                                    <p>
                                      {construirResumenCliente(visita.cliente, {
                                        clienteAnonimo: visita.id_cliente === null,
                                      })}
                                    </p>
                                  </div>
                                  <span
                                    className={`estado ${obtenerClaseEstadoCita(
                                      visita.estado_cita,
                                    )}`}
                                  >
                                    {formatearEstadoCita(visita.estado_cita)}
                                  </span>
                                </div>

                                <div className="dashboard-visita__meta">
                                  <span>
                                    {formatearRangoHorarioVisita(
                                      visita.fecha_inicio_cita,
                                      visita.fecha_fin_cita,
                                    )}
                                  </span>
                                  <span>
                                    {visita.lugar_encuentro_cita ??
                                      'Sin lugar de encuentro'}
                                  </span>
                                  {necesitaCierre ? (
                                    <span className="dashboard-visita__insignia">
                                      Ya debio cerrarse
                                    </span>
                                  ) : null}
                                </div>

                                <div className="dashboard-visita__acciones">
                                  {puedeConfirmarVisita(visita) ? (
                                    <Boton
                                      type="button"
                                      variante="fantasma"
                                      icono={<CheckCircle2 size={16} />}
                                      onClick={() =>
                                        setConfirmacion({
                                          accion: 'confirmar',
                                          visita,
                                        })
                                      }
                                    >
                                      Confirmar
                                    </Boton>
                                  ) : null}

                                  {puedeMarcarRealizadaVisita(visita) ? (
                                    <Boton
                                      type="button"
                                      variante="secundario"
                                      icono={<CheckCircle2 size={16} />}
                                      onClick={() =>
                                        setConfirmacion({
                                          accion: 'realizar',
                                          visita,
                                        })
                                      }
                                    >
                                      Realizada
                                    </Boton>
                                  ) : null}

                                  {puedeMarcarNoAsistioClienteVisita(visita) ? (
                                    <Boton
                                      type="button"
                                      variante="fantasma"
                                      icono={<UserX size={16} />}
                                      onClick={() =>
                                        setConfirmacion({
                                          accion: 'no_asistio_cliente',
                                          visita,
                                        })
                                      }
                                    >
                                      No asistio cliente
                                    </Boton>
                                  ) : null}

                                  {puedeMarcarNoAsistioAsesorVisita(visita) ? (
                                    <Boton
                                      type="button"
                                      variante="fantasma"
                                      icono={<UserX size={16} />}
                                      onClick={() =>
                                        setConfirmacion({
                                          accion: 'no_asistio_asesor',
                                          visita,
                                        })
                                      }
                                    >
                                      No asistio asesor
                                    </Boton>
                                  ) : null}

                                  {!puedeConfirmarVisita(visita) &&
                                  !puedeMarcarRealizadaVisita(visita) &&
                                  !puedeMarcarNoAsistioClienteVisita(visita) &&
                                  !puedeMarcarNoAsistioAsesorVisita(visita) ? (
                                    <span className="tabla__nota">
                                      Sin acciones rapidas disponibles
                                    </span>
                                  ) : null}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <aside className="dashboard-grid__lateral">
              <section className="panel-tabla dashboard-panel">
                <div className="dashboard-panel__cabecera">
                  <div>
                    <span className="panel-informativo__eyebrow">
                      Alertas del dia
                    </span>
                    <h3>Citas abiertas que ya debieron cerrarse</h3>
                  </div>
                </div>

                {visitasRequierenCierreHoy.length === 0 ? (
                  <div className="dashboard-vacio-corto">
                    No hay citas de hoy pendientes de cierre.
                  </div>
                ) : (
                  <div className="dashboard-alertas">
                    {visitasRequierenCierreHoy.map((visita) => (
                      <article
                        className="dashboard-alerta"
                        key={`alerta-${visita.id_cita}`}
                      >
                        <strong>
                          {construirResumenPropiedadVisita(visita.propiedad)}
                        </strong>
                        <p>{obtenerNombreAsesor(visita.asesor)}</p>
                        <span>
                          {formatearRangoHorarioVisita(
                            visita.fecha_inicio_cita,
                            visita.fecha_fin_cita,
                          )}
                        </span>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="panel-tabla dashboard-panel">
                <div className="dashboard-panel__cabecera">
                  <div>
                    <span className="panel-informativo__eyebrow">
                      Proximas citas
                    </span>
                    <h3>Lo que aun queda por atender hoy</h3>
                  </div>
                </div>

                {proximasVisitasHoy.length === 0 ? (
                  <div className="dashboard-vacio-corto">
                    No hay citas abiertas pendientes para el resto del dia.
                  </div>
                ) : (
                  <div className="dashboard-proximas">
                    {proximasVisitasHoy.slice(0, 6).map((visita) => (
                      <article
                        className="dashboard-proxima"
                        key={`proxima-${visita.id_cita}`}
                      >
                        <strong>
                          {formatearRangoHorarioVisita(
                            visita.fecha_inicio_cita,
                            visita.fecha_fin_cita,
                          )}
                        </strong>
                        <p>{construirResumenPropiedadVisita(visita.propiedad)}</p>
                        <span>{obtenerNombreAsesor(visita.asesor)}</span>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          </section>
        </>
      )}

      <ModalFormulario
        abierto={modalAyudaAbierto}
        titulo="Ayuda operativa para citas confirmadas vencidas"
        descripcion="Antes de marcar la accion masiva, revisa cuantas citas siguen confirmadas en dias anteriores y a que asesores o propiedades afectan."
        alCerrar={() => setModalAyudaAbierto(false)}
      >
        <div className="dashboard-ayuda-modal">
          <div className="dashboard-ayuda-modal__resumen">
            <strong>{citasConfirmadasVencidas.length} citas detectadas</strong>
            <p>
              Esta lista solo incluye citas con estado <strong>confirmada</strong>{' '}
              cuya fecha ya paso en Bolivia y que todavia no fueron cerradas.
            </p>
          </div>

          {citasConfirmadasVencidas.length === 0 ? (
            <div className="dashboard-vacio-corto">
              No hay confirmadas vencidas pendientes de limpieza operativa.
            </div>
          ) : (
            <div className="dashboard-ayuda-modal__lista">
              {citasConfirmadasVencidas.map((visita) => (
                <article
                  className="dashboard-ayuda-modal__item"
                  key={`ayuda-${visita.id_cita}`}
                >
                  <div>
                    <strong>
                      {obtenerNombreAsesor(visita.asesor)} /{' '}
                      {construirResumenPropiedadVisita(visita.propiedad)}
                    </strong>
                    <p>
                      {construirResumenCliente(visita.cliente, {
                        clienteAnonimo: visita.id_cliente === null,
                      })}
                    </p>
                  </div>
                  <div className="dashboard-ayuda-modal__item-meta">
                    <span>
                      {formatearFechaSimpleZonaHoraria(visita.fecha_inicio_cita)}
                    </span>
                    <span>
                      {formatearRangoHorarioVisita(
                        visita.fecha_inicio_cita,
                        visita.fecha_fin_cita,
                      )}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="formulario__acciones">
            <Boton
              type="button"
              variante="secundario"
              icono={<Sparkles size={17} />}
              disabled={citasConfirmadasVencidas.length === 0}
              onClick={() => setConfirmacionMasivaAbierta(true)}
            >
              Marcar todas como no asistio asesor
            </Boton>
            <Boton
              type="button"
              variante="fantasma"
              onClick={() => setModalAyudaAbierto(false)}
            >
              Cerrar
            </Boton>
          </div>
        </div>
      </ModalFormulario>

      <ModalConfirmacion
        abierto={Boolean(confirmacion)}
        titulo={obtenerTituloConfirmacionVisita(confirmacion?.accion)}
        mensaje={obtenerMensajeConfirmacionVisita(confirmacion?.accion)}
        textoConfirmar={obtenerTextoConfirmarVisita(confirmacion?.accion)}
        variante={obtenerVarianteConfirmacionVisita(confirmacion?.accion)}
        cargando={procesandoAccion}
        alCancelar={() => setConfirmacion(null)}
        alConfirmar={() => void confirmarAccionVisita()}
      />

      <ModalConfirmacion
        abierto={confirmacionMasivaAbierta}
        titulo="Aplicar ayuda operativa"
        mensaje="Seguro que deseas marcar todas las citas confirmadas de dias anteriores como no asistio asesor? Esta ayuda cerrara esos registros abiertos para limpiar la operacion."
        textoCancelar="Revisar otra vez"
        textoConfirmar="Aplicar ayuda"
        variante="secundario"
        cargando={procesandoAyudaMasiva}
        alCancelar={() => setConfirmacionMasivaAbierta(false)}
        alConfirmar={() => void ejecutarAyudaMasiva()}
      />

      <ModalAviso
        abierto={Boolean(mensajeAyudaMasiva)}
        titulo="Ayuda operativa aplicada"
        mensaje={mensajeAyudaMasiva ?? ''}
        alCerrar={() => setMensajeAyudaMasiva(null)}
      />

      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={erroresFormulario.limpiar}
      />
    </ContenedorPagina>
  );
}
