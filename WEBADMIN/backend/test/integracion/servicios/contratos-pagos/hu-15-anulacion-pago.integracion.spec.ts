import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  contratoConCuotasPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  pagoPrueba,
} from '../../../soporte/datos-prueba';
import { crearPagosServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-15. Anulacion de pagos con fecha operativa Bolivia', () => {
  let contexto: ReturnType<typeof crearPagosServiceUnitario>;

  const pagoUno = pagoPrueba({
    numero_cuota_pago: 1,
    estado_pago: 'pagado',
    fecha_realizada_pago: fechaHoyLaPazPrueba(),
  });
  const pagoDos = pagoPrueba({
    id_pago: idsPrueba.pagoDos,
    numero_cuota_pago: 2,
    estado_pago: 'pagado',
    fecha_realizada_pago: fechaHoyLaPazPrueba(),
  });

  beforeEach(() => {
    contexto = crearPagosServiceUnitario();
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoConCuotasPrueba(),
    );
  });

  it('HU-15-CA-04: debe anular ultimo pago dentro del dia operativo Bolivia', async () => {
    contexto.pagosRepository.obtenerPorIdYContrato.mockResolvedValue(pagoDos);
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([
      pagoUno,
      pagoDos,
    ]);
    contexto.pagosRepository.actualizar.mockResolvedValue(undefined);

    await contexto.pagosService.anularPago(
      idsPrueba.contrato,
      idsPrueba.pagoDos,
    );

    expect(contexto.pagosRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.pagoDos,
      expect.objectContaining({ estado_pago: 'anulado' }),
    );
  });

  it('HU-15-CA-05: debe rechazar anulacion de un pago que no es el ultimo', async () => {
    contexto.pagosRepository.obtenerPorIdYContrato.mockResolvedValue(pagoUno);
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([
      pagoUno,
      pagoDos,
    ]);

    await esperarFalloApi(
      contexto.pagosService.anularPago(idsPrueba.contrato, idsPrueba.pago),
      400,
      'Solo puedes anular el ultimo pago registrado',
    );
  });

  it('HU-15-CA-06: debe rechazar anulacion fuera del dia operativo', async () => {
    contexto.pagosRepository.obtenerPorIdYContrato.mockResolvedValue({
      ...pagoDos,
      fecha_realizada_pago: '2020-01-01',
    });
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([
      pagoUno,
      {
        ...pagoDos,
        fecha_realizada_pago: '2020-01-01',
      },
    ]);

    await esperarFalloApi(
      contexto.pagosService.anularPago(idsPrueba.contrato, idsPrueba.pagoDos),
      400,
      'El pago solo se puede anular el mismo dia en que fue registrado',
    );
  });
});
