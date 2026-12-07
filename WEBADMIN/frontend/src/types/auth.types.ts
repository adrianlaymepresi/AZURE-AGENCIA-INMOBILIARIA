export type RolSistema = 'ADMINISTRADOR' | 'BROKER' | 'SECRETARIA' | 'ASESOR';

export interface SesionActiva {
  id_usuario: string;
  nombre_usuario: string;
  nombre_completo: string;
  ci_empleado: string;
  sexo_empleado: '0' | '1';
  rol: RolSistema;
  ultima_sesion_usuario: string | null;
  url_foto_usuario: string | null;
  tipo_mime_foto_usuario: string | null;
  tamano_bytes_foto_usuario: number | null;
  fecha_actualizacion_foto_usuario: string | null;
  telefono_empleado: string | null;
  correo_electronico_empleado: string | null;
  permisos: {
    puede_ver_roles: boolean;
    puede_ver_empleados: boolean;
    puede_crear_usuarios: boolean;
    puede_editar_usuarios: boolean;
    puede_cambiar_contrasenias: boolean;
    solo_cambiar_contrasenias_asesor: boolean;
  };
}

export interface IniciarSesionPayload {
  nombre_usuario: string;
  contrasenia: string;
}

export interface CambiarContraseniaPayload {
  contrasenia_actual: string;
  contrasenia_nueva: string;
  confirmar_contrasenia_nueva: string;
}

export interface RestablecerContraseniaPayload {
  contrasenia_nueva: string;
  confirmar_contrasenia_nueva: string;
}

export interface ActualizarFotoPerfilPayload {
  archivo: File;
}
