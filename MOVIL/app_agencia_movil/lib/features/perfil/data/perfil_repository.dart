import 'dart:io';

import '../../../core/storage/secure_storage_service.dart';
import '../../auth/domain/usuario_sesion.dart';
import 'perfil_service.dart';

class PerfilRepository {
  PerfilRepository({
    required PerfilService perfilService,
    required SecureStorageService secureStorageService,
  })  : _perfilService = perfilService,
        _secureStorageService = secureStorageService;

  final PerfilService _perfilService;
  final SecureStorageService _secureStorageService;

  Future<UsuarioSesion> actualizarFotoPerfil(File archivo) async {
    final sesion = await _perfilService.actualizarFotoPerfil(archivo);
    await _secureStorageService.saveUserSession(sesion);
    return sesion;
  }

  Future<UsuarioSesion> cambiarContrasenia({
    required String contraseniaActual,
    required String contraseniaNueva,
    required String confirmarContraseniaNueva,
  }) async {
    final sesion = await _perfilService.cambiarContrasenia(
      contraseniaActual: contraseniaActual,
      contraseniaNueva: contraseniaNueva,
      confirmarContraseniaNueva: confirmarContraseniaNueva,
    );
    await _secureStorageService.saveUserSession(sesion);
    return sesion;
  }
}
