import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/utils/date_utils.dart';
import '../domain/reglas_asistencia.dart';
import '../domain/visita.dart';

class OpcionHorarioVisita {
  const OpcionHorarioVisita({
    required this.valor,
    required this.etiqueta,
  });

  final String valor;
  final String etiqueta;
}

const estadosVisitaMovil = <String, String>{
  'pendiente': 'Pendiente',
  'confirmada': 'Confirmada',
  'realizada': 'Realizada',
  'cancelada': 'Cancelada',
  'no_asistio_cliente': 'No asistio cliente',
  'no_asistio_asesor': 'No asistio asesor',
};

String fechaIso(DateTime value) {
  return '${value.year.toString().padLeft(4, '0')}-'
      '${value.month.toString().padLeft(2, '0')}-'
      '${value.day.toString().padLeft(2, '0')}';
}

String horaVisita(String fechaUtc) {
  return AppDateUtils.formatDateTime(fechaUtc, pattern: 'HH:mm');
}

String fechaVisita(String fechaUtc) {
  return AppDateUtils.formatDateTime(fechaUtc, pattern: 'dd/MM/yyyy');
}

String fechaIsoVisita(String fechaUtc) {
  final date = AppDateUtils.parseUtcToLaPaz(fechaUtc);
  if (date == null) {
    return '';
  }
  return fechaIso(date);
}

String rangoHorarioVisita(Visita visita) {
  return '${horaVisita(visita.fechaInicioCita)} - '
      '${horaVisita(visita.fechaFinCita)}';
}

bool puedeMarcarAsistenciaVisita(Visita visita) {
  return obtenerEstadoVentanaAsistencia(visita) ==
      EstadoVentanaAsistencia.habilitada;
}

String mensajeVentanaAsistenciaVisita(Visita visita) {
  final estado = obtenerEstadoVentanaAsistencia(visita);

  switch (estado) {
    case EstadoVentanaAsistencia.habilitada:
      return 'Ya puedes marcar asistencia.';
    case EstadoVentanaAsistencia.antesVentana:
      final inicioHabilitacion = calcularInicioHabilitacionAsistencia(visita);
      final hora = inicioHabilitacion == null
          ? '-'
          : AppDateUtils.formatDateTimeValue(
              inicioHabilitacion.toUtc().add(const Duration(hours: -4)),
              pattern: 'HH:mm',
            );
      return 'Asistencia disponible desde las $hora.';
    case EstadoVentanaAsistencia.vencida:
      return 'No registraste asistencia dentro del plazo permitido. Comunicate con LEGACY PRIME si necesitas apoyo.';
    case EstadoVentanaAsistencia.registrada:
      return 'Asistencia registrada.';
    case EstadoVentanaAsistencia.noDisponible:
      return 'Asistencia no disponible para esta cita.';
  }
}

String etiquetaEstadoVisita(String estado) {
  switch (estado) {
    case 'pendiente':
      return 'Pendiente';
    case 'confirmada':
      return 'Confirmada';
    case 'realizada':
      return 'Realizada';
    case 'cancelada':
      return 'Cancelada';
    case 'no_asistio_cliente':
      return 'No asistio cliente';
    case 'no_asistio_asesor':
      return 'No asistio asesor';
    default:
      return estado.replaceAll('_', ' ');
  }
}

Color colorEstadoVisita(String estado) {
  switch (estado) {
    case 'pendiente':
      return AppColors.burgundy;
    case 'confirmada':
      return AppColors.greenPrimary;
    case 'realizada':
      return AppColors.coffee;
    case 'cancelada':
      return AppColors.textSecondary;
    case 'no_asistio_cliente':
    case 'no_asistio_asesor':
      return AppColors.burgundy;
    default:
      return AppColors.textSecondary;
  }
}

List<OpcionHorarioVisita> generarOpcionesHorarioVisita({
  required String fechaCita,
  required int duracionMinutos,
  required List<BloqueOcupadoVisita> bloquesOcupados,
}) {
  final opciones = <OpcionHorarioVisita>[];
  final ahora = AppDateUtils.nowLaPaz();
  final fechaHoy = fechaIso(ahora);

  if (fechaCita.compareTo(fechaHoy) < 0) {
    return opciones;
  }

  for (var minutos = 6 * 60;
      minutos + duracionMinutos <= 22 * 60;
      minutos += 30) {
    if (fechaCita == fechaHoy &&
        !_bloqueTieneMargenMinimo(minutos, ahora)) {
      continue;
    }

    final fin = minutos + duracionMinutos;
    if (_hayCruce(minutos, fin, bloquesOcupados)) {
      continue;
    }

    opciones.add(
      OpcionHorarioVisita(
        valor: _horaDesdeMinutos(minutos),
        etiqueta: '${_horaDesdeMinutos(minutos)} - ${_horaDesdeMinutos(fin)}',
      ),
    );
  }

  return opciones;
}

bool _bloqueTieneMargenMinimo(
  int minutosInicio,
  DateTime ahora,
) {
  final minutosActuales = ahora.hour * 60 + ahora.minute;
  return minutosInicio - minutosActuales > 5;
}

bool _hayCruce(
  int inicio,
  int fin,
  List<BloqueOcupadoVisita> bloquesOcupados,
) {
  return bloquesOcupados.any((bloque) {
    if (bloque.estadoCita != 'pendiente' &&
        bloque.estadoCita != 'confirmada') {
      return false;
    }

    final inicioBloque = AppDateUtils.parseUtcToLaPaz(
      bloque.fechaInicioCita,
    );
    final finBloque = AppDateUtils.parseUtcToLaPaz(bloque.fechaFinCita);

    if (inicioBloque == null || finBloque == null) {
      return false;
    }

    final minutosInicio = inicioBloque.hour * 60 + inicioBloque.minute;
    final minutosFin = finBloque.hour * 60 + finBloque.minute;

    return inicio < minutosFin && fin > minutosInicio;
  });
}

String _horaDesdeMinutos(int totalMinutos) {
  final horas = totalMinutos ~/ 60;
  final minutos = totalMinutos % 60;
  return '${horas.toString().padLeft(2, '0')}:'
      '${minutos.toString().padLeft(2, '0')}';
}
