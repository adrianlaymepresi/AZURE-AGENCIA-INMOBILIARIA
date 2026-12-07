import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as bcrypt from 'bcryptjs';
import { crearJwtHs256 } from '../../../src/common/utils/jwt.util';
import { AuthService } from '../../../src/modules/auth/auth.service';
import {
  crearConfigServicePrueba,
  crearRespuestaHttpPrueba,
} from '../../soporte/auth-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import { crearSupabaseFalso } from '../../soporte/supabase-falso';

type Mock = jest.Mock<(...argumentos: any[]) => any>;

const usuario = (cambios: Record<string, unknown> = {}) => ({
  id_usuario: 'u1',
  nombre_usuario: 'ADMIN1',
  contrasenia_usuario: bcrypt.hashSync('Actual#2026', 4),
  ultima_sesion_usuario: null,
  url_foto_usuario: null,
  es_activo_usuario: true,
  deleted_at: null,
  nombre_bucket_foto_usuario: null,
  ruta_foto_usuario: null,
  empleado: {
    id_empleado: 'e1',
    ci_empleado: '1234567',
    nombres_completo_empleado: 'ANA',
    apellidos_completo_empleado: 'PAZ',
    es_activo_empleado: true,
    deleted_at: null,
  },
  rol: { id_rol: 1, nombre_rol: 'ADMINISTRADOR', es_activo_rol: true },
  ...cambios,
});

const JWT = { sub: 'u1' } as never;
const PNG = {
  originalname: 'foto.png',
  mimetype: 'image/png',
  size: 10,
  buffer: Buffer.from('x'),
};

