import { RolSistema } from '../../../common/constants/roles.constant';

export interface SesionActiva {
  id_usuario: string;
  nombre_usuario: string;
  nombre_completo: string;
  ci_empleado: string;
  sexo_empleado: string;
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

export interface SesionMovilActiva {
  token_acceso: string;
  token_refresco: string;
  usuario: SesionActiva;
}

export interface TokensAutenticacion {
  token_acceso: string;
  token_refresco: string;
}

export interface RefreshTokenPayload {
  sub: string;
  tipo: 'refresh';
  iat: number;
  exp: number;
}

export interface UsuarioAutenticacion {
  id_usuario: string;
  id_rol: number;
  nombre_usuario: string;
  contrasenia_usuario: string;
  ultima_sesion_usuario: string | null;
  nombre_bucket_foto_usuario: string | null;
  ruta_foto_usuario: string | null;
  url_foto_usuario: string | null;
  tipo_mime_foto_usuario: string | null;
  tamano_bytes_foto_usuario: number | null;
  fecha_actualizacion_foto_usuario: string | null;
  es_activo_usuario: boolean;
  deleted_at: string | null;
  empleado: {
    id_empleado: string;
    ci_empleado: string;
    sexo_empleado: string;
    nombres_completo_empleado: string;
    apellidos_completo_empleado: string;
    correo_electronico_empleado: string | null;
    telefono_empleado: string | null;
    es_activo_empleado: boolean;
    deleted_at: string | null;
  } | null;
  rol: {
    id_rol: number;
    nombre_rol: RolSistema;
    descripcion_rol: string | null;
    es_activo_rol: boolean;
  } | null;
}
