const DESFASE_MINUTOS_LA_PAZ = -4 * 60;

function completarConCeros(valor: number) {
  return valor.toString().padStart(2, '0');
}

export function obtenerFechaHoyLaPaz() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
  }).format(new Date());
}

export function obtenerFechaHoraActualLaPaz() {
  const ahora = new Date();
  const fecha = new Date(ahora.getTime() + DESFASE_MINUTOS_LA_PAZ * 60 * 1000);

  return {
    fecha: obtenerFechaHoyLaPaz(),
    hora: `${completarConCeros(fecha.getUTCHours())}:${completarConCeros(
      fecha.getUTCMinutes(),
    )}`,
  };
}

export function convertirFechaHoraLaPazAUTC(fecha: string, hora: string) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const [horas, minutos] = hora.split(':').map(Number);
  const milisegundosUtc =
    Date.UTC(anio, mes - 1, dia, horas, minutos, 0, 0) -
    DESFASE_MINUTOS_LA_PAZ * 60 * 1000;

  return new Date(milisegundosUtc).toISOString();
}

export function sumarMinutosAFechaIso(fechaIso: string, minutos: number) {
  return new Date(
    new Date(fechaIso).getTime() + minutos * 60 * 1000,
  ).toISOString();
}

export function obtenerRangoUtcDiaLaPaz(fecha: string) {
  return {
    inicio: convertirFechaHoraLaPazAUTC(fecha, '00:00'),
    fin: convertirFechaHoraLaPazAUTC(fecha, '23:59'),
  };
}

export function obtenerFechaHoraLaPazDesdeUtc(fechaIso: string) {
  const fecha = new Date(
    new Date(fechaIso).getTime() + DESFASE_MINUTOS_LA_PAZ * 60 * 1000,
  );
  const anio = fecha.getUTCFullYear();
  const mes = completarConCeros(fecha.getUTCMonth() + 1);
  const dia = completarConCeros(fecha.getUTCDate());
  const horas = completarConCeros(fecha.getUTCHours());
  const minutos = completarConCeros(fecha.getUTCMinutes());

  return {
    fecha: `${anio}-${mes}-${dia}`,
    hora: `${horas}:${minutos}`,
  };
}
