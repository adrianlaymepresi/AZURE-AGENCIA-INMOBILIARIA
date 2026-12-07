import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { lastValueFrom, of } from 'rxjs';
import configuracionEntorno from '../../../src/common/config/configuracion.entorno';
import { SupabaseService } from '../../../src/common/database/supabase.service';
import { ApiException } from '../../../src/common/exceptions/api.exception';
import { FiltroGlobalExcepciones } from '../../../src/common/filters/filtro-global-excepciones';
import { JwtAuthGuard } from '../../../src/common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../src/common/guards/roles.guard';
import { RespuestaInterceptor } from '../../../src/common/interceptors/respuesta.interceptor';
import {
  LIMITE_IMAGEN_PERFIL_MOVIL_BYTES,
  obtenerExtensionArchivo,
  obtenerNombreArchivoSinExtension,
  validarArchivoDocumento,
  validarArchivoImagen,
} from '../../../src/common/utils/archivos.util';
import {
  construirOpcionesCookieSesion,
  construirOpcionesLimpiarCookie,
  escribirCookieAcceso,
  limpiarCookiesAutenticacion,
} from '../../../src/common/utils/cookies.util';
import { obtenerFechaHoraActualLaPaz } from '../../../src/common/utils/fechas.util';
import {
  convertirDuracionAMilisegundos,
  crearJwtHs256,
  verificarJwtHs256,
} from '../../../src/common/utils/jwt.util';
import { paginarColeccion } from '../../../src/common/utils/paginacion.util';
import { transformarTextoEspacios } from '../../../src/common/utils/textos.util';
import {
  construirContraseniaInicial,
  construirNombreUsuario,
  construirRolVisiblePorSexo,
  esSexoFemenino,
} from '../../../src/common/utils/usuario.util';
import { crearExcepcionValidacion } from '../../../src/common/utils/validacion.util';
import {
  crearConfigServicePrueba,
  crearRespuestaHttpPrueba,
} from '../../soporte/auth-prueba';
import { esperarFalloApiSincrono } from '../../soporte/assertions-prueba';

const contextoHttp = (request: Record<string, unknown>) =>
  ({
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => request }),
  }) as unknown as ExecutionContext;

describe('Configuracion de entorno real (configuracion.entorno)', () => {
  const respaldo = { ...process.env };

  afterEach(() => {
    for (const clave of Object.keys(process.env)) {
      if (!(clave in respaldo)) {
        delete process.env[clave];
      }
    }
    Object.assign(process.env, respaldo);
  });

  it('POSITIVO: sin variables opcionales aplica los valores por defecto documentados', () => {
    for (const clave of [
      'NODE_ENV',
      'PUERTO',
      'PORT',
      'FRONTEND_URL',
      'FRONTEND_URL_PRODUCCION',
      'FRONTEND_URLS',
      'JWT_ACCESS_EXPIRES_IN',
      'JWT_REFRESH_EXPIRES_IN',
      'COOKIE_ACCESS_TOKEN',
      'COOKIE_REFRESH_TOKEN',
      'COOKIE_DOMAIN',
      'COOKIE_SECURE',
      'COOKIE_SAME_SITE',
      'GOOGLE_MAPS_REGION',
      'GOOGLE_MAPS_LANGUAGE',
      'OPEN_STREET_MAP_NOMINATIM_URL',
      'OPEN_STREET_MAP_USER_AGENT',
    ]) {
      delete process.env[clave];
    }

    const entorno = configuracionEntorno();

    expect(entorno).toMatchObject({
      nodeEnv: 'development',
      puerto: 3001,
      frontendUrl: 'http://localhost:3000',
      jwt: { accessExpiresIn: '30m', refreshExpiresIn: '1d' },
      cookies: {
        accessToken: 'token_acceso',
        refreshToken: 'token_refresco',
        domain: '',
        secure: false,
        sameSite: 'lax',
      },
      googleMaps: { region: 'bo', language: 'es' },
      openStreetMap: {
        nominatimUrl: 'https://nominatim.openstreetmap.org',
        userAgent: 'SistemaInmobiliarioWEBADMIN/1.0',
      },
    });
  });

  it('POSITIVO: prioriza PUERTO sobre PORT, interpreta COOKIE_SECURE y usa PORT si PUERTO no es numerico', () => {
    Object.assign(process.env, {
      PUERTO: '4100',
      PORT: '4200',
      COOKIE_SECURE: 'true',
      NODE_ENV: 'production',
    });
    const conPuerto = configuracionEntorno();
    Object.assign(process.env, { PUERTO: 'abc', COOKIE_SECURE: 'si' });
    const puertoInvalido = configuracionEntorno();
    delete process.env.PUERTO;
    const conPort = configuracionEntorno();

    expect(conPuerto).toMatchObject({
      puerto: 4100,
      nodeEnv: 'production',
      cookies: { secure: true },
    });
    expect(puertoInvalido).toMatchObject({
      puerto: 3001,
      cookies: { secure: false },
    });
    expect(conPort.puerto).toBe(4200);
  });
});