describe('AuthService - permisos, configuracion de JWT, refresco y fotos de perfil (HU-01 a HU-03, HU-31 a HU-35)', () => {
  let repositorio: Record<string, Mock>;

  const crear = (
    config: Record<string, string | boolean | undefined> = {},
    storage: Parameters<typeof crearSupabaseFalso>[1] = {},
  ) => {
    const falso = crearSupabaseFalso(undefined, storage);
    const servicio = new AuthService(
      repositorio as never,
      crearConfigServicePrueba(config),
      falso.supabaseService,
    );
    return { servicio, ...falso };
  };

  beforeEach(() => {
    repositorio = Object.fromEntries(
      [
        'buscarUsuarioPorNombreUsuario',
        'buscarUsuarioPorId',
        'obtenerParaSesion',
        'actualizarUltimaSesion',
        'actualizarDatosSesion',
      ].map((m) => [m, jest.fn<(...a: any[]) => any>()]),
    ) as Record<string, Mock>;
    repositorio.obtenerParaSesion.mockResolvedValue(usuario());
  });

  it.each([
    [
      'ADMINISTRADOR',
      {
        puede_ver_roles: true,
        puede_ver_empleados: true,
        puede_crear_usuarios: true,
        puede_cambiar_contrasenias: true,
        solo_cambiar_contrasenias_asesor: false,
      },
    ],
    [
      'BROKER',
      {
        puede_ver_roles: false,
        puede_ver_empleados: true,
        puede_crear_usuarios: true,
        puede_cambiar_contrasenias: true,
        solo_cambiar_contrasenias_asesor: false,
      },
    ],
    [
      'SECRETARIA',
      {
        puede_ver_roles: false,
        puede_ver_empleados: false,
        puede_crear_usuarios: false,
        puede_cambiar_contrasenias: true,
        solo_cambiar_contrasenias_asesor: true,
      },
    ],
  ])(
    'POSITIVO: el perfil de %s expone exactamente sus permisos de interfaz',
    async (rol, permisos) => {
      repositorio.obtenerParaSesion.mockResolvedValue(
        usuario({ rol: { id_rol: 1, nombre_rol: rol, es_activo_rol: true } }),
      );

      const perfil = await crear().servicio.obtenerPerfil(JWT);

      expect(perfil.datos.permisos).toMatchObject(permisos);
      expect(perfil.datos).not.toHaveProperty('contrasenia_usuario');
    },
  );

  it.each([
    [{ deleted_at: '2026-01-01' }],
    [{ empleado: { es_activo_empleado: false } }],
    [{ empleado: { es_activo_empleado: true, deleted_at: '2026-01-01' } }],
    [{ empleado: null }],
    [{ rol: { nombre_rol: 'ADMINISTRADOR', es_activo_rol: false } }],
    [{ rol: { es_activo_rol: true } }],
    [{ rol: null }],
  ])(
    'NEGATIVO: niega acceso WEBADMIN a un usuario con estado o rol invalido %#',
    async (cambios) => {
      repositorio.obtenerParaSesion.mockResolvedValue(usuario(cambios));

      await esperarFalloApi(
        crear().servicio.obtenerPerfil(JWT),
        401,
        'Tu usuario no tiene acceso a la WEBADMIN',
      );
    },
  );

  it.each([
    [{ es_activo_usuario: false }],
    [{ rol: { nombre_rol: 'ASESOR', es_activo_rol: false } }],
    [{ empleado: { es_activo_empleado: true, deleted_at: 'x' } }],
  ])(
    'NEGATIVO: niega acceso movil a un asesor no habilitado %#',
    async (cambios) => {
      repositorio.obtenerParaSesion.mockResolvedValue(
        usuario({
          rol: { nombre_rol: 'ASESOR', es_activo_rol: true },
          ...cambios,
        }),
      );

      await esperarFalloApi(
        crear().servicio.obtenerPerfilMovil(JWT),
        401,
        'Tu usuario no tiene acceso a la aplicacion movil',
      );
    },
  );

  it('POSITIVO: el perfil sin empleado ni rol usa valores por defecto (rol ASESOR, sexo 0)', async () => {
    repositorio.obtenerParaSesion.mockResolvedValue(
      usuario({
        empleado: { es_activo_empleado: true },
        rol: { nombre_rol: 'ASESOR', es_activo_rol: true },
      }),
    );

    const perfil = await crear().servicio.obtenerPerfilMovil(JWT);

    expect(perfil.datos).toMatchObject({
      nombre_completo: '',
      ci_empleado: '',
      sexo_empleado: '0',
      telefono_empleado: null,
      correo_electronico_empleado: null,
      rol: 'ASESOR',
    });
  });

  it.each([['entorno.jwt.accessSecret'], ['entorno.jwt.refreshSecret']])(
    'NEGATIVO: sin %s configurado el inicio de sesion se rechaza como configuracion incompleta',
    async (clave) => {
      repositorio.buscarUsuarioPorNombreUsuario.mockResolvedValue(usuario());

      await esperarFalloApi(
        crear({ [clave]: undefined }).servicio.iniciarSesion(
          { nombre_usuario: 'admin1', contrasenia: 'Actual#2026' },
          crearRespuestaHttpPrueba(),
        ),
        400,
        'La configuracion de autenticacion esta incompleta',
      );
    },
  );

  it('POSITIVO: usa duraciones por defecto si no hay expiracion configurada y normaliza el usuario a mayusculas', async () => {
    repositorio.buscarUsuarioPorNombreUsuario.mockResolvedValue(
      usuario({
        rol: { id_rol: 4, nombre_rol: 'ASESOR', es_activo_rol: true },
      }),
    );

    const sesion = await crear({
      'entorno.jwt.accessExpiresIn': undefined,
      'entorno.jwt.refreshExpiresIn': undefined,
    }).servicio.iniciarSesionMovil({
      nombre_usuario: '  asesor1 ',
      contrasenia: 'Actual#2026',
    });

    const payload = JSON.parse(
      Buffer.from(
        sesion.datos.token_acceso.split('.')[1],
        'base64url',
      ).toString(),
    );
    expect(repositorio.buscarUsuarioPorNombreUsuario).toHaveBeenCalledWith(
      'ASESOR1',
    );
    expect(payload.exp - payload.iat).toBe(30 * 60);
    expect(repositorio.actualizarUltimaSesion).toHaveBeenCalledWith(
      'u1',
      expect.any(String),
    );
  });

  it('NEGATIVO: no emite token de acceso si el usuario autenticado carece de empleado', async () => {
    repositorio.buscarUsuarioPorId.mockResolvedValue(
      usuario({
        empleado: null,
        rol: { nombre_rol: 'ASESOR', es_activo_rol: true },
      }),
    );
    const servicio = crear({
      'entorno.jwt.refreshSecret': 'secreto-refresh-pruebas-funcionales',
    }).servicio;
    const refresco = crearJwtHs256(
      { sub: 'u1', tipo: 'refresh' },
      'secreto-refresh-pruebas-funcionales',
      '1d',
    );

    await esperarFalloApi(
      servicio.refrescarSesionMovil({ token_refresco: refresco }),
      401,
      'Tu usuario no tiene acceso a la aplicacion movil',
    );
  });

  it.each([
    ['usuario inexistente', null, { sub: 'u1', tipo: 'refresh' }],
    ['tipo distinto de refresh', usuario(), { sub: 'u1', tipo: 'acceso' }],
    ['sin sujeto', usuario(), { tipo: 'refresh' }],
  ])(
    'NEGATIVO: el refresco movil rechaza %s',
    async (_caso, encontrado, payload) => {
      repositorio.buscarUsuarioPorId.mockResolvedValue(encontrado);
      const token = crearJwtHs256(
        payload as never,
        'secreto-refresh-pruebas-funcionales',
        '1d',
      );

      await esperarFalloApi(
        crear().servicio.refrescarSesionMovil({ token_refresco: token }),
        401,
        'La sesion expiro. Inicia sesion nuevamente',
      );
    },
  );

  it('NEGATIVO: el refresco web sin secreto configurado se rechaza sin consultar al usuario', async () => {
    await esperarFalloApi(
      crear({
        'entorno.jwt.refreshSecret': undefined,
      }).servicio.refrescarSesionWeb(crearRespuestaHttpPrueba(), 'token'),
      401,
    );
    expect(repositorio.buscarUsuarioPorId).not.toHaveBeenCalled();
  });

  it('POSITIVO: sube la foto web, guarda metadatos y elimina la foto anterior ignorando errores de borrado', async () => {
    repositorio.obtenerParaSesion.mockResolvedValue(
      usuario({
        nombre_bucket_foto_usuario: 'b',
        ruta_foto_usuario: 'vieja.png',
      }),
    );
    const { servicio, almacenamiento } = crear(
      {},
      { remove: async () => ({ data: null, error: { message: 'no existe' } }) },
    );

    const respuesta = await servicio.actualizarFotoPerfil(JWT, PNG);

    const datos = repositorio.actualizarDatosSesion.mock.calls[0][1] as Record<
      string,
      unknown
    >;
    expect(respuesta.mensaje).toBe('Foto de perfil actualizada correctamente');
    expect(datos).toMatchObject({
      nombre_bucket_foto_usuario: 'imagenes-usuarios',
      tipo_mime_foto_usuario: 'image/png',
      tamano_bytes_foto_usuario: 10,
    });
    expect(String(datos.ruta_foto_usuario)).toMatch(
      /^usuarios\/u1\/perfil-\d+-[0-9a-f-]+\.png$/,
    );
    expect(almacenamiento.remove).toHaveBeenCalledWith(['vieja.png']);
  });

  it('POSITIVO: si Storage no devuelve URL publica construye la URL con la base de Supabase', async () => {
    const { servicio } = crear(
      {},
      { getPublicUrl: () => ({ data: { publicUrl: '' } }) },
    );

    await servicio.actualizarFotoPerfil(JWT, PNG);

    expect(repositorio.actualizarDatosSesion.mock.calls[0][1]).toMatchObject({
      url_foto_usuario: expect.stringMatching(
        /^http:\/\/localhost:54321\/storage\/v1\/object\/public\/imagenes-usuarios\/usuarios\/u1\//,
      ),
    });
  });

  it('NEGATIVO: si falla guardar los metadatos borra el archivo recien subido (limpieza compensatoria)', async () => {
    repositorio.actualizarDatosSesion.mockRejectedValue(
      new Error('fallo de base'),
    );
    const { servicio, almacenamiento } = crear();

    await expect(servicio.actualizarFotoPerfil(JWT, PNG)).rejects.toThrow(
      'fallo de base',
    );

    const rutaSubida = almacenamiento.upload.mock.calls[0][0];
    expect(almacenamiento.remove).toHaveBeenCalledWith([rutaSubida]);
  });

  it('NEGATIVO: errores de Storage al subir, bucket no configurado y foto ausente se rechazan con 400', async () => {
    await esperarFalloApi(
      crear(
        {},
        { upload: async () => ({ data: null, error: { message: 'cuota' } }) },
      ).servicio.actualizarFotoPerfil(JWT, PNG),
      400,
      'No se pudo guardar la foto del usuario en Supabase Storage',
    );
    await esperarFalloApi(
      crear({
        'entorno.supabase.bucketImagenesUsuarios': undefined,
      }).servicio.actualizarFotoPerfil(JWT, PNG),
      400,
      'No se encontro configurado el bucket de imagenes de usuarios',
    );
    await esperarFalloApi(
      crear().servicio.actualizarFotoPerfil(JWT, undefined),
      400,
      'Debes seleccionar una imagen para continuar',
    );
  });

  it('POSITIVO: elimina la foto existente y limpia metadatos; sin foto previa solo limpia metadatos', async () => {
    repositorio.obtenerParaSesion.mockResolvedValueOnce(
      usuario({ nombre_bucket_foto_usuario: 'b', ruta_foto_usuario: 'r.png' }),
    );
    const { servicio, almacenamiento } = crear();

    await servicio.eliminarFotoPerfil(JWT);
    await servicio.eliminarFotoPerfil(JWT);

    expect(almacenamiento.remove).toHaveBeenCalledTimes(1);
    expect(repositorio.actualizarDatosSesion.mock.calls[1][1]).toMatchObject({
      url_foto_usuario: null,
      ruta_foto_usuario: null,
    });
  });

  it('NEGATIVO: si Storage falla al eliminar la foto no se limpian los metadatos', async () => {
    repositorio.obtenerParaSesion.mockResolvedValue(
      usuario({ nombre_bucket_foto_usuario: 'b', ruta_foto_usuario: 'r.png' }),
    );

    await esperarFalloApi(
      crear(
        {},
        {
          remove: async () => ({ data: null, error: { message: 'denegado' } }),
        },
      ).servicio.eliminarFotoPerfil(JWT),
      400,
      'No se pudo eliminar la foto del usuario del almacenamiento',
    );
    expect(repositorio.actualizarDatosSesion).not.toHaveBeenCalled();
  });

  it.each([
    ['BROKER', 'ADMINISTRADOR', true],
    ['SECRETARIA', 'BROKER', false],
    ['SECRETARIA', undefined, false],
  ])(
    'LIMITE: restablecimiento de contrasenia actor %s sobre objetivo %s permitido=%s',
    async (rolActor, rolObjetivo, permitido) => {
      repositorio.obtenerParaSesion
        .mockResolvedValueOnce(
          usuario({ rol: { nombre_rol: rolActor, es_activo_rol: true } }),
        )
        .mockResolvedValue(
          usuario({
            id_usuario: 'u2',
            rol: rolObjetivo
              ? { nombre_rol: rolObjetivo, es_activo_rol: true }
              : null,
          }),
        );
      const promesa = crear().servicio.restablecerContraseniaUsuario(
        JWT,
        'u2',
        {
          contrasenia_nueva: 'Otra#2026x',
          confirmar_contrasenia_nueva: 'Otra#2026x',
        },
      );

      if (permitido) {
        await expect(promesa).resolves.toMatchObject({
          mensaje: 'Contrasenia actualizada correctamente',
        });
      } else {
        await esperarFalloApi(
          promesa,
          403,
          'No tienes permisos para cambiar la contrasenia de este usuario',
        );
      }
    },
  );

  it('NEGATIVO: el restablecimiento rechaza confirmacion distinta y contrasenia igual a la actual', async () => {
    const servicio = crear().servicio;

    await esperarFalloApi(
      servicio.restablecerContraseniaUsuario(JWT, 'u2', {
        contrasenia_nueva: 'Otra#2026x',
        confirmar_contrasenia_nueva: 'Otra#2026y',
      }),
      400,
      'La confirmacion de la contrasenia no coincide',
    );
    await esperarFalloApi(
      servicio.restablecerContraseniaUsuario(JWT, 'u2', {
        contrasenia_nueva: 'Actual#2026',
        confirmar_contrasenia_nueva: 'Actual#2026',
      }),
      400,
      'La nueva contrasenia debe ser diferente a la actual',
    );
  });

  it('POSITIVO: el asesor cambia su contrasenia movil y la nueva queda hasheada', async () => {
    repositorio.obtenerParaSesion.mockResolvedValue(
      usuario({ rol: { nombre_rol: 'ASESOR', es_activo_rol: true } }),
    );

    await crear().servicio.cambiarContraseniaMovil(JWT, {
      contrasenia_actual: 'Actual#2026',
      contrasenia_nueva: 'Nueva#2027',
      confirmar_contrasenia_nueva: 'Nueva#2027',
    });

    const hash = (
      repositorio.actualizarDatosSesion.mock.calls[0][1] as {
        contrasenia_usuario: string;
      }
    ).contrasenia_usuario;
    expect(await bcrypt.compare('Nueva#2027', hash)).toBe(true);
  });
});
