import { beforeEach, describe, expect, it } from '@jest/globals';
import { hashearContrasenia } from '../../../src/common/utils/bcrypt.util';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import { usuarioAutenticacionPrueba } from '../../soporte/datos-prueba';
import { crearAuthServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-01. Inicio de sesion administrativo y control de acceso', () => {
  let contexto: ReturnType<typeof crearAuthServiceUnitario>;

  beforeEach(() => {
    contexto = crearAuthServiceUnitario();
  });

  it('HU-01-CA-01 / RF-07: debe permitir acceso WEBADMIN a un usuario activo con rol BROKER', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('BROKER', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });

    contexto.authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(
      usuario,
    );
    contexto.authRepository.actualizarUltimaSesion.mockResolvedValue(undefined);

    const respuesta = await contexto.authService.iniciarSesion(
      {
        nombre_usuario: usuario.nombre_usuario.toLowerCase(),
        contrasenia,
      },
      contexto.respuesta,
    );

    expect(respuesta.datos.rol).toBe('BROKER');
    expect(respuesta.datos.nombre_usuario).toBe(usuario.nombre_usuario);
    expect(contexto.respuesta.cookie).toHaveBeenCalledTimes(2);
  });

  it('HU-01-CA-03 / RF-07: debe bloquear acceso WEBADMIN a un usuario con rol ASESOR', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ASESOR', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });

    contexto.authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(
      usuario,
    );

    await esperarFalloApi(
      contexto.authService.iniciarSesion(
        {
          nombre_usuario: usuario.nombre_usuario,
          contrasenia,
        },
        contexto.respuesta,
      ),
      401,
      'Tu usuario no tiene acceso a la WEBADMIN',
    );
    expect(
      contexto.authRepository.actualizarUltimaSesion,
    ).not.toHaveBeenCalled();
  });
});
