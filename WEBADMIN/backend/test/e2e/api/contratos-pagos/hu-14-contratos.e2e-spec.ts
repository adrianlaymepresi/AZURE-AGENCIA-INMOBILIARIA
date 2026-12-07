import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { ClientesRepository } from '../../../../src/modules/clientes/clientes.repository';
import { ContratosRepository } from '../../../../src/modules/pagos/contratos.repository';
import { PagosController } from '../../../../src/modules/pagos/pagos.controller';
import { PagosRepository } from '../../../../src/modules/pagos/pagos.repository';
import { PagosService } from '../../../../src/modules/pagos/pagos.service';
import { PropiedadesRepository } from '../../../../src/modules/propiedades/propiedades.repository';
import { UsuariosRepository } from '../../../../src/modules/usuarios/usuarios.repository';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  clienteActivoPrueba,
  contratoPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import {
  crearContratoPayloadE2E,
  crearMockE2E,
  usuarioRegistroE2E,
} from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-14. Registro y administracion de contratos de operacion', () => {
  let app: INestApplication;
  let contratosRepository: ReturnType<typeof crearMockE2E>;
  let pagosRepository: ReturnType<typeof crearMockE2E>;
  let propiedadesRepository: ReturnType<typeof crearMockE2E>;
  let clientesRepository: ReturnType<typeof crearMockE2E>;
  let usuariosRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    contratosRepository = crearMockE2E([
      'listarContratos',
      'listarResumenPagosPorContratos',
      'obtenerCompletoPorId',
      'existeContratoPorPropiedad',
      'crear',
      'actualizar',
      'eliminarFisico',
      'buscarPropiedadesDisponibles',
    ]);
    pagosRepository = crearMockE2E([
      'listarPorContrato',
      'obtenerPorIdYContrato',
      'obtenerPorContratoYCuota',
      'crear',
      'actualizar',
    ]);
    propiedadesRepository = crearMockE2E([
      'obtenerCompletaPorId',
      'actualizar',
    ]);
    clientesRepository = crearMockE2E(['obtenerPorId']);
    usuariosRepository = crearMockE2E(['obtenerPorId']);
    app = await crearAppE2EPrueba({
      controllers: [PagosController],
      providers: [
        PagosService,
        { provide: ContratosRepository, useValue: contratosRepository },
        { provide: PagosRepository, useValue: pagosRepository },
        { provide: PropiedadesRepository, useValue: propiedadesRepository },
        { provide: ClientesRepository, useValue: clientesRepository },
        { provide: UsuariosRepository, useValue: usuariosRepository },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-14-CA-01: POST /pagos debe crear contrato sobre propiedad disponible y actualizar estado', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ tipo_operacion_propiedad: 'venta' }),
    );
    contratosRepository.existeContratoPorPropiedad.mockResolvedValue(false);
    clientesRepository.obtenerPorId.mockResolvedValue(clienteActivoPrueba());
    usuariosRepository.obtenerPorId.mockResolvedValue(usuarioRegistroE2E());
    contratosRepository.crear.mockResolvedValue({
      id_contrato_operacion: contratoPrueba().id_contrato_operacion,
    });
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoPrueba(),
    );
    pagosRepository.listarPorContrato.mockResolvedValue([]);

    const respuesta = await request(app.getHttpServer())
      .post('/api/pagos')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearContratoPayloadE2E())
      .expect(201);

    expect(respuesta.body.datos.estado_contrato).toBe('vigente');
    expect(propiedadesRepository.actualizar).toHaveBeenCalledWith(
      propiedadDisponiblePrueba().id_propiedad,
      expect.objectContaining({ estado_propiedad: 'vendida' }),
    );
  });

  it('HU-14-CA-02: POST /pagos debe bloquear propiedad con contrato operativo', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    contratosRepository.existeContratoPorPropiedad.mockResolvedValue(true);

    const respuesta = await request(app.getHttpServer())
      .post('/api/pagos')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearContratoPayloadE2E())
      .expect(409);

    expect(respuesta.body.mensaje).toContain('contrato registrado');
  });

  it('HU-14-CA-04: POST /pagos debe rechazar modalidad incompatible con la operacion', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ tipo_operacion_propiedad: 'alquiler' }),
    );
    contratosRepository.existeContratoPorPropiedad.mockResolvedValue(false);
    clientesRepository.obtenerPorId.mockResolvedValue(clienteActivoPrueba());
    usuariosRepository.obtenerPorId.mockResolvedValue(usuarioRegistroE2E());

    const respuesta = await request(app.getHttpServer())
      .post('/api/pagos')
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send(crearContratoPayloadE2E({ modalidad_pago_contrato: 'contado' }))
      .expect(400);

    expect(respuesta.body.mensaje).toContain('modalidad');
  });
});
