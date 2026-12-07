import {
  limpiarTexto,
} from '@/src/lib/utils/formularios';
import {
  formatearFechaHoraZonaHoraria,
  formatearHoraZonaHoraria,
  obtenerFechaActualZonaHoraria,
  obtenerPartesFechaZonaHoraria,
} from '@/src/lib/utils/fechas';
import {
  construirResumenDireccion,
  construirResumenPropietario,
} from '@/src/lib/utils/propiedades';
import {
  AsesorVisita,
  ClienteVisita,
  DisponibilidadVisita,
  EstadoCita,
  PropiedadVisita,
  Visita,
} from '@/src/types/visitas.types';

export const DURACIONES_VISITA = [180, 210, 240] as const;
export const ESTADOS_CITA_CREABLES = ['pendiente', 'confirmada'] as const;
const ANTICIPACION_MINIMA_VISITA_MINUTOS = 24 * 60;

export type AccionCitaRapida =
  | 'confirmar'
  | 'cancelar'
  | 'realizar'
  | 'no_asistio_cliente'
  | 'no_asistio_asesor'
  | 'reactivar'
  | 'eliminar';

function completarConCeros(valor: number) {
  return valor.toString().padStart(2, '0');
}

export function obtenerFechaHoyLaPaz() {
  return obtenerFechaActualZonaHoraria();
}

export function obtenerFechaLocalDesdeIso(fechaIso: string) {
  const fecha = obtenerPartesFechaZonaHoraria(new Date(fechaIso));
  return `${fecha.anio}-${fecha.mes}-${fecha.dia}`;
}

export function obtenerHoraLocalDesdeIso(fechaIso: string) {
  const fecha = obtenerPartesFechaZonaHoraria(new Date(fechaIso));
  return `${fecha.horas}:${fecha.minutos}`;
}

export function obtenerFechaHoraActualLaPaz() {
  const fecha = obtenerPartesFechaZonaHoraria(new Date());
  return {
    fecha: `${fecha.anio}-${fecha.mes}-${fecha.dia}`,
    hora: `${fecha.horas}:${fecha.minutos}`,
  };
}

export function normalizarLugarEncuentro(valor: string, maximo = 200) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function normalizarNotaVisita(valor: string, maximo = 400) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function normalizarMotivoCancelacion(valor: string, maximo = 300) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function normalizarObservacionResultado(
  valor: string,
  maximo = 400,
) {
  return limpiarTexto(valor.replace(/\s+/g, ' ').trimStart(), maximo);
}

export function formatearEstadoCita(estado: EstadoCita) {
  const etiquetas: Record<EstadoCita, string> = {
    pendiente: 'Pendiente',
    confirmada: 'Confirmada',
    realizada: 'Realizada',
    cancelada: 'Cancelada',
    no_asistio_cliente: 'No asistio cliente',
    no_asistio_asesor: 'No asistio asesor',
  };

  return etiquetas[estado];
}

export function obtenerClaseEstadoCita(estado: EstadoCita) {
  const clases: Record<EstadoCita, string> = {
    pendiente: 'estado--pendiente',
    confirmada: 'estado--confirmada',
    realizada: 'estado--activo',
    cancelada: 'estado--inactivo',
    no_asistio_cliente: 'estado--inactivo',
    no_asistio_asesor: 'estado--inactivo',
  };

  return clases[estado];
}

export function construirResumenAsesor(asesor?: AsesorVisita | null) {
  if (!asesor) {
    return 'Sin asesor asignado';
  }

  const empleado = asesor.empleado
    ? `${asesor.empleado.ci_empleado} - ${asesor.empleado.nombres_completo_empleado} ${asesor.empleado.apellidos_completo_empleado}`
    : asesor.nombre_usuario;

  return `${asesor.nombre_usuario} / ${empleado}`;
}

export function construirEtiquetaClienteAnonimo() {
  return 'CLIENTE ANONIMO / Sin registro al momento';
}

export function construirResumenCliente(
  cliente?: ClienteVisita | null,
  opciones?: { clienteAnonimo?: boolean },
) {
  if (opciones?.clienteAnonimo) {
    return construirEtiquetaClienteAnonimo();
  }

  if (!cliente) {
    return 'Sin cliente asignado';
  }

  return `${cliente.ci_cliente} - ${cliente.nombres_completo_cliente} ${cliente.apellidos_completo_cliente}`;
}

export function construirResumenPropiedadVisita(
  propiedad?: PropiedadVisita | null,
) {
  if (!propiedad) {
    return 'Sin propiedad asignada';
  }

  return `${propiedad.codigo_publico_propiedad} / ${propiedad.titulo_propiedad}`;
}

