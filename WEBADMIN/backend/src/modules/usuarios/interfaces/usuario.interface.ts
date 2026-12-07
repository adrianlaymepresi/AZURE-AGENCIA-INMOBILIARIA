export interface UsuarioRegistro {
  id_usuario: string;
  id_empleado: string;
  id_rol: number;
  nombre_usuario: string;
  contrasenia_usuario: string;
  ultima_sesion_usuario: string | null;
  es_activo_usuario: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  empleado?: {
    ci_empleado: string;
    sexo_empleado: string;
    nombres_completo_empleado: string;
    apellidos_completo_empleado: string;
  } | null;
  rol?: {
    nombre_rol: string;
    descripcion_rol: string | null;
  } | null;
}

export type Usuario = Omit<UsuarioRegistro, 'contrasenia_usuario'>;

export type CrearUsuario = Pick<
  UsuarioRegistro,
  | 'id_empleado'
  | 'id_rol'
  | 'nombre_usuario'
  | 'contrasenia_usuario'
  | 'es_activo_usuario'
>;

export type ActualizarUsuario = Partial<CrearUsuario> & {
  updated_at: string;
  deleted_at?: string | null;
};
