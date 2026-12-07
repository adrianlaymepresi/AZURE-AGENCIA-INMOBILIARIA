const ZONA_HORARIA_APLICACION =
  process.env.NEXT_PUBLIC_ZONA_HORARIA ?? 'America/La_Paz';

const REGEX_FECHA_ISO_SIMPLE = /^\d{4}-\d{2}-\d{2}$/;

function obtenerValorParte(
  partes: Intl.DateTimeFormatPart[],
  tipo: Intl.DateTimeFormatPartTypes,
) {
  return partes.find((parte) => parte.type === tipo)?.value ?? '';
}

function construirFechaDesdeIsoSimple(valor: string) {
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia));
}

function obtenerFechaFormateable(valor: string) {
  if (REGEX_FECHA_ISO_SIMPLE.test(valor)) {
    return construirFechaDesdeIsoSimple(valor);
  }

  return new Date(valor);
}

export function obtenerPartesFechaZonaHoraria(
  fecha: Date,
  zonaHoraria = ZONA_HORARIA_APLICACION,
) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(fecha);

  return {
    anio: obtenerValorParte(partes, 'year'),
    mes: obtenerValorParte(partes, 'month'),
    dia: obtenerValorParte(partes, 'day'),
    horas: obtenerValorParte(partes, 'hour'),
    minutos: obtenerValorParte(partes, 'minute'),
  };
}

export function obtenerFechaActualZonaHoraria(
  zonaHoraria = ZONA_HORARIA_APLICACION,
) {
  const ahora = obtenerPartesFechaZonaHoraria(new Date(), zonaHoraria);
  return `${ahora.anio}-${ahora.mes}-${ahora.dia}`;
}

export function formatearFechaSimpleZonaHoraria(
  valor?: string | null,
  locale = 'es-BO',
) {
  if (!valor) {
    return 'Sin dato';
  }

  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: REGEX_FECHA_ISO_SIMPLE.test(valor)
      ? 'UTC'
      : ZONA_HORARIA_APLICACION,
  }).format(obtenerFechaFormateable(valor));
}

export function formatearFechaHoraZonaHoraria(
  valor?: string | null,
  locale = 'es-BO',
) {
  if (!valor) {
    return 'Sin dato';
  }

  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: ZONA_HORARIA_APLICACION,
  }).format(obtenerFechaFormateable(valor));
}

export function formatearHoraZonaHoraria(
  valor: string,
  locale = 'es-BO',
) {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: ZONA_HORARIA_APLICACION,
  }).format(obtenerFechaFormateable(valor));
}

export function obtenerZonaHorariaAplicacion() {
  return ZONA_HORARIA_APLICACION;
}