describe('Cookies de sesion en desarrollo y produccion (HU-02)', () => {
  it('POSITIVO: en produccion fuerza Secure, SameSite=None y omite el dominio configurado', () => {
    const config = crearConfigServicePrueba({
      'entorno.nodeEnv': 'production',
      'entorno.cookies.secure': false,
      'entorno.cookies.sameSite': 'lax',
      'entorno.cookies.domain': 'legacy.test',
    });

    expect(construirOpcionesCookieSesion(config, 1000)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      domain: undefined,
      path: '/',
      maxAge: 1000,
    });
    expect(construirOpcionesLimpiarCookie(config)).toMatchObject({
      secure: true,
      sameSite: 'none',
      domain: undefined,
    });
  });

  it.each([
    [' STRICT ', 'strict'],
    ['None', 'none'],
    ['invalido', 'lax'],
    [undefined, 'lax'],
  ])(
    'LIMITE: fuera de produccion normaliza SameSite %p a %p',
    (valor, esperado) => {
      const opciones = construirOpcionesCookieSesion(
        crearConfigServicePrueba({ 'entorno.cookies.sameSite': valor }),
        1,
      );

      expect(opciones.sameSite).toBe(esperado);
    },
  );

  it.each([
    ['legacy.test', 'legacy.test'],
    ['localhost', undefined],
    ['127.0.0.1', undefined],
    ['undefined', undefined],
    ['   ', undefined],
  ])(
    'LIMITE: el dominio %p de desarrollo se resuelve como %p',
    (dominio, esperado) => {
      expect(
        construirOpcionesCookieSesion(
          crearConfigServicePrueba({ 'entorno.cookies.domain': dominio }),
          1,
        ).domain,
      ).toBe(esperado);
    },
  );

  it('POSITIVO: Secure de desarrollo sigue la configuracion y por defecto es false', () => {
    expect(
      construirOpcionesCookieSesion(
        crearConfigServicePrueba({ 'entorno.cookies.secure': true }),
        1,
      ).secure,
    ).toBe(true);
    expect(
      construirOpcionesCookieSesion(
        crearConfigServicePrueba({ 'entorno.cookies.secure': undefined }),
        1,
      ).secure,
    ).toBe(false);
  });

  it('NEGATIVO: escribir cookie sin nombre configurado lanza error controlado; limpiar sin nombre no hace nada', () => {
    const config = crearConfigServicePrueba({
      'entorno.cookies.accessToken': undefined,
      'entorno.cookies.refreshToken': undefined,
      'entorno.jwt.accessExpiresIn': undefined,
    });
    const respuesta = crearRespuestaHttpPrueba();

    esperarFalloApiSincrono(
      () => escribirCookieAcceso(respuesta, config, 'token'),
      400,
      'La configuracion de autenticacion esta incompleta',
    );
    limpiarCookiesAutenticacion(respuesta, config);
    expect(respuesta.clearCookie).not.toHaveBeenCalled();
  });

  it('POSITIVO: sin duracion configurada la cookie de acceso dura 30 minutos', () => {
    const respuesta = crearRespuestaHttpPrueba();

    escribirCookieAcceso(
      respuesta,
      crearConfigServicePrueba({ 'entorno.jwt.accessExpiresIn': undefined }),
      'token',
    );

    expect(respuesta.cookie).toHaveBeenCalledWith(
      'token_acceso',
      'token',
      expect.objectContaining({ maxAge: 30 * 60 * 1000 }),
    );
  });
});

