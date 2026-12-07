export interface Usuario {
  id_usuario: string;
  id_empleado: string;
  id_rol: number;
  nombre_usuario: string;
  ultima_sesion_usuario: string | null;
  es_activo_usuario: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  empleado?: {
    ci_empleado: string;
    sexo_empleado: '0' | '1';
    nombres_completo_empleado: string;
    apellidos_completo_empleado: string;
  } | null;
  rol?: {
    nombre_rol: string;
    descripcion_rol: string | null;
  } | null;
}

export interface CrearUsuarioPayload {
  ci_empleado: string;
  id_rol: number;
  nombre_usuario: string;
  contrasenia_usuario: string;
}

export type ActualizarUsuarioPayload = Partial<CrearUsuarioPayload>;
