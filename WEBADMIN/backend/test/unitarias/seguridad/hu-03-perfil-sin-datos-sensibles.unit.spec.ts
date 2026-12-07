import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  usuarioAutenticacionPrueba,
  usuarioJwtPrueba,
} from '../../soporte/datos-prueba';
import { contieneDatoSensible } from '../../soporte/seguridad-prueba';
import { crearAuthServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-03/HU-33. Perfil sin datos sensibles', () => {
  let contexto: ReturnType<typeof crearAuthServiceUnitario>;

  beforeEach(() => {
    contexto = crearAuthServiceUnitario();
  });

  it('HU-03-CA-01 / RNF-18: debe devolver perfil administrativo sin contrasenia, hash ni tokens', async () => {
    contexto.authRepository.obtenerParaSesion.mockResolvedValue(
      usuarioAutenticacionPrueba('BROKER'),
    );

    const respuesta = await contexto.authService.obtenerPerfil(
      usuarioJwtPrueba('BROKER'),
    );

    expect(respuesta.datos.rol).toBe('BROKER');
    expect(contieneDatoSensible(respuesta)).toBe(false);
  });

  it('HU-33-CA-02 / RNF-18: debe bloquear perfil movil cuando el rol no es ASESOR', async () => {
    contexto.authRepository.obtenerParaSesion.mockResolvedValue(
      usuarioAutenticacionPrueba('SECRETARIA'),
    );

    await esperarFalloApi(
      contexto.authService.obtenerPerfilMovil(usuarioJwtPrueba('SECRETARIA')),
      401,
      'Tu usuario no tiene acceso a la aplicacion movil',
    );
  });
});