describe('JWT HS256 propio (HU-02, HU-32, seguridad)', () => {
  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2027-01-01T00:00:00.000Z'),
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'],
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    ['500ms', 500],
    ['45s', 45000],
    ['2H', 7200000],
    ['7d', 604800000],
    ['abc', 86400000],
  ])(
    'LIMITE: convierte la duracion %s a %d ms (formato invalido usa 1 dia)',
    (duracion, esperado) => {
      expect(convertirDuracionAMilisegundos(duracion)).toBe(esperado);
    },
  );

  it('LIMITE: un token es valido 1 segundo antes de expirar y deja de serlo exactamente al expirar', () => {
    const token = crearJwtHs256({ sub: 'u1' }, 'secreto', '60s');

    jest.setSystemTime(new Date('2027-01-01T00:00:59.000Z'));
    expect(verificarJwtHs256(token, 'secreto')).toMatchObject({ sub: 'u1' });
    jest.setSystemTime(new Date('2027-01-01T00:01:00.000Z'));
    expect(verificarJwtHs256(token, 'secreto')).toBeNull();
  });

  it.each([
    ['malformado con dos partes', 'a.b'],
    ['firma de otra longitud', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.corta'],
  ])('NEGATIVO: rechaza token %s', (_caso, token) => {
    expect(verificarJwtHs256(token, 'secreto')).toBeNull();
  });

  it('NEGATIVO: rechaza firma con otro secreto, cuerpo no JSON firmado y payload sin expiracion', () => {
    const firmar = (cuerpo: string) => {
      const encabezado = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString(
        'base64url',
      );
      const cuerpoCodificado = Buffer.from(cuerpo).toString('base64url');
      const { createHmac } = require('crypto') as typeof import('crypto');
      const firma = createHmac('sha256', 'secreto')
        .update(`${encabezado}.${cuerpoCodificado}`)
        .digest('base64url');
      return `${encabezado}.${cuerpoCodificado}.${firma}`;
    };

    expect(
      verificarJwtHs256(crearJwtHs256({ sub: 'u1' }, 'otro', '1h'), 'secreto'),
    ).toBeNull();
    expect(verificarJwtHs256(firmar('no-json'), 'secreto')).toBeNull();
    expect(verificarJwtHs256(firmar('{"sub":"u1"}'), 'secreto')).toBeNull();
  });
});

describe('Guards globales de autenticacion y roles', () => {
  const reflectorPublico = (valor: unknown) =>
    ({ getAllAndOverride: () => valor }) as unknown as Reflector;

  it('POSITIVO: JwtAuthGuard prioriza Bearer sobre cookie y acepta encabezado en arreglo', () => {
    const guard = new JwtAuthGuard(
      reflectorPublico(false),
      crearConfigServicePrueba(),
    );
    const token = crearJwtHs256(
      { sub: 'u1', nombre_rol: 'ASESOR' },
      'secreto-access-pruebas-funcionales',
      '30m',
    );
    const request: Record<string, unknown> = {
      headers: { authorization: [`bearer ${token}`] },
      cookies: { token_acceso: 'invalido' },
    };

    expect(guard.canActivate(contextoHttp(request))).toBe(true);
    expect(request.usuario).toMatchObject({ sub: 'u1' });
  });

  it.each([
    [{ headers: { authorization: 'Basic abc' } }],
    [{ headers: { authorization: 'Bearer    ' } }],
    [{ headers: {} }],
    [{}],
  ])(
    'NEGATIVO: JwtAuthGuard rechaza esquemas no Bearer o ausencia de token %#',
    (request) => {
      const guard = new JwtAuthGuard(
        reflectorPublico(undefined),
        crearConfigServicePrueba(),
      );

      esperarFalloApiSincrono(
        () => guard.canActivate(contextoHttp(request)),
        401,
        'Debes iniciar sesion para continuar',
      );
    },
  );

  it('NEGATIVO: sin nombre de cookie ni secreto configurado rechaza incluso con cookie presente', () => {
    const guard = new JwtAuthGuard(
      reflectorPublico(false),
      crearConfigServicePrueba({
        'entorno.cookies.accessToken': undefined,
        'entorno.jwt.accessSecret': undefined,
      }),
    );

    esperarFalloApiSincrono(
      () => guard.canActivate(contextoHttp({ cookies: { token_acceso: 'x' } })),
      401,
      'Debes iniciar sesion para continuar',
    );
  });

  it('POSITIVO: RolesGuard permite rutas sin roles y NEGATIVO: rechaza solicitudes sin usuario', () => {
    expect(
      new RolesGuard(reflectorPublico([])).canActivate(contextoHttp({})),
    ).toBe(true);
    esperarFalloApiSincrono(
      () =>
        new RolesGuard(reflectorPublico(['ADMINISTRADOR'])).canActivate(
          contextoHttp({}),
        ),
      403,
      'No tienes permisos para realizar esta accion',
    );
  });
});

