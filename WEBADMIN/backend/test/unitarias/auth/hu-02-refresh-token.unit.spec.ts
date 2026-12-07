import { beforeEach, describe, expect, it } from '@jest/globals';
import { crearJwtHs256 } from '../../../src/common/utils/jwt.util';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  idsPrueba,
  usuarioAutenticacionPrueba,
} from '../../soporte/datos-prueba';
import { crearAuthServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-02. Persistencia, renovacion y cierre de sesion administrativa', () => {
  let contexto: ReturnType<typeof crearAuthServiceUnitario>;

  beforeEach(() => {
    contexto = crearAuthServiceUnitario();
  });

  it('HU-02-CA-02 / RNF-06: debe renovar sesion web con token de refresco vigente', async () => {
    const tokenRefresco = crearJwtHs256<{
      sub: string;
      tipo: 'refresh';
      iat?: number;
      exp?: number;
    }>(
      {
        sub: idsPrueba.usuarioAdmin,
        tipo: 'refresh',
      },
      'secreto-refresh-pruebas-funcionales',
      '1d',
    );

    contexto.authRepository.buscarUsuarioPorId.mockResolvedValue(
      usuarioAutenticacionPrueba('ADMINISTRADOR'),
    );

    const respuesta = await contexto.authService.refrescarSesionWeb(
      contexto.respuesta,
      tokenRefresco,
    );

    expect(respuesta.datos.rol).toBe('ADMINISTRADOR');
    expect(contexto.respuesta.cookie).toHaveBeenCalledTimes(2);
  });

  it('HU-02-CA-04 / RNF-08: debe exigir login cuando el token de refresco es invalido', async () => {
    await esperarFalloApi(
      contexto.authService.refrescarSesionWeb(
        contexto.respuesta,
        'token-refresco-invalido',
      ),
      401,
      'La sesion expiro. Inicia sesion nuevamente',
    );
    expect(contexto.authRepository.buscarUsuarioPorId).not.toHaveBeenCalled();
  });
});
