import { describe, expect, it } from '@jest/globals';
import { validarEntorno } from '../../../src/common/config/esquema.entorno';
import { construirOpcionesCookieSesion } from '../../../src/common/utils/cookies.util';
import { convertirDuracionAMilisegundos } from '../../../src/common/utils/jwt.util';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import { VARIABLES_FICTICIAS_SIN_PERSISTENCIA } from '../../soporte/app-modulo-completo';

describe('Prueba no funcional de instalacion/ejecucion - RNF-04/RNF-08/RNF-11 configuracion minima', () => {
  it('RNF-11 POSITIVO: el validador real de produccion acepta una configuracion ficticia completa con secretos JWT diferentes', () => {
    const variables = { ...VARIABLES_FICTICIAS_SIN_PERSISTENCIA };

    expect(validarEntorno(variables)).toBe(variables);
  });

  it('RNF-04/RNF-08: debe convertir expiracion 1d a cookie persistente con path raiz', () => {
    const duracionMs = convertirDuracionAMilisegundos('1d');
    const opciones = construirOpcionesCookieSesion(
      crearConfigServicePrueba({
        'entorno.cookies.domain': 'localhost',
        'entorno.cookies.sameSite': 'lax',
      }),
      duracionMs,
    );

    expect(duracionMs).toBe(24 * 60 * 60 * 1000);
    expect(opciones).toMatchObject({
      httpOnly: true,
      path: '/',
      maxAge: duracionMs,
      sameSite: 'lax',
    });
    expect(opciones.domain).toBeUndefined();
  });

  it('RNF-11 NEGATIVO: el validador real reporta todas las variables obligatorias faltantes, incluidos buckets y Maps', () => {
    expect(() =>
      validarEntorno({
        JWT_ACCESS_SECRET: 'access-secreto-prueba',
        JWT_ACCESS_EXPIRES_IN: '30m',
      }),
    ).toThrow(
      'Faltan variables de entorno requeridas: JWT_REFRESH_SECRET, SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_STORAGE_BUCKET_IMAGENES, SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS, SUPABASE_STORAGE_BUCKET_DOCUMENTOS, SUPABASE_STORAGE_BUCKET_CONFIGURACIONES, GOOGLE_MAPS_API_KEY',
    );
  });

  it('RNF-11 NEGATIVO: el validador real rechaza secretos JWT de acceso y refresco iguales', () => {
    expect(() =>
      validarEntorno({
        ...VARIABLES_FICTICIAS_SIN_PERSISTENCIA,
        JWT_REFRESH_SECRET:
          VARIABLES_FICTICIAS_SIN_PERSISTENCIA.JWT_ACCESS_SECRET,
      }),
    ).toThrow('JWT_ACCESS_SECRET y JWT_REFRESH_SECRET deben ser diferentes');
  });
});
