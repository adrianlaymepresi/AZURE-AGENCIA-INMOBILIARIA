import { beforeEach, describe, expect, it } from '@jest/globals';
import { hashearContrasenia } from '../../../../src/common/utils/bcrypt.util';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import { usuarioAutenticacionPrueba } from '../../../soporte/datos-prueba';
import { contieneDatoSensible } from '../../../soporte/seguridad-prueba';
import { crearAuthServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-01. Login WEBADMIN con AuthService + repositorio + cookies', () => {
  let contexto: ReturnType<typeof crearAuthServiceUnitario>;

  beforeEach(() => {
    contexto = crearAuthServiceUnitario();
  });

  it('HU-01-CA-01: debe integrar autenticacion, rol permitido y cookies para ADMINISTRADOR', async () => {
    const contrasenia = 'Temporal123*';
    const usuario = usuarioAutenticacionPrueba('ADMINISTRADOR', {
      contrasenia_usuario: await hashearContrasenia(contrasenia),
    });

    contexto.authRepository.buscarUsuarioPorNombreUsuario.mockResolvedValue(
      usuario,
    );
    contexto.authRepository.actualizarUltimaSesion.mockResolvedValue(undefined);

    const respuesta = await contexto.authService.iniciarSesion(
      {
        nombre_usuario: usuario.nombre_usuario,
        contrasenia,
      },
      contexto.respuesta,
    );

    expect(respuesta.datos).toMatchObject({
      nombre_usuario: usuario.nombre_usuario,
      rol: 'ADMINISTRADOR',
    });
    expect(contexto.authRepository.actualizarUltimaSesion).toHaveBeenCalled();
    expect(contexto.respuesta.cookie).toHaveBeenCalledTimes(2);
    expect(contieneDatoSensible(respuesta)).toBe(false);
  });

  it('HU-01-CA-03: debe rechazar ASESOR en WEBADMIN sin escribir cookies', async () => {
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
    expect(contexto.respuesta.cookie).not.toHaveBeenCalled();
  });
});
