import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import request from 'supertest';
import { configurarAplicacion } from '../../../src/configurar-aplicacion';
import { ApiException } from '../../../src/common/exceptions/api.exception';
import { AuthController } from '../../../src/modules/auth/auth.controller';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { VisitasController } from '../../../src/modules/visitas/visitas.controller';
import { VisitasService } from '../../../src/modules/visitas/visitas.service';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import {
  idsPrueba,
  usuarioAutenticacionPrueba,
  usuarioJwtPrueba,
} from '../../soporte/datos-prueba';
import { crearMockAuthRepository } from '../../soporte/mocks-prueba';

describe('Prueba funcional de interfaz API - HU-01/HU-31/HU-40/HU-33 contratos de respuesta', () => {
  let app: INestApplication;
  let authServiceMock: Record<'iniciarSesion' | 'iniciarSesionMovil', any>;
  let visitasServiceMock: Record<'crearMovil', any>;

  beforeEach(async () => {
    authServiceMock = {
      iniciarSesion: jest.fn(),
      iniciarSesionMovil: jest.fn(),
    };
    visitasServiceMock = {
      crearMovil: jest.fn(),
    };

    const modulo: TestingModule = await Test.createTestingModule({
      controllers: [AuthController, VisitasController],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
          provide: VisitasService,
          useValue: visitasServiceMock,
        },
        {
          provide: ConfigService,
          useValue: crearConfigServicePrueba(),
        },
      ],
    }).compile();

    app = modulo.createNestApplication();
    configurarAplicacion(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('HU-01-CA-03: debe responder 401 controlado sin revelar datos sensibles ante credenciales administrativas invalidas', async () => {
    authServiceMock.iniciarSesion.mockRejectedValue(
      ApiException.noAutorizado('Usuario o contrasenia incorrectos'),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: 'NOEXISTE',
        contrasenia: 'Incorrecta123*',
      })
      .expect(401);

    expect(respuesta.body).toMatchObject({
      exito: false,
      mensaje: 'Usuario o contrasenia incorrectos',
    });
    expect(JSON.stringify(respuesta.body)).not.toContain('hash');
    expect(JSON.stringify(respuesta.body)).not.toContain('token_acceso');
  });

  it('HU-31-CA-02: debe rechazar por API el inicio movil de roles administrativos', async () => {
    authServiceMock.iniciarSesionMovil.mockRejectedValue(
      ApiException.noAutorizado(
        'Tu usuario no tiene acceso a la aplicacion movil',
      ),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/movil/iniciar-sesion')
      .send({
        nombre_usuario: 'ADMINPRUEBA',
        contrasenia: 'Temporal123*',
      })
      .expect(401);

    expect(respuesta.body).toMatchObject({
      exito: false,
      mensaje: 'Tu usuario no tiene acceso a la aplicacion movil',
    });
  });

  it('HU-40-CA-06: debe validar estructura de entrada y rechazar duracion movil no permitida', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/api/visitas/movil')
      .send({
        id_propiedad: idsPrueba.propiedad,
        fecha_cita: '2026-06-01',
        hora_inicio_cita: '10:00',
        duracion_minutos_cita: 15,
        lugar_encuentro_cita: 'Recepcion principal',
      })
      .expect(400);

    expect(respuesta.body).toMatchObject({
      exito: false,
      mensaje: 'Hay campos con informacion invalida',
    });
    expect(visitasServiceMock.crearMovil).not.toHaveBeenCalled();
  });

  it('HU-33-CA-01: debe construir perfil movil sin contrasenia, hash ni tokens internos', async () => {
    const authRepository = crearMockAuthRepository();
    const authServiceReal = new AuthService(
      authRepository as never,
      crearConfigServicePrueba(),
      {} as never,
    );

    authRepository.obtenerParaSesion.mockResolvedValue(
      usuarioAutenticacionPrueba('ASESOR'),
    );

    const respuesta = await authServiceReal.obtenerPerfilMovil(
      usuarioJwtPrueba('ASESOR'),
    );
    const cuerpo = JSON.stringify(respuesta.datos);

    expect(respuesta.datos).toMatchObject({
      id_usuario: idsPrueba.usuarioAsesor,
      nombre_usuario: 'ASESORPRUEBA',
      rol: 'ASESOR',
    });
    expect(cuerpo).not.toContain('contrasenia_usuario');
    expect(cuerpo).not.toContain('hash-no-debe-salir');
    expect(cuerpo).not.toContain('token_acceso');
    expect(cuerpo).not.toContain('token_refresco');
  });
});
