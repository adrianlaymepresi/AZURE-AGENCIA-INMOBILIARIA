import '../domain/visita.dart';
import 'visitas_service.dart';

class VisitasRepository {
  VisitasRepository({
    required VisitasService visitasService,
  }) : _visitasService = visitasService;

  final VisitasService _visitasService;

  Future<List<Visita>> listarVisitasHoyAsesor() {
    return _visitasService.listarVisitasHoyAsesor();
  }

  Future<VisitasPaginadas> listarVisitasMovil({
    required int pagina,
    String? fechaCita,
    String? estadoCita,
    String? busquedaPropiedad,
    String? busquedaCliente,
  }) {
    return _visitasService.listarVisitasMovil(
      pagina: pagina,
      fechaCita: fechaCita,
      estadoCita: estadoCita,
      busquedaPropiedad: busquedaPropiedad,
      busquedaCliente: busquedaCliente,
    );
  }

  Future<List<Visita>> listarCalendarioMovil({
    required String fechaDesde,
    required String fechaHasta,
  }) {
    return _visitasService.listarCalendarioMovil(
      fechaDesde: fechaDesde,
      fechaHasta: fechaHasta,
    );
  }

  Future<Visita> obtenerVisitaMovil(String idCita) {
    return _visitasService.obtenerVisitaMovil(idCita);
  }

  Future<List<PropiedadVisita>> buscarPropiedades({
    String? busqueda,
    int pagina = 1,
  }) {
    return _visitasService.buscarPropiedades(
      busqueda: busqueda,
      pagina: pagina,
    );
  }

  Future<List<ClienteVisita>> buscarClientes({
    String? busqueda,
    int pagina = 1,
  }) {
    return _visitasService.buscarClientes(
      busqueda: busqueda,
      pagina: pagina,
    );
  }

  Future<DisponibilidadVisita> consultarDisponibilidad({
    required String fechaCita,
    String? idPropiedad,
    String? idCitaExcluir,
  }) {
    return _visitasService.consultarDisponibilidad(
      fechaCita: fechaCita,
      idPropiedad: idPropiedad,
      idCitaExcluir: idCitaExcluir,
    );
  }

  Future<Visita> crearVisita({
    required String idPropiedad,
    required String fechaCita,
    required String horaInicioCita,
    required int duracionMinutosCita,
    required String estadoCita,
    required int recordatorioMinutosCita,
    String? idCliente,
    String? lugarEncuentroCita,
    String? notaCita,
  }) {
    return _visitasService.crearVisita(
      idPropiedad: idPropiedad,
      fechaCita: fechaCita,
      horaInicioCita: horaInicioCita,
      duracionMinutosCita: duracionMinutosCita,
      estadoCita: estadoCita,
      recordatorioMinutosCita: recordatorioMinutosCita,
      idCliente: idCliente,
      lugarEncuentroCita: lugarEncuentroCita,
      notaCita: notaCita,
    );
  }

  Future<Visita> actualizarVisita({
    required String idCita,
    required String idPropiedad,
    required String fechaCita,
    required String horaInicioCita,
    required int duracionMinutosCita,
    required String estadoCita,
    required int recordatorioMinutosCita,
    String? idCliente,
    String? lugarEncuentroCita,
    String? notaCita,
  }) {
    return _visitasService.actualizarVisita(
      idCita: idCita,
      idPropiedad: idPropiedad,
      fechaCita: fechaCita,
      horaInicioCita: horaInicioCita,
      duracionMinutosCita: duracionMinutosCita,
      estadoCita: estadoCita,
      recordatorioMinutosCita: recordatorioMinutosCita,
      idCliente: idCliente,
      lugarEncuentroCita: lugarEncuentroCita,
      notaCita: notaCita,
    );
  }

  Future<void> eliminarVisita(String idCita) {
    return _visitasService.eliminarVisita(idCita);
  }

  Future<Visita> marcarAsistencia({
    required String idCita,
    required double latitudUsuario,
    required double longitudUsuario,
  }) {
    return _visitasService.marcarAsistencia(
      idCita: idCita,
      latitudUsuario: latitudUsuario,
      longitudUsuario: longitudUsuario,
    );
  }
}
