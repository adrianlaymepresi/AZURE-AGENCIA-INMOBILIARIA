import { RolSistema } from '../constants/roles.constant';

export interface UsuarioJwt {
  sub: string;
  id_usuario: string;
  id_empleado: string;
  nombre_usuario: string;
  id_rol: number;
  nombre_rol: RolSistema;
  iat: number;
  exp: number;
}
