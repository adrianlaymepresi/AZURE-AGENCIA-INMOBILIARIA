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
  contratoPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  pagoPrueba,
} from '../../../soporte/datos-prueba';
import { crearMockE2E } from '../../../soporte/e2e-datos-prueba';

describe('Prueba E2E - HU-15. Anulacion de pagos', () => {
  let app: INestApplication;
  let contratosRepository: ReturnType<typeof crearMockE2E>;
  let pagosRepository: ReturnType<typeof crearMockE2E>;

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
    app = await crearAppE2EPrueba({
      controllers: [PagosController],
      providers: [
        PagosService,
        { provide: ContratosRepository, useValue: contratosRepository },
        { provide: PagosRepository, useValue: pagosRepository },
        {
          provide: PropiedadesRepository,
          useValue: crearMockE2E(['obtenerCompletaPorId', 'actualizar']),
        },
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

  it('HU-15-CA-05: PATCH /pagos/:idContrato/cuotas/:idPago/anular debe anular ultimo pago del dia operativo', async () => {
    const pago = pagoPrueba({
      estado_pago: 'pagado',
      fecha_realizada_pago: fechaHoyLaPazPrueba(),
    });
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoPrueba(),
    );
    pagosRepository.obtenerPorIdYContrato.mockResolvedValue(pago);
    pagosRepository.listarPorContrato
      .mockResolvedValueOnce([pago])
      .mockResolvedValueOnce([pago]);
    pagosRepository.actualizar.mockResolvedValue(undefined);

    const respuesta = await request(app.getHttpServer())
      .patch(`/api/pagos/${idsPrueba.contrato}/cuotas/${idsPrueba.pago}/anular`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(respuesta.body.exito).toBe(true);
    expect(pagosRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.pago,
      expect.objectContaining({ estado_pago: 'anulado' }),
    );
  });

  it('HU-15-CA-06: PATCH /pagos/:idContrato/cuotas/:idPago/anular debe rechazar pago que no sea ultimo', async () => {
    const pagoUno = pagoPrueba({
      estado_pago: 'pagado',
      fecha_realizada_pago: fechaHoyLaPazPrueba(),
    });
    const pagoDos = pagoPrueba({
      id_pago: idsPrueba.pagoDos,
      numero_cuota_pago: 2,
      estado_pago: 'pagado',
      fecha_realizada_pago: fechaHoyLaPazPrueba(),
    });
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoPrueba(),
    );
    pagosRepository.obtenerPorIdYContrato.mockResolvedValue(pagoUno);
    pagosRepository.listarPorContrato.mockResolvedValue([pagoUno, pagoDos]);

    const respuesta = await request(app.getHttpServer())
      .patch(`/api/pagos/${idsPrueba.contrato}/cuotas/${idsPrueba.pago}/anular`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(400);

    expect(respuesta.body.mensaje).toContain('ultimo pago');
  });

  it('HU-15-CA-07: PATCH /pagos/:idContrato/cuotas/:idPago/anular debe rechazar anulacion fuera del dia operativo', async () => {
    const pago = pagoPrueba({
      estado_pago: 'pagado',
      fecha_realizada_pago: '2025-01-01',
    });
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoPrueba(),
    );
    pagosRepository.obtenerPorIdYContrato.mockResolvedValue(pago);
    pagosRepository.listarPorContrato.mockResolvedValue([pago]);

    const respuesta = await request(app.getHttpServer())
      .patch(`/api/pagos/${idsPrueba.contrato}/cuotas/${idsPrueba.pago}/anular`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(400);

    expect(respuesta.body.mensaje).toContain('mismo dia');
  });
});
