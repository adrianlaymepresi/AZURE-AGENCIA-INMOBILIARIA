import 'visita.dart';

enum EstadoVentanaAsistencia {
  noDisponible,
  antesVentana,
  habilitada,
  registrada,
  vencida,
}

class RecordatorioCita {
  const RecordatorioCita({
    required this.indice,
    required this.fechaProgramadaUtc,
    required this.tipo,
  });

  final int indice;
  final DateTime fechaProgramadaUtc;
  final TipoRecordatorioCita tipo;
}

enum TipoRecordatorioCita {
  informativo,
  marcacion,
  finalizacion,
}

const Duration anticipacionHabilitacionAsistencia = Duration(minutes: 15);
const Duration intervaloRecordatorioCita = Duration(minutes: 5);
const Duration margenFinalCitaCorta = Duration(minutes: 10);
const Duration limiteMarcacionCitaLarga = Duration(minutes: 30);

DateTime? fechaInicioUtcCita(Visita cita) {
  return _parseUtc(cita.fechaInicioCita);
}

DateTime? fechaFinUtcCita(Visita cita) {
  return _parseUtc(cita.fechaFinCita);
}

DateTime? calcularInicioRecordatoriosCita(Visita cita) {
  final inicio = fechaInicioUtcCita(cita);
  if (inicio == null) {
    return null;
  }

  final recordatorio = cita.recordatorioMinutosCita.clamp(0, 60).toInt();
  return inicio.subtract(Duration(minutes: recordatorio));
}

DateTime? calcularInicioHabilitacionAsistencia(Visita cita) {
  final inicio = fechaInicioUtcCita(cita);
  if (inicio == null) {
    return null;
  }

  return inicio.subtract(anticipacionHabilitacionAsistencia);
}

DateTime? calcularFechaLimiteMarcacion(Visita cita) {
  final inicio = fechaInicioUtcCita(cita);
  final fin = fechaFinUtcCita(cita);
  if (inicio == null || fin == null || fin.isBefore(inicio)) {
    return null;
  }

  if (!duracionCitaEsConsistente(cita)) {
    return null;
  }

  if (cita.duracionMinutosCita == 30) {
    return fin.subtract(margenFinalCitaCorta);
  }

  return inicio.add(limiteMarcacionCitaLarga);
}

bool duracionCitaEsConsistente(Visita cita) {
  final inicio = fechaInicioUtcCita(cita);
  final fin = fechaFinUtcCita(cita);
  if (inicio == null || fin == null || !fin.isAfter(inicio)) {
    return false;
  }

  final diferencia = fin.difference(inicio).inMinutes;
  return (diferencia - cita.duracionMinutosCita).abs() <= 1;
}

bool asistenciaRegistradaCita(Visita cita) {
  return cita.estadoCita == 'realizada';
}

bool citaAdmiteRecordatorios(Visita cita) {
  return cita.estadoCita == 'confirmada' &&
      cita.esActivoCita &&
      duracionCitaEsConsistente(cita);
}

EstadoVentanaAsistencia obtenerEstadoVentanaAsistencia(
  Visita cita, {
  DateTime? ahoraUtc,
}) {
  if (!cita.tieneUbicacionPropiedad || cita.estadoCita != 'confirmada') {
    return asistenciaRegistradaCita(cita)
        ? EstadoVentanaAsistencia.registrada
        : EstadoVentanaAsistencia.noDisponible;
  }

  if (asistenciaRegistradaCita(cita)) {
    return EstadoVentanaAsistencia.registrada;
  }

  if (!cita.esActivoCita) {
    return EstadoVentanaAsistencia.noDisponible;
  }

  final inicioHabilitacion = calcularInicioHabilitacionAsistencia(cita);
  final limite = calcularFechaLimiteMarcacion(cita);
  final ahora = (ahoraUtc ?? DateTime.now()).toUtc();

  if (inicioHabilitacion == null || limite == null) {
    return EstadoVentanaAsistencia.noDisponible;
  }

  if (ahora.isBefore(inicioHabilitacion)) {
    return EstadoVentanaAsistencia.antesVentana;
  }

  if (ahora.isAfter(limite)) {
    return EstadoVentanaAsistencia.vencida;
  }

  return EstadoVentanaAsistencia.habilitada;
}

List<RecordatorioCita> calcularRecordatoriosCita(
  Visita cita, {
  DateTime? ahoraUtc,
}) {
  if (!citaAdmiteRecordatorios(cita)) {
    return [];
  }

  final inicioRecordatorios = calcularInicioRecordatoriosCita(cita);
  final inicioHabilitacion = calcularInicioHabilitacionAsistencia(cita);
  final limite = calcularFechaLimiteMarcacion(cita);
  final ahora = (ahoraUtc ?? DateTime.now()).toUtc();

  if (inicioRecordatorios == null ||
      inicioHabilitacion == null ||
      limite == null) {
    return [];
  }

  final recordatorios = <RecordatorioCita>[];
  var fecha = inicioRecordatorios;
  var indice = 0;

  while (!fecha.isAfter(limite)) {
    if (fecha.isAfter(ahora)) {
      recordatorios.add(
        RecordatorioCita(
          indice: indice,
          fechaProgramadaUtc: fecha,
          tipo: fecha.isAtSameMomentAs(limite)
              ? TipoRecordatorioCita.finalizacion
              : fecha.isBefore(inicioHabilitacion)
                  ? TipoRecordatorioCita.informativo
                  : TipoRecordatorioCita.marcacion,
        ),
      );
    }

    fecha = fecha.add(intervaloRecordatorioCita);
    indice += 1;
  }

  return recordatorios;
}

int generarIdNotificacionCita(String idCita, int indice) {
  var hash = 2166136261;
  for (final unidad in idCita.codeUnits) {
    hash ^= unidad;
    hash = (hash * 16777619) & 0x7fffffff;
  }

  return 100000 + ((hash + indice) % 1900000000);
}

DateTime? _parseUtc(String? value) {
  if (value == null || value.trim().isEmpty) {
    return null;
  }

  return DateTime.tryParse(value)?.toUtc();
}
