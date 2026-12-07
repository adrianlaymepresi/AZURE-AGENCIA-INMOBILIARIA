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
  contratoConCuotasPrueba,
  contratoPrueba,
  fechaHoyLaPazPrueba,
  fechaLaPazDesdeAhora,
  idsPrueba,
  pagoPrueba,
} from '../../../soporte/datos-prueba';
import { crearMockE2E } from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-15. Gestion de pagos de contrato', () => {
  let app: INestApplication;
  let contratosRepository: ReturnType<typeof crearMockE2E>;
  let pagosRepository: ReturnType<typeof crearMockE2E>;
  let propiedadesRepository: ReturnType<typeof crearMockE2E>;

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
    app = await crearAppE2EPrueba({
      controllers: [PagosController],
      providers: [
        PagosService,
        { provide: ContratosRepository, useValue: contratosRepository },
        { provide: PagosRepository, useValue: pagosRepository },
        { provide: PropiedadesRepository, useValue: propiedadesRepository },
        {
          provide: ClientesRepository,
          useValue: crearMockE2E(['obtenerPorId']),
        },
        {
          provide: UsuariosRepository,
          useValue: crearMockE2E(['obtenerPorId']),
        },
      ],
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-15-CA-01: GET /pagos/:idContrato/cuotas debe mostrar cronograma de cuotas', async () => {
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoConCuotasPrueba({ fecha_inicio_contrato: fechaHoyLaPazPrueba() }),
    );
    pagosRepository.listarPorContrato.mockResolvedValue([]);

    const respuesta = await request(app.getHttpServer())
      .get(`/api/pagos/${idsPrueba.contrato}/cuotas`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(respuesta.body.datos.cuotas).toHaveLength(12);
  });

  it('HU-15-CA-02: POST /pagos/:idContrato/cuotas debe registrar siguiente cuota habilitada', async () => {
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoConCuotasPrueba({ fecha_inicio_contrato: fechaHoyLaPazPrueba() }),
    );
    pagosRepository.listarPorContrato.mockResolvedValue([]);
    pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    pagosRepository.crear.mockResolvedValue({ id_pago: idsPrueba.pago });

    const respuesta = await request(app.getHttpServer())
      .post(`/api/pagos/${idsPrueba.contrato}/cuotas`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send({ observaciones_pago: 'Pago recibido en oficina' })
      .expect(201);

    expect(respuesta.body.exito).toBe(true);
    expect(pagosRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({ numero_cuota_pago: 1, estado_pago: 'pagado' }),
    );
  });

  it('HU-15-CA-03: POST /pagos/:idContrato/cuotas debe bloquear cuota no habilitada', async () => {
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoConCuotasPrueba({
        fecha_inicio_contrato: fechaLaPazDesdeAhora(2),
      }),
    );
    pagosRepository.listarPorContrato.mockResolvedValue([]);

    const respuesta = await request(app.getHttpServer())
      .post(`/api/pagos/${idsPrueba.contrato}/cuotas`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send({})
      .expect(400);

    expect(respuesta.body.mensaje).toContain('habilitada');
  });

  it('HU-15-CA-04: POST /pagos/:idContrato/cuotas debe cerrar contrato al completar pagos', async () => {
    const pagoPagado = pagoPrueba({
      estado_pago: 'pagado',
      fecha_realizada_pago: fechaHoyLaPazPrueba(),
    });
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoPrueba(),
    );
    pagosRepository.listarPorContrato
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([pagoPagado])
      .mockResolvedValueOnce([pagoPagado]);
    pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    pagosRepository.crear.mockResolvedValue({ id_pago: idsPrueba.pago });

    await request(app.getHttpServer())
      .post(`/api/pagos/${idsPrueba.contrato}/cuotas`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .send({})
      .expect(201);

    expect(contratosRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.contrato,
      expect.objectContaining({ estado_contrato: 'cerrado' }),
    );
  });
});
