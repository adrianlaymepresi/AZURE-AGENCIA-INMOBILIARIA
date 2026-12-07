import '../domain/propiedad.dart';
import 'propiedades_service.dart';

class PropiedadesRepository {
  PropiedadesRepository({
    required PropiedadesService propiedadesService,
  }) : _propiedadesService = propiedadesService;

  final PropiedadesService _propiedadesService;

  Future<PropiedadesPaginadas> listarPropiedadesMovil({
    required int pagina,
    String? busqueda,
  }) {
    return _propiedadesService.listarPropiedadesMovil(
      pagina: pagina,
      busqueda: busqueda,
    );
  }
}
