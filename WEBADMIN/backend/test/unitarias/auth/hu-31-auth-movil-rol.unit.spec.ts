import { beforeEach, describe, expect, it } from '@jest/globals';
import { hashearContrasenia } from '../../../src/common/utils/bcrypt.util';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import { usuarioAutenticacionPrueba } from '../../soporte/datos-prueba';
import { crearAuthServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-31. Inicio de sesion movil del asesor', () => {
  let contexto: ReturnType<typeof crearAuthServiceUnitario>;

  beforeEach(() => {
    contexto = crearAuthServiceUnitario();
  });

  it('HU-31-CA-01 / RF-57: debe permitir acceso MOVIL a un usuario activo con rol ASESOR', async () => {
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
  });

  it('HU-31-CA-03 / RF-57: debe bloquear acceso MOVIL a roles administrativos', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ADMINISTRADOR', {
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
});
