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
  crearMockE2E,
  crearPropiedadPayloadE2E,
  usuarioRelacionesE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-10. Registro y administracion de propiedades', () => {
  let app: INestApplication;
  let propiedadesRepository: ReturnType<typeof crearMockE2E>;
  let usuariosRepository: ReturnType<typeof crearMockE2E>;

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
    usuariosRepository = crearMockE2E([
      'obtenerUsuarioConRelacionesPorId',
      'obtenerPorId',
    ]);
    app = await crearAppE2EPrueba({
      controllers: [PropiedadesController],
      providers: [
        PropiedadesService,
        { provide: PropiedadesRepository, useValue: propiedadesRepository },
        {
          provide: DetallePropiedadRepository,
          useValue: crearMockE2E([
            'obtenerPorIdPropiedad',
            'crear',
            'actualizarPorIdPropiedad',
            'buscarDuplicadoPorCatastralUbicacion',
          ]),
        },
        { provide: UsuariosRepository, useValue: usuariosRepository },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-10-CA-01: POST /propiedades debe crear propiedad con asesores y codigo publico', async () => {
    usuariosRepository.obtenerUsuarioConRelacionesPorId.mockResolvedValue(
      usuarioRelacionesE2E('ASESOR'),
    );
    propiedadesRepository.generarCodigoPublico.mockResolvedValue('VENTA-100');
    propiedadesRepository.crear.mockResolvedValue({
      id_propiedad: idsPrueba.propiedad,
    });
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ codigo_publico_propiedad: 'VENTA-100' }),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/propiedades')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearPropiedadPayloadE2E())
      .expect(201);

    expect(respuesta.body.datos.codigo_publico_propiedad).toBe('VENTA-100');
    expect(respuesta.body.datos.estado_propiedad).toBe('disponible');
  });

  it('HU-10-CA-03: POST /propiedades debe bloquear captador o colocador que no sea asesor', async () => {
    usuariosRepository.obtenerUsuarioConRelacionesPorId.mockResolvedValue(
      usuarioRelacionesE2E('BROKER'),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/api/propiedades')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearPropiedadPayloadE2E())
      .expect(400);

    expect(respuesta.body.mensaje).toContain('rol asesor');
  });

  it('HU-10-CA-04: POST /propiedades debe bloquear porcentajes invalidos', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/api/propiedades')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(
        crearPropiedadPayloadE2E({
          porcentaje_captacion_propiedad: 20,
          porcentaje_colocacion_propiedad: 20,
          porcentaje_ganancia_empresa_propiedad: 5,
        }),
      )
      .expect(400);

    expect(respuesta.body.mensaje).toContain('empresa');
  });
});
