import { beforeEach, describe, expect, it } from '@jest/globals';
import { hashearContrasenia } from '../../../../src/common/utils/bcrypt.util';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import { usuarioAutenticacionPrueba } from '../../../soporte/datos-prueba';
import { contieneDatoSensible } from '../../../soporte/seguridad-prueba';
import { crearAuthServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-31. Login MOVIL con AuthService + repositorio + tokens', () => {
  let contexto: ReturnType<typeof crearAuthServiceUnitario>;

  beforeEach(() => {
    contexto = crearAuthServiceUnitario();
  });

  it('HU-31-CA-01: debe integrar credenciales y rol ASESOR para devolver tokens Bearer', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ASESOR', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });

    contexto.authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(
      usuario,
    );
    contexto.authRepository.actualizarUltimaSesion.mockResolvedValue(undefined);

    const respuesta = await contexto.authService.iniciarSesionMovil({
      nombre_usuario: usuario.nombre_usuario,
      contrasenia,
    });

    expect(respuesta.datos.usuario.rol).toBe('ASESOR');
    expect(respuesta.datos.token_acceso).toEqual(expect.any(String));
    expect(respuesta.datos.token_refresco).toEqual(expect.any(String));
    expect(contieneDatoSensible(respuesta.datos.usuario)).toBe(false);
  });

  it('HU-31-CA-03: debe rechazar roles administrativos en MOVIL', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('SECRETARIA', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });

    contexto.authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(
      usuario,
    );

    await esperarFalloApi(
      contexto.authService.iniciarSesionMovil({
        nombre_usuario: usuario.nombre_usuario,
        contrasenia,
      }),
      401,
      'Tu usuario no tiene acceso a la aplicacion movil',
    );
  });

  it('HU-31-CA-04: debe devolver error controlado con credenciales invalidas', async () => {
    contexto.authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(
      null,
    );

    await esperarFalloApi(
      contexto.authService.iniciarSesionMovil({
        nombre_usuario: 'NOEXISTE',
        contrasenia: 'Temporal123*',
      }),
      401,
      'Usuario o contrasenia incorrectos',
    );
  });
});
