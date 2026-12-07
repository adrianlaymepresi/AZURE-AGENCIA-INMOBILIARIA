import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  contratoConCuotasPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  pagoPrueba,
} from '../../soporte/datos-prueba';
import { crearPagosServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-15. Anulacion del ultimo pago', () => {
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

  it('HU-15-CA-04 / RF-37: debe rechazar anulacion de un pago que no es el ultimo pagado', async () => {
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
    expect(contexto.pagosRepository.actualizar).not.toHaveBeenCalled();
  });

  it('HU-15-CA-05 / RF-37: debe anular el ultimo pago registrado el mismo dia operativo', async () => {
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
      expect.objectContaining({
        estado_pago: 'anulado',
      }),
    );
  });
});
