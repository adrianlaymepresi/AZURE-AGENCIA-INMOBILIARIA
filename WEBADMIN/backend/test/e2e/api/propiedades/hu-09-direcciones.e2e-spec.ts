import type { INestApplication } from '@nestjs/common';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import request from 'supertest';
import { DireccionesController } from '../../../../src/modules/direcciones/direcciones.controller';
import { DireccionesMapaService } from '../../../../src/modules/direcciones/direcciones-mapa.service';
import { DireccionesRepository } from '../../../../src/modules/direcciones/direcciones.repository';
import { DireccionesService } from '../../../../src/modules/direcciones/direcciones.service';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  crearDireccionPayloadE2E,
  crearMockE2E,
  direccionRegistroE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-09. Gestion de direcciones inmobiliarias', () => {
  let app: INestApplication;
  let direccionesRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    direccionesRepository = crearMockE2E([
      'listarDirecciones',
      'obtenerPorId',
      'crear',
      'actualizar',
      'buscarPorCoordenadas',
      'buscarDireccionSimilar',
      'listarReferenciasMapa',
    ]);
    app = await crearAppE2EPrueba({
      controllers: [DireccionesController],
      providers: [
        DireccionesService,
        { provide: DireccionesRepository, useValue: direccionesRepository },
        {
          provide: DireccionesMapaService,
          useValue: {
            buscarPorTexto: jest.fn(),
            buscarPorCoordenadas: jest.fn(),
          },
        },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-09-CA-01: POST /direcciones debe registrar direccion valida con coordenadas manuales', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue(null);
    direccionesRepository.buscarPorCoordenadas.mockResolvedValue(null);
    direccionesRepository.crear.mockResolvedValue(direccionRegistroE2E());

    const respuesta = await request(app.getHttpServer())
      .post('/api/direcciones')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearDireccionPayloadE2E())
      .expect(201);

    expect(respuesta.body.datos.calle_direccion).toBe('Calle prueba 123');
  });

  it('HU-09-CA-02: POST /direcciones debe bloquear direccion textual duplicada', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue(
      direccionRegistroE2E(),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/direcciones')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearDireccionPayloadE2E())
      .expect(409);

    expect(respuesta.body.mensaje).toContain('mismos datos');
  });

  it('HU-09-CA-03: POST /direcciones debe bloquear coordenadas duplicadas', async () => {
    direccionesRepository.buscarDireccionSimilar.mockResolvedValue(null);
    direccionesRepository.buscarPorCoordenadas.mockResolvedValue(
      direccionRegistroE2E(),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/direcciones')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearDireccionPayloadE2E())
      .expect(409);

    expect(respuesta.body.mensaje).toContain('ubicacion');
  });

  it('HU-09-CA-04: POST /direcciones debe rechazar coordenadas fuera de rango', async () => {
    await request(app.getHttpServer())
      .post('/api/direcciones')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearDireccionPayloadE2E({ latitud_direccion: -120 }))
      .expect(400);
  });
});
