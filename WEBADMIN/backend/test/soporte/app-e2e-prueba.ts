import { ConfigService } from '@nestjs/config';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { INestApplication, Provider, Type } from '@nestjs/common';
import { configurarAplicacion } from '../../src/configurar-aplicacion';
import { ROLES_SISTEMA } from '../../src/common/constants/roles.constant';
import type { RolSistema } from '../../src/common/constants/roles.constant';
import { JwtAuthGuard } from '../../src/common/guards/jwt-auth.guard';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import { crearJwtHs256 } from '../../src/common/utils/jwt.util';
import { crearConfigServicePrueba } from './auth-prueba';
import { idsPrueba } from './datos-prueba';

const accessSecret = 'secreto-access-pruebas-funcionales';
const refreshSecret = 'secreto-refresh-pruebas-funcionales';

export async function crearAppE2EPrueba(opciones: {
  controllers: Array<Type<unknown>>;
  providers: Provider[];
  usarGuards?: boolean;
  configSobreescritura?: Record<string, string | boolean | undefined>;
}) {
  const providersBase: Provider[] = [
    {
      provide: ConfigService,
      useValue: crearConfigServicePrueba(opciones.configSobreescritura),
    },
    Reflector,
  ];

  if (opciones.usarGuards ?? true) {
    providersBase.push(
      {
        provide: APP_GUARD,
        useClass: JwtAuthGuard,
      },
      {
        provide: APP_GUARD,
        useClass: RolesGuard,
      },
    );
  }

  const modulo: TestingModule = await Test.createTestingModule({
    controllers: opciones.controllers,
    providers: [...providersBase, ...opciones.providers],
  }).compile();

  const app = modulo.createNestApplication();
  configurarAplicacion(app);
  await app.init();

  return app;
}

export async function cerrarAppE2E(app?: INestApplication) {
  if (app) {
    await app.close();
  }
}

export function crearTokenAccesoE2E(
  rol: RolSistema = ROLES_SISTEMA.ADMINISTRADOR,
) {
  const idUsuario =
    rol === ROLES_SISTEMA.ASESOR
      ? idsPrueba.usuarioAsesor
      : idsPrueba.usuarioAdmin;
  const idEmpleado =
    rol === ROLES_SISTEMA.ASESOR
      ? idsPrueba.empleadoAsesor
      : idsPrueba.empleadoAdmin;

  return crearJwtHs256(
    {
      sub: idUsuario,
      id_usuario: idUsuario,
      id_empleado: idEmpleado,
      nombre_usuario: `${rol}PRUEBA`,
      id_rol:
        rol === ROLES_SISTEMA.ADMINISTRADOR
          ? 1
          : rol === ROLES_SISTEMA.BROKER
            ? 2
            : rol === ROLES_SISTEMA.SECRETARIA
              ? 3
              : 4,
      nombre_rol: rol,
    },
    accessSecret,
    '30m',
  );
}

export function crearTokenRefrescoE2E(idUsuario = idsPrueba.usuarioAdmin) {
  return crearJwtHs256(
    {
      sub: idUsuario,
      tipo: 'refresh',
    },
    refreshSecret,
    '1d',
  );
}

export function crearCookieAccesoE2E(
  rol: RolSistema = ROLES_SISTEMA.ADMINISTRADOR,
) {
  return `token_acceso=${crearTokenAccesoE2E(rol)}`;
}

export function crearCookieRefrescoE2E(idUsuario = idsPrueba.usuarioAdmin) {
  return `token_refresco=${crearTokenRefrescoE2E(idUsuario)}`;
}

export function contieneSetCookie(
  cookies: string[] | string | undefined,
  nombre: string,
) {
  const lista = Array.isArray(cookies) ? cookies : cookies ? [cookies] : [];
  return lista.some((cookie) => cookie.startsWith(`${nombre}=`));
}

export function crearArchivoBufferE2E(contenido = 'archivo-prueba') {
  return Buffer.from(contenido);
}
