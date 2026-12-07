import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, jest } from '@jest/globals';
import { ApiException } from '../../../src/common/exceptions/api.exception';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import {
  usuarioAutenticacionPrueba,
  usuarioJwtPrueba,
} from '../../soporte/datos-prueba';
import { crearMockAuthRepository } from '../../soporte/mocks-prueba';

describe('Prueba no funcional de recuperacion - RNF-29/RNF-30/RNF-31 / HU-12-HU-13-HU-19', () => {
  it('RNF-29: debe mapear errores simulados de Supabase a respuestas controladas', () => {
    const noEncontrado = ApiException.desdeSupabase({
      code: 'PGRST116',
      message: 'No rows found',
      details: null,
      hint: null,
      name: 'PostgrestError',
    } as never);
    const duplicado = ApiException.desdeSupabase({
      code: '23505',
      message: 'Duplicate key',
      details: null,
      hint: null,
      name: 'PostgrestError',
    } as never);

    expect(noEncontrado.getStatus()).toBe(HttpStatus.NOT_FOUND);
    expect(duplicado.getStatus()).toBe(HttpStatus.CONFLICT);
  });

  it('RNF-30/RNF-31 / HU-12-HU-13: debe intentar limpiar archivo subido si falla el registro posterior en base de datos', async () => {
    const authRepository = crearMockAuthRepository();
    const eliminarStorage = jest
      .fn<() => Promise<{ error: null }>>()
      .mockResolvedValue({ error: null });
    const storageBucket = {
      upload: jest
        .fn<() => Promise<{ error: null }>>()
        .mockResolvedValue({ error: null }),
      getPublicUrl: jest
        .fn<() => { data: { publicUrl: string } }>()
        .mockReturnValue({
          data: {
            publicUrl: 'https://storage.test/foto.png',
          },
        }),
      remove: eliminarStorage,
    };
    const supabaseService = {
      cliente: {
        storage: {
          from: jest
            .fn<() => typeof storageBucket>()
            .mockReturnValue(storageBucket),
        },
      },
    };
    const service = new AuthService(
      authRepository as never,
      crearConfigServicePrueba(),
      supabaseService as never,
    );

    authRepository.obtenerParaSesion.mockResolvedValue(
      usuarioAutenticacionPrueba('ADMINISTRADOR'),
    );
    authRepository.actualizarDatosSesion.mockRejectedValue(
      ApiException.solicitudInvalida('Fallo controlado al registrar metadatos'),
    );

    await esperarFalloApi(
      service.actualizarFotoPerfil(usuarioJwtPrueba('ADMINISTRADOR'), {
        originalname: 'perfil.png',
        mimetype: 'image/png',
        size: 1024,
        buffer: Buffer.from('imagen-prueba'),
      } as never),
      HttpStatus.BAD_REQUEST,
      'Fallo controlado al registrar metadatos',
    );

    expect(storageBucket.upload).toHaveBeenCalled();
    expect(eliminarStorage).toHaveBeenCalledWith([
      expect.stringContaining('usuarios/'),
    ]);
  });
});