export function construirDetallePropiedadVisita(
  propiedad?: PropiedadVisita | null,
) {
  if (!propiedad) {
    return 'Sin propiedad asignada';
  }

  return [
    construirResumenPropiedadVisita(propiedad),
    construirResumenPropietario(propiedad.propietario),
    construirResumenDireccion(propiedad.direccion),
  ]
    .filter(Boolean)
    .join(' / ');
}

export function formatearFechaHoraVisita(valor: string) {
  return formatearFechaHoraZonaHoraria(valor);
}

export function formatearHoraVisita(valor: string) {
  return formatearHoraZonaHoraria(valor);
}

export function formatearRangoHorarioVisita(
  fechaInicioCita: string,
  fechaFinCita: string,
) {
  return `${formatearHoraVisita(fechaInicioCita)} - ${formatearHoraVisita(
    fechaFinCita,
  )}`;
}

export function construirNombreArchivoVisita(visita: Visita) {
  const base = [
    visita.asesor?.empleado?.ci_empleado ?? visita.id_usuario_asesor,
    obtenerFechaLocalDesdeIso(visita.fecha_inicio_cita),
    visita.estado_cita,
  ]
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `visita-${base || 'agenda'}`;
}

export function esEstadoFinalCita(estado: EstadoCita) {
  return [
    'realizada',
    'cancelada',
    'no_asistio_cliente',
    'no_asistio_asesor',
  ].includes(estado);
}

export function yaInicioVisita(fechaInicioCita: string) {
  return Date.now() >= new Date(fechaInicioCita).getTime();
}

export function puedeConfirmarVisita(visita: Visita) {
  return (
    visita.es_activo_cita &&
    visita.estado_cita === 'pendiente' &&
    !yaInicioVisita(visita.fecha_inicio_cita)
  );
}

export function puedeCancelarVisita(visita: Visita) {
  return (
    visita.es_activo_cita &&
    ['pendiente', 'confirmada'].includes(visita.estado_cita) &&
    !yaInicioVisita(visita.fecha_inicio_cita)
  );
}

export function puedeEditarVisita(visita: Visita) {
  return (
    visita.es_activo_cita &&
    !esEstadoFinalCita(visita.estado_cita) &&
    !yaInicioVisita(visita.fecha_inicio_cita)
  );
}

export function puedeMarcarRealizadaVisita(visita: Visita) {
  return (
    visita.es_activo_cita &&
    ['pendiente', 'confirmada'].includes(visita.estado_cita) &&
    yaInicioVisita(visita.fecha_inicio_cita)
  );
}

export function puedeMarcarNoAsistioClienteVisita(visita: Visita) {
  return puedeMarcarRealizadaVisita(visita);
}

export function puedeMarcarNoAsistioAsesorVisita(visita: Visita) {
  return puedeMarcarRealizadaVisita(visita);
}

export function puedeReactivarVisita(visita: Visita) {
  return ['cancelada', 'no_asistio_cliente', 'no_asistio_asesor'].includes(
    visita.estado_cita,
  );
}

export function requiereCierreVisita(visita: Visita) {
  return (
    visita.es_activo_cita &&
    ['pendiente', 'confirmada'].includes(visita.estado_cita) &&
    yaInicioVisita(visita.fecha_inicio_cita)
  );
}

export function ordenarVisitasPorInicio(visitas: Visita[]) {
  return [...visitas].sort(
    (visitaActual, visitaSiguiente) =>
      new Date(visitaActual.fecha_inicio_cita).getTime() -
      new Date(visitaSiguiente.fecha_inicio_cita).getTime(),
  );
}

export function obtenerTituloConfirmacionVisita(accion?: AccionCitaRapida) {
  switch (accion) {
    case 'confirmar':
      return 'Confirmar cita';
    case 'cancelar':
      return 'Cancelar cita';
    case 'realizar':
      return 'Marcar cita como realizada';
    case 'no_asistio_cliente':
      return 'Registrar inasistencia del cliente';
    case 'no_asistio_asesor':
      return 'Registrar inasistencia del asesor';
    case 'reactivar':
      return 'Reactivar cita';
    case 'eliminar':
      return 'Eliminar cita cancelada';
    default:
      return 'Confirmar accion';
  }
}

