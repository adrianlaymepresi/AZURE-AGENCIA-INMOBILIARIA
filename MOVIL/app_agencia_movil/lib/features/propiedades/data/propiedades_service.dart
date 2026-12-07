import '../../../core/network/api_client.dart';
import '../../../core/network/endpoints.dart';
import '../domain/propiedad.dart';

class PropiedadesService {
  PropiedadesService({
    required ApiClient apiClient,
  }) : _apiClient = apiClient;

  final ApiClient _apiClient;

  Future<PropiedadesPaginadas> listarPropiedadesMovil({
    required int pagina,
    String? busqueda,
  }) async {
    final response = await _apiClient.get(
      Endpoints.propiedadesMobile,
      queryParameters: {
        'pagina': pagina,
        'limite': 5,
        if (busqueda != null && busqueda.isNotEmpty) 'busqueda': busqueda,
      },
    );

    return PropiedadesPaginadas.fromJson(response.data as Map<String, dynamic>);
  }
}
