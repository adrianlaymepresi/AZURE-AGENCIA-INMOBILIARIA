import 'package:flutter_test/flutter_test.dart';

import 'package:app_agencia_movil/features/visitas/domain/reglas_asistencia.dart';
import 'package:app_agencia_movil/features/visitas/domain/visita.dart';

void main() {
  group('Reglas de asistencia y recordatorios de citas', () {
    Visita crearVisita({
      String inicio = '2026-06-17T21:30:00.000Z',
      String fin = '2026-06-17T22:00:00.000Z',
      int duracion = 30,
      int recordatorio = 30,
      String estado = 'confirmada',
      bool activa = true,
    }) {
      return Visita(
        idCita: 'cita-1',
        idPropiedad: 'propiedad-1',
        idCliente: null,
        idUsuarioAsesor: 'asesor-1',
        fechaInicioCita: inicio,
        fechaFinCita: fin,
        duracionMinutosCita: duracion,
        estadoCita: estado,
        recordatorioMinutosCita: recordatorio,
        tituloPropiedad: 'Casa prueba',
        codigoPropiedad: 'VENTA-1',
        nombreCliente: 'Cliente anonimo',
        lugarEncuentro: null,
        direccion: 'Sucre',
        latitudPropiedad: -19.04,
        longitudPropiedad: -65.25,
        notaCita: null,
        motivoCancelacionCita: null,
        observacionResultadoCita: null,
        esActivoCita: activa,
      );
    }

    test('calcula limite de asistencia en cita de 30 minutos', () {
      final visita = crearVisita();

      expect(
        calcularFechaLimiteMarcacion(visita),
        DateTime.parse('2026-06-17T21:50:00.000Z'),
      );
    });

    test('calcula limite de asistencia en cita mayor a 30 minutos', () {
      final visita = crearVisita(
        fin: '2026-06-18T01:30:00.000Z',
        duracion: 240,
      );

      expect(
        calcularFechaLimiteMarcacion(visita),
        DateTime.parse('2026-06-17T22:00:00.000Z'),
      );
    });

    test('habilita asistencia desde 15 minutos antes hasta el limite', () {
      final visita = crearVisita();

      expect(
        obtenerEstadoVentanaAsistencia(
          visita,
          ahoraUtc: DateTime.parse('2026-06-17T21:14:59.000Z'),
        ),
        EstadoVentanaAsistencia.antesVentana,
      );
      expect(
        obtenerEstadoVentanaAsistencia(
          visita,
          ahoraUtc: DateTime.parse('2026-06-17T21:15:00.000Z'),
        ),
        EstadoVentanaAsistencia.habilitada,
      );
      expect(
        obtenerEstadoVentanaAsistencia(
          visita,
          ahoraUtc: DateTime.parse('2026-06-17T21:50:01.000Z'),
        ),
        EstadoVentanaAsistencia.vencida,
      );
    });

    test('genera recordatorios informativos, de marcacion y cierre', () {
      final visita = crearVisita(recordatorio: 30);
      final recordatorios = calcularRecordatoriosCita(
        visita,
        ahoraUtc: DateTime.parse('2026-06-17T20:59:00.000Z'),
      );

      expect(recordatorios.first.fechaProgramadaUtc,
          DateTime.parse('2026-06-17T21:00:00.000Z'));
      expect(recordatorios.first.tipo, TipoRecordatorioCita.informativo);
      expect(
        recordatorios
            .firstWhere((item) =>
                item.fechaProgramadaUtc ==
                DateTime.parse('2026-06-17T21:15:00.000Z'))
            .tipo,
        TipoRecordatorioCita.marcacion,
      );
      expect(recordatorios.last.fechaProgramadaUtc,
          DateTime.parse('2026-06-17T21:50:00.000Z'));
      expect(recordatorios.last.tipo, TipoRecordatorioCita.finalizacion);
    });
  });
}
