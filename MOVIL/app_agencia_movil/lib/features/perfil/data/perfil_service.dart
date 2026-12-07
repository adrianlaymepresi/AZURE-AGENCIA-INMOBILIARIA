import 'dart:io';

import '../../../core/network/api_client.dart';
import '../../../core/network/endpoints.dart';
import '../../auth/domain/usuario_sesion.dart';

class PerfilService {
  PerfilService({
    required ApiClient apiClient,
  }) : _apiClient = apiClient;

  final ApiClient _apiClient;

  Future<UsuarioSesion> actualizarFotoPerfil(File archivo) async {
    final response = await _apiClient.patchMultipart(
      Endpoints.authMobileProfilePhoto,
      fileField: 'archivo',
      filePath: archivo.path,
      fileName: _fileName(archivo.path),
      mimeType: _mimeType(archivo.path),
    );

    return UsuarioSesion.fromJson(response.data as Map<String, dynamic>);
  }

  Future<UsuarioSesion> cambiarContrasenia({
    required String contraseniaActual,
    required String contraseniaNueva,
    required String confirmarContraseniaNueva,
  }) async {
    final response = await _apiClient.patch(
      Endpoints.authMobileChangePassword,
      body: {
        'contrasenia_actual': contraseniaActual,
        'contrasenia_nueva': contraseniaNueva,
        'confirmar_contrasenia_nueva': confirmarContraseniaNueva,
      },
    );

    return UsuarioSesion.fromJson(response.data as Map<String, dynamic>);
  }

  String _fileName(String path) {
    return path.replaceAll('\\', '/').split('/').last;
  }

  String _mimeType(String path) {
    final lowerPath = path.toLowerCase();

    if (lowerPath.endsWith('.png')) {
      return 'image/png';
    }

    if (lowerPath.endsWith('.webp')) {
      return 'image/webp';
    }

    return 'image/jpeg';
  }
}
