import { beforeEach, describe, expect, it } from '@jest/globals';
import { crearJwtHs256 } from '../../../../src/common/utils/jwt.util';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  idsPrueba,
  usuarioAutenticacionPrueba,
} from '../../../soporte/datos-prueba';
import { crearAuthServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-02. Refresh WEBADMIN con AuthService + JWT + cookies', () => {
  let contexto: ReturnType<typeof crearAuthServiceUnitario>;

  beforeEach(() => {
    contexto = crearAuthServiceUnitario();
  });

  function crearTokenRefrescoVigente() {
    return crearJwtHs256<{
      sub: string;
      tipo: 'refresh';
      iat?: number;
      exp?: number;
    }>(
      {
        sub: idsPrueba.usuarioBroker,
        tipo: 'refresh',
      },
      'secreto-refresh-pruebas-funcionales',
      '1d',
    );
  }

  it('HU-02-CA-02: debe renovar cookies cuando refresh sigue vigente', async () => {
    contexto.authRepository.buscarUsuarioPorId.mockResolvedValue(
      usuarioAutenticacionPrueba('BROKER'),
    );

    const respuesta = await contexto.authService.refrescarSesionWeb(
      contexto.respuesta,
      crearTokenRefrescoVigente(),
    );

    expect(respuesta.datos.rol).toBe('BROKER');
    expect(contexto.respuesta.cookie).toHaveBeenCalledTimes(2);
  });

  it('HU-02-CA-04: debe exigir nuevo login cuando refresh es invalido o expiro', async () => {
    await esperarFalloApi(
      contexto.authService.refrescarSesionWeb(
        contexto.respuesta,
        'refresh-invalido',
      ),
      401,
      'La sesion expiro. Inicia sesion nuevamente',
    );
    expect(contexto.authRepository.buscarUsuarioPorId).not.toHaveBeenCalled();
  });

  it('HU-02-CA-05: debe limpiar cookie de acceso y refresco al cerrar sesion', () => {
    const respuesta = contexto.authService.cerrarSesion(contexto.respuesta);

    expect(respuesta.datos.sesion_cerrada).toBe(true);
    expect(contexto.respuesta.clearCookie).toHaveBeenCalledTimes(2);
  });
});
