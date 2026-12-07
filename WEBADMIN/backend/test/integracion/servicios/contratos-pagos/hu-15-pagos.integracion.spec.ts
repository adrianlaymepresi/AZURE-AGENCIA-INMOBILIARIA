import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  contratoConCuotasPrueba,
  contratoPrueba,
  idsPrueba,
  pagoPrueba,
  pagosPagadosPrueba,
} from '../../../soporte/datos-prueba';
import { crearPagosServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-15. PagosService + contratos + pagos', () => {
  let contexto: ReturnType<typeof crearPagosServiceUnitario>;

  beforeEach(() => {
    contexto = crearPagosServiceUnitario();
  });

  it('HU-15-CA-01: debe consultar cronograma con cuotas y estados informativos', async () => {
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoConCuotasPrueba({
        precio_cierre_contrato: 1200,
        fecha_inicio_contrato: '2025-01-01',
      }),
    );
    contexto.pagosRepository.listarPorContrato.mockResolvedValue(
      pagosPagadosPrueba(2),
    );

    const respuesta = await contexto.pagosService.obtenerCronogramaPagos(
      idsPrueba.contrato,
    );

    expect(respuesta.cuotas).toHaveLength(12);
    expect(respuesta.cuotas[0]).toMatchObject({
      numero_cuota_pago: 1,
      estado_pago: 'pagado',
    });
    expect(respuesta.contrato.total_pagos_pagados).toBe(2);
  });

  it('HU-15-CA-02: debe registrar la siguiente cuota habilitada', async () => {
    const contrato = contratoConCuotasPrueba({
      precio_cierre_contrato: 1200,
      fecha_inicio_contrato: '2025-01-01',
    });
    const pagosLuego = pagosPagadosPrueba(3);

    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contrato,
    );
    contexto.pagosRepository.listarPorContrato
      .mockResolvedValueOnce(pagosPagadosPrueba(2))
      .mockResolvedValueOnce(pagosLuego)
      .mockResolvedValueOnce(pagosLuego);
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    contexto.pagosRepository.crear.mockResolvedValue(undefined);

    await contexto.pagosService.registrarPago(idsPrueba.contrato, {
      observaciones_pago: 'Pago validado',
    });

    expect(contexto.pagosRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        numero_cuota_pago: 3,
        monto_pago: 100,
        estado_pago: 'pagado',
      }),
    );
  });

  it('HU-15-CA-03: debe bloquear pago cuando la cuota aun no esta habilitada', async () => {
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoConCuotasPrueba({
        fecha_inicio_contrato: '2099-01-01',
      }),
    );
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([]);

    await esperarFalloApi(
      contexto.pagosService.registrarPago(idsPrueba.contrato, {}),
      400,
      'La cuota aun no se encuentra habilitada para pago',
    );
  });

  it('HU-15-CA-06: debe cerrar contrato cuando se completa el total de cuotas', async () => {
    const contrato = contratoPrueba({
      numero_cuotas_contrato: 1,
      precio_cierre_contrato: 1000,
      fecha_inicio_contrato: '2025-01-01',
    });
    const pagoPagado = pagoPrueba({
      numero_cuota_pago: 1,
      estado_pago: 'pagado',
      fecha_realizada_pago: '2025-01-01',
    });

    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contrato,
    );
    contexto.pagosRepository.listarPorContrato
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([pagoPagado])
      .mockResolvedValueOnce([pagoPagado]);
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    contexto.pagosRepository.crear.mockResolvedValue(undefined);

    await contexto.pagosService.registrarPago(idsPrueba.contrato, {});

    expect(contexto.contratosRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.contrato,
      expect.objectContaining({ estado_contrato: 'cerrado' }),
    );
  });
});
