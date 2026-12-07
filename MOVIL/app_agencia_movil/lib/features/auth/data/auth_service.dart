import '../../../core/network/api_client.dart';
import '../../../core/network/endpoints.dart';
import '../domain/usuario_sesion.dart';

class AuthService {
  AuthService({
    required ApiClient apiClient,
  }) : _apiClient = apiClient;

  final ApiClient _apiClient;

  Future<SesionAutenticada> iniciarSesion({
    required String nombreUsuario,
    required String contrasenia,
  }) async {
    final response = await _apiClient.post(
      Endpoints.authMobileLogin,
      authenticated: false,
      body: {
        'nombre_usuario': nombreUsuario.trim(),
        'contrasenia': contrasenia,
      },
    );

    return SesionAutenticada.fromJson(
      response.data as Map<String, dynamic>,
    );
  }

  Future<UsuarioSesion> obtenerPerfil() async {
    final response = await _apiClient.get(Endpoints.authMobileProfile);

    return UsuarioSesion.fromJson(
      response.data as Map<String, dynamic>,
    );
  }
}
