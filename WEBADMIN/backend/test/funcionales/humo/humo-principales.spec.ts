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
import { AuthController } from '../../../src/modules/auth/auth.controller';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { PublicoController } from '../../../src/modules/publico/publico.controller';
import { PublicoService } from '../../../src/modules/publico/publico.service';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import {
  idsPrueba,
  usuarioAutenticacionPrueba,
} from '../../soporte/datos-prueba';

describe('Prueba funcional de humo - HU-01/HU-23/HU-31 entradas principales', () => {
  let app: INestApplication;
  let authService: Record<'iniciarSesion' | 'iniciarSesionMovil', any>;
  let publicoService: Record<'listarPropiedades', any>;

  beforeEach(async () => {
    authService = {
      iniciarSesion: jest.fn(),
      iniciarSesionMovil: jest.fn(),
    };
    publicoService = {
      listarPropiedades: jest.fn(),
    };

    const modulo: TestingModule = await Test.createTestingModule({
      controllers: [AuthController, PublicoController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
        {
          provide: PublicoService,
          useValue: publicoService,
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

  it('HU-01-CA-01: debe exponer el acceso administrativo para usuario interno activo y rol permitido', async () => {
    authService.iniciarSesion.mockResolvedValue({
      mensaje: 'Sesion iniciada correctamente',
      datos: {
        id_usuario: idsPrueba.usuarioBroker,
        nombre_usuario: 'BROKERPRUEBA',
        nombre_completo: 'BROKER PRUEBA',
        rol: 'BROKER',
        ci_empleado: '12121212',
      },
    });

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: 'BROKERPRUEBA',
        contrasenia: 'Temporal123*',
      })
      .expect(201);

    expect(respuesta.body).toMatchObject({
      exito: true,
      datos: {
        nombre_usuario: 'BROKERPRUEBA',
        rol: 'BROKER',
      },
    });
    expect(JSON.stringify(respuesta.body)).not.toContain('contrasenia_usuario');
  });

  it('HU-23-CA-01: debe exponer el catalogo publico de propiedades disponibles', async () => {
    publicoService.listarPropiedades.mockResolvedValue({
      registros: [
        {
          codigo_publico_propiedad: 'VENTA-1',
          titulo_propiedad: 'Casa comercial disponible',
          precio_publicado_propiedad: 120000,
          tipo_operacion_propiedad: 'venta',
          asesor_responsable: {
            nombre_usuario: 'ASESORPRUEBA',
            nombre_completo: 'ASESOR PRUEBA',
          },
        },
      ],
      paginacion: {
        pagina: 1,
        limite: 12,
        total: 1,
        totalPaginas: 1,
        tieneAnterior: false,
        tieneSiguiente: false,
      },
      tipo_cambio: {
        valor: 7,
        updated_at: new Date().toISOString(),
      },
    });

    const respuesta = await request(app.getHttpServer())
      .get('/api/publico/propiedades')
      .expect(200);

    expect(respuesta.body).toMatchObject({
      exito: true,
      datos: {
        registros: [
          {
            codigo_publico_propiedad: 'VENTA-1',
            titulo_propiedad: 'Casa comercial disponible',
          },
        ],
      },
    });
  });

  it('HU-31-CA-01: debe exponer el acceso movil para asesor activo con tokens y usuario', async () => {
    authService.iniciarSesionMovil.mockResolvedValue({
      mensaje: 'Sesion iniciada correctamente',
      datos: {
        token_acceso: 'access-token-prueba',
        token_refresco: 'refresh-token-prueba',
        usuario: {
          ...usuarioAutenticacionPrueba('ASESOR'),
          contrasenia_usuario: undefined,
          rol: 'ASESOR',
          nombre_completo: 'ASESOR PRUEBA',
          ci_empleado: '20202020',
        },
      },
    });

    const respuesta = await request(app.getHttpServer())
      .post('/api/auth/movil/iniciar-sesion')
      .send({
        nombre_usuario: 'ASESORPRUEBA',
        contrasenia: 'Temporal123*',
      })
      .expect(201);

    expect(respuesta.body).toMatchObject({
      exito: true,
      datos: {
        token_acceso: 'access-token-prueba',
        token_refresco: 'refresh-token-prueba',
        usuario: {
          rol: 'ASESOR',
        },
      },
    });
  });
});
