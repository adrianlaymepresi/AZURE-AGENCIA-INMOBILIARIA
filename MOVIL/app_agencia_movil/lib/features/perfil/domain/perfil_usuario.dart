import '../../auth/domain/usuario_sesion.dart';

class PerfilUsuario {
  PerfilUsuario({
    required this.sesion,
  });

  final UsuarioSesion sesion;

  factory PerfilUsuario.fromSession(UsuarioSesion sesion) {
    return PerfilUsuario(sesion: sesion);
  }
}