export function obtenerMensajeConfirmacionVisita(accion?: AccionCitaRapida) {
  switch (accion) {
    case 'confirmar':
      return 'Seguro que deseas marcar esta cita como confirmada? El asesor la vera como una cita validada en agenda.';
    case 'cancelar':
      return 'Seguro que deseas cancelar esta cita? Quedara archivada y solo podra reactivarse de forma manual.';
    case 'realizar':
      return 'Seguro que deseas marcar esta cita como realizada? Quedara archivada como cita atendida.';
    case 'no_asistio_cliente':
      return 'Seguro que deseas registrar que el cliente no asistio? La cita quedara archivada con ese resultado.';
    case 'no_asistio_asesor':
      return 'Seguro que deseas registrar que el asesor no asistio? La cita quedara archivada con ese resultado.';
    case 'reactivar':
      return 'Seguro que deseas volver a activar esta cita? Su estado cambiara a pendiente para que pueda gestionarse otra vez.';
    case 'eliminar':
      return 'Seguro que deseas eliminar este registro de forma permanente? Esta accion no se puede deshacer y podrias perder informacion relacionada.';
    default:
      return 'Confirma la accion para continuar.';
  }
}

export function obtenerTextoConfirmarVisita(accion?: AccionCitaRapida) {
  switch (accion) {
    case 'confirmar':
      return 'Confirmar cita';
    case 'cancelar':
      return 'Cancelar cita';
    case 'realizar':
      return 'Marcar realizada';
    case 'no_asistio_cliente':
      return 'Registrar cliente';
    case 'no_asistio_asesor':
      return 'Registrar asesor';
    case 'reactivar':
      return 'Activar cita';
    case 'eliminar':
      return 'Eliminar';
    default:
      return 'Confirmar';
  }
}

export function obtenerVarianteConfirmacionVisita(
  accion?: AccionCitaRapida,
) {
  return accion === 'eliminar' ? 'peligro' : 'secundario';
}

function convertirHoraAMinutos(hora: string) {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
}

function convertirMinutosAHora(totalMinutos: number) {
  const horas = Math.floor(totalMinutos / 60);
  const minutos = totalMinutos % 60;
  return `${completarConCeros(horas)}:${completarConCeros(minutos)}`;
}

function redondearMinutosAlSiguienteBloque(minutosActuales: number) {
  const residuo = minutosActuales % 30;
  return residuo === 0 ? minutosActuales : minutosActuales + (30 - residuo);
}

export function obtenerFechaHoraMinimaVisita() {
  const fechaMinima = new Date(
    Date.now() + ANTICIPACION_MINIMA_VISITA_MINUTOS * 60 * 1000,
  );
  const partes = obtenerPartesFechaZonaHoraria(fechaMinima);
  const horaMinima = `${partes.horas}:${partes.minutos}`;

  return {
    fecha: `${partes.anio}-${partes.mes}-${partes.dia}`,
    hora: horaMinima,
    minutos: convertirHoraAMinutos(horaMinima),
  };
}

export function obtenerFechaMinimaVisita() {
  return obtenerFechaHoraMinimaVisita().fecha;
}

function hayCruceHorario(
  inicioMinutos: number,
  finMinutos: number,
  bloquesOcupados: DisponibilidadVisita['bloques_ocupados'],
) {
  return bloquesOcupados.some((bloque) => {
    const inicioBloque = convertirHoraAMinutos(
      obtenerHoraLocalDesdeIso(bloque.fecha_inicio_cita),
    );
    const finBloque = convertirHoraAMinutos(
      obtenerHoraLocalDesdeIso(bloque.fecha_fin_cita),
    );

    return inicioMinutos < finBloque && finMinutos > inicioBloque;
  });
}

export function generarOpcionesHoraDisponibles(
  fechaCita: string,
  duracionMinutos: number,
  bloquesOcupados: DisponibilidadVisita['bloques_ocupados'],
) {
  const opciones: Array<{ valor: string; etiqueta: string }> = [];
  const fechaHoraMinima = obtenerFechaHoraMinimaVisita();

  if (fechaCita < fechaHoraMinima.fecha) {
    return opciones;
  }

  const minimoFechaSeleccionada =
    fechaCita === fechaHoraMinima.fecha
      ? redondearMinutosAlSiguienteBloque(fechaHoraMinima.minutos)
      : null;

  for (let minutos = 6 * 60; minutos + duracionMinutos <= 22 * 60; minutos += 30) {
    if (
      minimoFechaSeleccionada !== null &&
      minutos < minimoFechaSeleccionada
    ) {
      continue;
    }

    const finMinutos = minutos + duracionMinutos;
    if (hayCruceHorario(minutos, finMinutos, bloquesOcupados)) {
      continue;
    }

    const horaInicio = convertirMinutosAHora(minutos);
    const horaFin = convertirMinutosAHora(finMinutos);
    opciones.push({
      valor: horaInicio,
      etiqueta: `${horaInicio} - ${horaFin}`,
    });
  }

  return opciones;
}
