import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { ConfiguracionesRepository } from '../../../../src/modules/configuraciones/configuraciones.repository';
import { PublicoController } from '../../../../src/modules/publico/publico.controller';
import { PublicoRepository } from '../../../../src/modules/publico/publico.repository';
import { PublicoService } from '../../../../src/modules/publico/publico.service';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
} from '../../../soporte/app-e2e-prueba';
import { crearPropiedadesPublicasPrueba } from '../../../soporte/datos-publicos-prueba';
import {
  configuracionSistemaE2E,
  crearMockE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-23/HU-24. Catalogo publico de propiedades y filtros', () => {
  let app: INestApplication;
  let publicoRepository: ReturnType<typeof crearMockE2E>;
  let configuracionesRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    publicoRepository = crearMockE2E([
      'listarEquipoPublico',
      'listarPropiedadesPublicas',
      'obtenerPropiedadPublicaPorCodigo',
      'listarGaleriaPropiedad',
    ]);
    configuracionesRepository = crearMockE2E([
      'obtenerConfiguracionSistema',
      'guardarConfiguracionSistema',
    ]);
    app = await crearAppE2EPrueba({
      controllers: [PublicoController],
      providers: [
        PublicoService,
        { provide: PublicoRepository, useValue: publicoRepository },
        {
          provide: ConfiguracionesRepository,
          useValue: configuracionesRepository,
        },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-23-CA-01: GET /publico/propiedades debe mostrar propiedades activas y disponibles sin autenticacion', async () => {
    const propiedades = crearPropiedadesPublicasPrueba(2);
    publicoRepository.listarPropiedadesPublicas.mockResolvedValue(propiedades);
    configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue(
      configuracionSistemaE2E(),
    );

    const respuesta = await request(app.getHttpServer())
      .get('/api/publico/propiedades')
      .expect(200);

    expect(respuesta.body.datos.registros).toHaveLength(2);
    expect(respuesta.body.datos.tipo_cambio.valor).toBe(7);
  });

  it('HU-23-CA-02: GET /publico/propiedades debe ocultar propiedades no disponibles', async () => {
    const [visible, oculta] = crearPropiedadesPublicasPrueba(2);
    publicoRepository.listarPropiedadesPublicas.mockResolvedValue([
      visible,
      { ...oculta, estado_propiedad: 'vendida' },
    ]);
    configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue(
      configuracionSistemaE2E(),
    );

    const respuesta = await request(app.getHttpServer())
      .get('/api/publico/propiedades')
      .expect(200);

    expect(respuesta.body.datos.registros).toHaveLength(1);
  });

  it('HU-24-CA-01: GET /publico/propiedades debe aplicar filtros de operacion y ciudad', async () => {
    publicoRepository.listarPropiedadesPublicas.mockResolvedValue(
      crearPropiedadesPublicasPrueba(6),
    );
    configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue(
      configuracionSistemaE2E(),
    );

    const respuesta = await request(app.getHttpServer())
      .get('/api/publico/propiedades')
      .query({ tipoOperacion: 'venta', ciudad: 'Sucre' })
      .expect(200);

    expect(
      respuesta.body.datos.registros.every(
        (item: Record<string, unknown>) =>
          item.tipo_operacion_propiedad === 'venta' &&
          item.ciudad_direccion === 'Sucre',
      ),
    ).toBe(true);
  });

  it('HU-24-CA-04: GET /publico/propiedades debe responder lista vacia si no hay resultados', async () => {
    publicoRepository.listarPropiedadesPublicas.mockResolvedValue([]);
    configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue(
      configuracionSistemaE2E(),
    );

    const respuesta = await request(app.getHttpServer())
      .get('/api/publico/propiedades')
      .query({ busqueda: 'sin coincidencias' })
      .expect(200);

    expect(respuesta.body.datos.registros).toEqual([]);
  });
});
