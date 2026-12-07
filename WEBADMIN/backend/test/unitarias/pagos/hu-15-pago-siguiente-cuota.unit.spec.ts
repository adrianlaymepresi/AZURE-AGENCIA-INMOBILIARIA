import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  contratoConCuotasPrueba,
  idsPrueba,
  pagosPagadosPrueba,
} from '../../soporte/datos-prueba';
import { crearPagosServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-15. Pago de la siguiente cuota habilitada', () => {
  let contexto: ReturnType<typeof crearPagosServiceUnitario>;

  beforeEach(() => {
    contexto = crearPagosServiceUnitario();
  });

  it('HU-15-CA-02 / RF-36: debe registrar como siguiente cuota la primera cuota no pagada', async () => {
    const contrato = contratoConCuotasPrueba({
      precio_cierre_contrato: 1200,
      fecha_inicio_contrato: '2025-01-01',
      numero_cuotas_contrato: 12,
    });

    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contrato,
    );
    contexto.pagosRepository.listarPorContrato
      .mockResolvedValueOnce(pagosPagadosPrueba(2))
      .mockResolvedValueOnce(pagosPagadosPrueba(3))
      .mockResolvedValueOnce(pagosPagadosPrueba(3));
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    contexto.pagosRepository.crear.mockResolvedValue(undefined);

    await contexto.pagosService.registrarPago(idsPrueba.contrato, {
      observaciones_pago: 'Pago de la siguiente cuota',
    });

    expect(contexto.pagosRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_contrato_operacion: idsPrueba.contrato,
        numero_cuota_pago: 3,
        monto_pago: 100,
        estado_pago: 'pagado',
      }),
    );
  });
});
