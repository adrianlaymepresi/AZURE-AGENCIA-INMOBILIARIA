import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { DetallePropiedadRepository } from '../../../../src/modules/propiedades/detalle-propiedad.repository';
import { PropiedadesController } from '../../../../src/modules/propiedades/propiedades.controller';
import { PropiedadesRepository } from '../../../../src/modules/propiedades/propiedades.repository';
import { PropiedadesService } from '../../../../src/modules/propiedades/propiedades.service';
import { UsuariosRepository } from '../../../../src/modules/usuarios/usuarios.repository';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import {
  crearDetallePayloadE2E,
  crearMockE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-11. Gestion del detalle de propiedad', () => {
  let app: INestApplication;
  let propiedadesRepository: ReturnType<typeof crearMockE2E>;
  let detallePropiedadRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    propiedadesRepository = crearMockE2E([
      'listarPropiedades',
      'listarPropiedadesMovil',
      'obtenerCompletaPorId',
      'buscarParaCopiar',
      'generarCodigoPublico',
      'crear',
      'actualizar',
    ]);
    detallePropiedadRepository = crearMockE2E([
      'obtenerPorIdPropiedad',
      'crear',
      'actualizarPorIdPropiedad',
      'buscarDuplicadoPorCatastralUbicacion',
    ]);
    app = await crearAppE2EPrueba({
      controllers: [PropiedadesController],
      providers: [
        PropiedadesService,
        { provide: PropiedadesRepository, useValue: propiedadesRepository },
        {
          provide: DetallePropiedadRepository,
          useValue: detallePropiedadRepository,
        },
        {
          provide: UsuariosRepository,
          useValue: crearMockE2E(['obtenerUsuarioConRelacionesPorId']),
        },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-11-CA-01: POST /propiedades/:id/detalle debe registrar detalle valido asociado a propiedad', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    detallePropiedadRepository.obtenerPorIdPropiedad.mockResolvedValue(null);
    detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion.mockResolvedValue(
      null,
    );
    detallePropiedadRepository.crear.mockResolvedValue(undefined);

    const respuesta = await request(app.getHttpServer())
      .post(`/api/propiedades/${idsPrueba.propiedad}/detalle`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearDetallePayloadE2E())
      .expect(201);

    expect(respuesta.body.exito).toBe(true);
    expect(detallePropiedadRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({ id_propiedad: idsPrueba.propiedad }),
    );
  });

  it('HU-11-CA-02: POST /propiedades/:id/detalle debe rechazar cantidades negativas por DTO', async () => {
    await request(app.getHttpServer())
      .post(`/api/propiedades/${idsPrueba.propiedad}/detalle`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearDetallePayloadE2E({ num_dormitorios: -1 }))
      .expect(400);
  });

  it('HU-11-CA-03: POST /propiedades/:id/detalle debe rechazar dormitorios mayores a ambientes', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    detallePropiedadRepository.obtenerPorIdPropiedad.mockResolvedValue(null);

    const respuesta = await request(app.getHttpServer())
      .post(`/api/propiedades/${idsPrueba.propiedad}/detalle`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearDetallePayloadE2E({ num_dormitorios: 6, num_ambientes: 4 }))
      .expect(400);

    expect(respuesta.body.mensaje).toContain('dormitorios');
  });
});
