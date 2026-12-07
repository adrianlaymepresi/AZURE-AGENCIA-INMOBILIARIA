import type { Response } from 'supertest';
import type { ContextoQa } from './app-qa';
import type { UsuarioQa } from './datos-qa';

export function obtenerCookies(respuesta: Response): string[] {
  const cabecera = respuesta.headers['set-cookie'] as unknown;
  if (!cabecera) {
    return [];
  }
  return Array.isArray(cabecera) ? (cabecera as string[]) : [String(cabecera)];
}

export async function iniciarSesionWeb(qa: ContextoQa, usuario: UsuarioQa) {
  const respuesta = await qa
    .http()
    .post('/api/auth/iniciar-sesion')
    .send({
      nombre_usuario: usuario.nombre_usuario,
      contrasenia: usuario.contrasenia,
    });

  if (respuesta.status !== 201) {
    throw new Error(`No se pudo iniciar sesion QA (${respuesta.status})`);
  }

  return obtenerCookies(respuesta).map((cookie) => cookie.split(';')[0]);
}

export async function iniciarSesionMovil(qa: ContextoQa, usuario: UsuarioQa) {
  const respuesta = await qa
    .http()
    .post('/api/auth/movil/iniciar-sesion')
    .send({
      nombre_usuario: usuario.nombre_usuario,
      contrasenia: usuario.contrasenia,
    });

  if (respuesta.status !== 201) {
    throw new Error(`No se pudo iniciar sesion movil QA (${respuesta.status})`);
  }

  return respuesta.body.datos as {
    token_acceso: string;
    token_refresco: string;
  };
}