describe('Respuestas, errores y validacion estandar de la API', () => {
  const crearHost = () => {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    return {
      host: {
        switchToHttp: () => ({ getResponse: () => ({ status }) }),
      } as never,
      status,
      json,
    };
  };

  it('NEGATIVO: un error no HTTP se responde como 500 sin filtrar el mensaje interno', () => {
    const { host, status, json } = crearHost();

    new FiltroGlobalExcepciones().catch(
      new Error('detalle interno secreto'),
      host,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      exito: false,
      mensaje: 'Ocurrio un error inesperado',
      errores: undefined,
    });
  });

  it.each([
    [new HttpException('texto plano', 418), 'texto plano', undefined],
    [
      new HttpException({ message: ['a', 'b'] }, 400),
      'Ocurrio un error inesperado',
      ['a', 'b'],
    ],
    [
      new HttpException({ message: 'mensaje nest' }, 400),
      'mensaje nest',
      'mensaje nest',
    ],
  ])(
    'LIMITE: normaliza distintas formas de HttpException %#',
    (excepcion, mensaje, errores) => {
      expect(ApiException.obtenerPayload(excepcion)).toEqual({
        mensaje,
        errores,
      });
    },
  );

  it.each([
    [{ code: 'PGRST116', message: 'x', details: '' }, 404],
    [{ code: '23505', message: 'x', details: '' }, 409],
    [{ code: '23503', message: 'x', details: 'fk' }, 400],
    [{ code: 'XX', message: '', details: '' }, 500],
  ])(
    'LIMITE: mapea el codigo de Supabase %j al estado HTTP %d',
    (error, estado) => {
      const excepcion = ApiException.desdeSupabase(error as never);

      expect(excepcion.getStatus()).toBe(estado);
      if (estado === 500) {
        expect(ApiException.obtenerPayload(excepcion).mensaje).toBe(
          'Ocurrio un error inesperado',
        );
      }
    },
  );

  it('POSITIVO: los constructores con mensaje por defecto devuelven estados correctos', () => {
    expect(ApiException.noEncontrado().getStatus()).toBe(HttpStatus.NOT_FOUND);
    expect(ApiException.conflicto().getStatus()).toBe(HttpStatus.CONFLICT);
    expect(ApiException.noAutorizado().getStatus()).toBe(
      HttpStatus.UNAUTHORIZED,
    );
    expect(ApiException.prohibido().getStatus()).toBe(HttpStatus.FORBIDDEN);
  });

  it('POSITIVO: el interceptor respeta el mensaje propio, usa el mensaje por defecto y envuelve valores sin datos', async () => {
    const interceptor = new RespuestaInterceptor();
    const ejecutar = (valor: unknown) =>
      lastValueFrom(
        interceptor.intercept(
          {} as never,
          { handle: () => of(valor) } as never,
        ),
      );

    expect(await ejecutar({ mensaje: 'Hecho', datos: 1 })).toEqual({
      exito: true,
      mensaje: 'Hecho',
      datos: 1,
    });
    expect(await ejecutar({ datos: 2 })).toEqual({
      exito: true,
      mensaje: 'Operacion realizada correctamente',
      datos: 2,
    });
    expect(await ejecutar(null)).toEqual({
      exito: true,
      mensaje: 'Operacion realizada correctamente',
      datos: null,
    });
  });

  it('POSITIVO: la excepcion de validacion aplana errores anidados con ruta del campo', () => {
    const excepcion = crearExcepcionValidacion([
      {
        property: 'padre',
        constraints: undefined,
        children: [
          {
            property: 'hijo',
            constraints: { isString: 'debe ser texto' },
            children: [],
          },
        ],
      },
      { property: 'simple', constraints: { isInt: 'entero' } },
    ] as never);

    expect(excepcion).toBeInstanceOf(BadRequestException);
    expect(excepcion.getResponse()).toEqual({
      mensaje: 'Hay campos con informacion invalida',
      errores: [
        { campo: 'padre.hijo', mensajes: ['debe ser texto'] },
        { campo: 'simple', mensajes: ['entero'] },
      ],
    });
  });
});

