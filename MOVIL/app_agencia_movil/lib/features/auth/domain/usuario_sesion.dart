class UsuarioSesion {
  UsuarioSesion({
    required this.idUsuario,
    required this.nombreUsuario,
    required this.nombreCompleto,
    required this.ciEmpleado,
    required this.rol,
    required this.ultimaSesionUsuario,
    required this.urlFotoUsuario,
    required this.telefonoEmpleado,
    required this.correoElectronicoEmpleado,
  });

  final String idUsuario;
  final String nombreUsuario;
  final String nombreCompleto;
  final String ciEmpleado;
  final String rol;
  final String? ultimaSesionUsuario;
  final String? urlFotoUsuario;
  final String? telefonoEmpleado;
  final String? correoElectronicoEmpleado;

  bool get isAsesor => rol.toUpperCase() == 'ASESOR';

  factory UsuarioSesion.fromJson(Map<String, dynamic> json) {
    return UsuarioSesion(
      idUsuario: json['id_usuario']?.toString() ?? '',
      nombreUsuario: json['nombre_usuario']?.toString() ?? '',
      nombreCompleto: json['nombre_completo']?.toString() ?? '',
      ciEmpleado: json['ci_empleado']?.toString() ?? '',
      rol: json['rol']?.toString() ?? '',
      ultimaSesionUsuario: json['ultima_sesion_usuario']?.toString(),
      urlFotoUsuario: json['url_foto_usuario']?.toString(),
      telefonoEmpleado: json['telefono_empleado']?.toString(),
      correoElectronicoEmpleado:
          json['correo_electronico_empleado']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id_usuario': idUsuario,
      'nombre_usuario': nombreUsuario,
      'nombre_completo': nombreCompleto,
      'ci_empleado': ciEmpleado,
      'rol': rol,
      'ultima_sesion_usuario': ultimaSesionUsuario,
      'url_foto_usuario': urlFotoUsuario,
      'telefono_empleado': telefonoEmpleado,
      'correo_electronico_empleado': correoElectronicoEmpleado,
    };
  }
}

class SesionAutenticada {
  SesionAutenticada({
    required this.accessToken,
    required this.refreshToken,
    required this.usuario,
  });

  final String accessToken;
  final String refreshToken;
  final UsuarioSesion usuario;

  factory SesionAutenticada.fromJson(Map<String, dynamic> json) {
    return SesionAutenticada(
      accessToken: json['token_acceso']?.toString() ?? '',
      refreshToken: json['token_refresco']?.toString() ?? '',
      usuario: UsuarioSesion.fromJson(
        json['usuario'] as Map<String, dynamic>,
      ),
    );
  }
}
