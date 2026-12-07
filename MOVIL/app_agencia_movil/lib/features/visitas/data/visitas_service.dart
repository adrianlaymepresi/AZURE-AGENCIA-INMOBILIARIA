import '../../../core/network/api_client.dart';
import '../../../core/network/endpoints.dart';
import '../domain/visita.dart';

class VisitasService {
  VisitasService({
    required ApiClient apiClient,
  }) : _apiClient = apiClient;

  final ApiClient _apiClient;

  Future<List<Visita>> listarVisitasHoyAsesor() async {
    final response = await _apiClient.get(Endpoints.visitasHoyAsesor);
    final records = response.data is List ? response.data as List : [];

    return records
        .whereType<Map<String, dynamic>>()
        .map(Visita.fromJson)
        .toList();
  }

  Future<VisitasPaginadas> listarVisitasMovil({
    required int pagina,
    String? fechaCita,
    String? estadoCita,
    String? busquedaPropiedad,
    String? busquedaCliente,
  }) async {
    final response = await _apiClient.get(
      Endpoints.visitasMobile,
      queryParameters: {
        'pagina': pagina,
        'limite': 5,
        if (fechaCita != null && fechaCita.isNotEmpty) 'fecha_cita': fechaCita,
        if (estadoCita != null && estadoCita.isNotEmpty)
          'estado_cita': estadoCita,
        if (busquedaPropiedad != null && busquedaPropiedad.isNotEmpty)
          'busqueda_propiedad': busquedaPropiedad,
        if (busquedaCliente != null && busquedaCliente.isNotEmpty)
          'busqueda_cliente': busquedaCliente,
      },
    );

    return VisitasPaginadas.fromJson(response.data as Map<String, dynamic>);
  }

  Future<List<Visita>> listarCalendarioMovil({
    required String fechaDesde,
    required String fechaHasta,
  }) async {
    final response = await _apiClient.get(
      Endpoints.visitasMobileCalendar,
      queryParameters: {
        'fecha_desde': fechaDesde,
        'fecha_hasta': fechaHasta,
      },
    );
    final records = response.data is List ? response.data as List : [];

    return records
        .whereType<Map<String, dynamic>>()
        .map(Visita.fromJson)
        .toList();
  }

  Future<Visita> obtenerVisitaMovil(String idCita) async {
    final response = await _apiClient.get('${Endpoints.visitasMobile}/$idCita');

    return Visita.fromJson(response.data as Map<String, dynamic>);
  }

  Future<List<PropiedadVisita>> buscarPropiedades({
    String? busqueda,
    int pagina = 1,
  }) async {
    final response = await _apiClient.get(
      Endpoints.visitasMobileProperties,
      queryParameters: {
        'pagina': pagina,
        'limite': 10,
        if (busqueda != null && busqueda.isNotEmpty) 'busqueda': busqueda,
      },
    );
    final data = response.data as Map<String, dynamic>;
    final records = data['registros'] is List ? data['registros'] as List : [];

    return records
        .whereType<Map<String, dynamic>>()
        .map(PropiedadVisita.fromJson)
        .toList();
  }

  Future<List<ClienteVisita>> buscarClientes({
    String? busqueda,
    int pagina = 1,
  }) async {
    final response = await _apiClient.get(
      Endpoints.visitasMobileClients,
      queryParameters: {
        'pagina': pagina,
        'limite': 10,
        if (busqueda != null && busqueda.isNotEmpty) 'busqueda': busqueda,
      },
    );
    final data = response.data as Map<String, dynamic>;
    final records = data['registros'] is List ? data['registros'] as List : [];

    return records
        .whereType<Map<String, dynamic>>()
        .map(ClienteVisita.fromJson)
        .toList();
  }

  Future<DisponibilidadVisita> consultarDisponibilidad({
    required String fechaCita,
    String? idPropiedad,
    String? idCitaExcluir,
  }) async {
    final response = await _apiClient.get(
      Endpoints.visitasMobileAvailability,
      queryParameters: {
        'fecha_cita': fechaCita,
        if (idPropiedad != null && idPropiedad.isNotEmpty)
          'id_propiedad': idPropiedad,
        if (idCitaExcluir != null && idCitaExcluir.isNotEmpty)
          'id_cita_excluir': idCitaExcluir,
      },
    );

    return DisponibilidadVisita.fromJson(response.data as Map<String, dynamic>);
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
  }) async {
    final response = await _apiClient.post(
      Endpoints.visitasMobile,
      body: {
        'id_propiedad': idPropiedad,
        'id_cliente': idCliente,
        'fecha_cita': fechaCita,
        'hora_inicio_cita': horaInicioCita,
        'duracion_minutos_cita': duracionMinutosCita,
        'estado_cita': estadoCita,
        'recordatorio_minutos_cita': recordatorioMinutosCita,
        if (lugarEncuentroCita != null && lugarEncuentroCita.isNotEmpty)
          'lugar_encuentro_cita': lugarEncuentroCita,
        if (notaCita != null && notaCita.isNotEmpty) 'nota_cita': notaCita,
      },
    );

    return Visita.fromJson(response.data as Map<String, dynamic>);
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
  }) async {
    final response = await _apiClient.patch(
      '${Endpoints.visitasMobile}/$idCita',
      body: {
        'id_propiedad': idPropiedad,
        'id_cliente': idCliente,
        'fecha_cita': fechaCita,
        'hora_inicio_cita': horaInicioCita,
        'duracion_minutos_cita': duracionMinutosCita,
        'estado_cita': estadoCita,
        'recordatorio_minutos_cita': recordatorioMinutosCita,
        if (lugarEncuentroCita != null && lugarEncuentroCita.isNotEmpty)
          'lugar_encuentro_cita': lugarEncuentroCita,
        if (notaCita != null && notaCita.isNotEmpty) 'nota_cita': notaCita,
      },
    );

    return Visita.fromJson(response.data as Map<String, dynamic>);
  }

  Future<void> eliminarVisita(String idCita) async {
    await _apiClient.delete('${Endpoints.visitasMobile}/$idCita');
  }

  Future<Visita> marcarAsistencia({
    required String idCita,
    required double latitudUsuario,
    required double longitudUsuario,
  }) async {
    final response = await _apiClient.patch(
      '${Endpoints.visitasMobile}/$idCita/asistencia',
      body: {
        'latitud_usuario': latitudUsuario,
        'longitud_usuario': longitudUsuario,
      },
    );

    return Visita.fromJson(response.data as Map<String, dynamic>);
  }
}