describe('Utilidades de archivos, usuarios, textos, fechas y paginacion', () => {
  it.each([
    ['sin archivo opcional', undefined, false, undefined],
    [
      'foto movil de 1 MiB exacto',
      { mimetype: 'image/avif', size: LIMITE_IMAGEN_PERFIL_MOVIL_BYTES },
      true,
      undefined,
    ],
  ])(
    'POSITIVO: validarArchivoImagen acepta %s',
    (_caso, archivo, obligatorio, _x) => {
      expect(() =>
        validarArchivoImagen(
          archivo as never,
          obligatorio,
          LIMITE_IMAGEN_PERFIL_MOVIL_BYTES,
        ),
      ).not.toThrow();
    },
  );

  it('NEGATIVO: validarArchivoDocumento rechaza ausencia obligatoria y acepta ausencia opcional y XLSX', () => {
    esperarFalloApiSincrono(
      () => validarArchivoDocumento(undefined),
      400,
      'Debes seleccionar un documento para continuar',
    );
    expect(() => validarArchivoDocumento(undefined, false)).not.toThrow();
    expect(() =>
      validarArchivoDocumento({
        mimetype:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        size: 5 * 1024 * 1024,
      } as never),
    ).not.toThrow();
  });

  it.each([
    ['foto.JPEG', 'image/jpeg', 'jpeg'],
    ['archivo', 'image/png', 'png'],
    ['raro.@@', 'application/pdf', 'pdf'],
    ['desconocido', 'text/plain', 'bin'],
  ])('LIMITE: la extension de %s (%s) es %s', (nombre, mime, extension) => {
    expect(obtenerExtensionArchivo(nombre, mime)).toBe(extension);
  });

  it('POSITIVO: obtiene el nombre sin extension conservando puntos internos', () => {
    expect(obtenerNombreArchivoSinExtension('plano.v2.pdf')).toBe('plano.v2');
    expect(obtenerNombreArchivoSinExtension('sinextension')).toBe(
      'sinextension',
    );
  });

  it.each([
    ['ADMINISTRADOR', '1', 'ADMINISTRADORA'],
    ['ADMINISTRADOR', 0, 'ADMINISTRADOR'],
    ['secretaria', true, 'SECRETARIA'],
    ['SECRETARIA', '0', 'SECRETARIO'],
    ['ASESOR', 1, 'ASESORA'],
    ['ASESOR', null, 'ASESOR'],
    ['BROKER', '1', 'BROKER'],
  ])(
    'POSITIVO: el rol %s con sexo %p se muestra como %s',
    (rol, sexo, esperado) => {
      expect(construirRolVisiblePorSexo(rol, sexo)).toBe(esperado);
    },
  );

  it('POSITIVO: construye nombre de usuario sin tildes ni simbolos y la contrasenia inicial con rol visible', () => {
    expect(construirNombreUsuario('  José-María ', 'Ñuñez  Paz', '123')).toBe(
      'JOSENUNEZ123',
    );
    expect(construirNombreUsuario('', '', '9')).toBe('9');
    expect(construirContraseniaInicial('123', 'ASESOR', '1')).toBe(
      '123ASESORA',
    );
    expect(esSexoFemenino(undefined)).toBe(false);
  });

  it('POSITIVO: transforma solo textos y la hora actual de La Paz se calcula con desfase -4', () => {
    jest.useFakeTimers({
      now: new Date('2027-01-01T03:05:00.000Z'),
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'],
    });
    try {
      expect(transformarTextoEspacios(5)).toBe(5);
      expect(obtenerFechaHoraActualLaPaz()).toEqual({
        fecha: '2026-12-31',
        hora: '23:05',
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('LIMITE: paginarColeccion usa pagina 1 y limite 10 por defecto y acota el limite a 50', () => {
    const registros = Array.from({ length: 60 }, (_, i) => i);

    expect(paginarColeccion(registros, {}).registros).toHaveLength(10);
    expect(
      paginarColeccion(registros, { pagina: 0, limite: 100 }).paginacion,
    ).toMatchObject({
      pagina: 1,
      limite: 50,
      totalPaginas: 2,
      tieneSiguiente: true,
    });
  });
});

describe('SupabaseService - cliente perezoso y configuracion incompleta', () => {
  it('NEGATIVO: falla si falta URL o clave y POSITIVO: crea el cliente una sola vez', () => {
    expect(
      () =>
        new SupabaseService(
          crearConfigServicePrueba({ 'entorno.supabase.url': undefined }),
        ).cliente,
    ).toThrow('La configuracion de Supabase esta incompleta');

    const servicio = new SupabaseService(
      crearConfigServicePrueba({
        'entorno.supabase.url': 'http://127.0.0.1:9',
        'entorno.supabase.secretKey': 'clave-ficticia',
      }),
    );
    expect(servicio.cliente).toBe(servicio.cliente);
  });
});
