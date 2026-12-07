import '../../../core/network/api_exception.dart';
import '../../../core/storage/secure_storage_service.dart';
import '../domain/usuario_sesion.dart';
import 'auth_service.dart';

class AuthRepository {
  AuthRepository({
    required AuthService authService,
    required SecureStorageService secureStorageService,
  })  : _authService = authService,
        _secureStorageService = secureStorageService;

  final AuthService _authService;
  final SecureStorageService _secureStorageService;

  Future<SesionAutenticada> iniciarSesion({
    required String nombreUsuario,
    required String contrasenia,
  }) async {
    final sesionAutenticada = await _authService.iniciarSesion(
      nombreUsuario: nombreUsuario,
      contrasenia: contrasenia,
    );

    await _secureStorageService.saveAuthTokens(
      accessToken: sesionAutenticada.accessToken,
      refreshToken: sesionAutenticada.refreshToken,
    );
    await _secureStorageService.saveUserSession(sesionAutenticada.usuario);

    return sesionAutenticada;
  }

  Future<UsuarioSesion?> restaurarSesion() async {
    final token = await _secureStorageService.readAccessToken();
    final refreshToken = await _secureStorageService.readRefreshToken();

    if ((token == null || token.isEmpty) &&
        (refreshToken == null || refreshToken.isEmpty)) {
      return null;
    }

    try {
      final usuario = await _authService.obtenerPerfil();
      await _secureStorageService.saveUserSession(usuario);
      return usuario;
    } on ApiException catch (error) {
      if (error.isUnauthorized) {
        await cerrarSesion();
        return null;
      }

      final sessionGuardada = await _secureStorageService.readUserSession();

      if (sessionGuardada != null) {
        return sessionGuardada;
      }

      rethrow;
    }
  }

  Future<void> cerrarSesion() {
    return _secureStorageService.clearSession();
  }
}
