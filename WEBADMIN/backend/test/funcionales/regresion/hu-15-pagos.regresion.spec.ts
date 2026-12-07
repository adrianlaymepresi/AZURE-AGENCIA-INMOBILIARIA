import { HttpStatus } from '@nestjs/common';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { PagosService } from '../../../src/modules/pagos/pagos.service';
import {
  contratoConCuotasPrueba,
  contratoPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  pagoPrueba,
  pagosPagadosPrueba,
} from '../../soporte/datos-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  crearMockClientesRepository,
  crearMockContratosRepository,
  crearMockPagosRepository,
  crearMockPropiedadesRepository,
  crearMockUsuariosRepository,
} from '../../soporte/mocks-prueba';

describe('Prueba funcional de regresion - HU-15 reglas criticas de pagos', () => {
  let service: PagosService;
  let contratosRepository: ReturnType<typeof crearMockContratosRepository>;
  let pagosRepository: ReturnType<typeof crearMockPagosRepository>;
  let propiedadesRepository: ReturnType<typeof crearMockPropiedadesRepository>;

  beforeEach(() => {
    contratosRepository = crearMockContratosRepository();
    pagosRepository = crearMockPagosRepository();
    propiedadesRepository = crearMockPropiedadesRepository();

    service = new PagosService(
      contratosRepository as never,
      pagosRepository as never,
      propiedadesRepository as never,
      crearMockClientesRepository() as never,
      crearMockUsuariosRepository() as never,
    );
  });

  it('HU-15-CA-03: debe bloquear el registro cuando el cronograma ya no tiene una cuota habilitada', async () => {
    contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoConCuotasPrueba({
        numero_cuotas_contrato: 12,
      }),
    );
    pagosRepository.listarPorContrato.mockResolvedValue(pagosPagadosPrueba(12));

    await esperarFalloApi(
      service.registrarPago(idsPrueba.contrato, {
        observaciones_pago: 'Intento fuera del cronograma',
      }),
      HttpStatus.BAD_REQUEST,
      'El contrato ya completo todas las cuotas programadas',
    );
  });

  it('HU-15-CA-04: debe anular solo el ultimo pago del dia operativo y reabrir el contrato cerrado', async () => {
    const contratoCerrado = contratoConCuotasPrueba({
      numero_cuotas_contrato: 2,
      estado_contrato: 'cerrado',
      fecha_cierre_contrato: fechaHoyLaPazPrueba(),
    });
    const primerPago = pagoPrueba({
      id_pago: idsPrueba.pago,
      numero_cuota_pago: 1,
      monto_pago: 60000,
      fecha_realizada_pago: fechaHoyLaPazPrueba(),
      estado_pago: 'pagado',
    });
    const ultimoPago = pagoPrueba({
      id_pago: idsPrueba.pagoDos,
      numero_cuota_pago: 2,
      monto_pago: 60000,
      fecha_realizada_pago: fechaHoyLaPazPrueba(),
      estado_pago: 'pagado',
    });

    contratosRepository.obtenerCompletoPorId.mockResolvedValue(contratoCerrado);
    pagosRepository.obtenerPorIdYContrato.mockResolvedValue(ultimoPago);
    pagosRepository.listarPorContrato.mockResolvedValue([
      primerPago,
      ultimoPago,
    ]);

    await service.anularPago(idsPrueba.contrato, idsPrueba.pagoDos);

    expect(pagosRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.pagoDos,
      expect.objectContaining({
        estado_pago: 'anulado',
      }),
    );
    expect(contratosRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.contrato,
      expect.objectContaining({
        estado_contrato: 'vigente',
        fecha_cierre_contrato: null,
      }),
    );
    expect(propiedadesRepository.actualizar).toHaveBeenCalledWith(
      contratoCerrado.id_propiedad,
      expect.objectContaining({
        fecha_cierre_propiedad: null,
      }),
    );
  });

  it('HU-15-CA-05: debe cerrar el contrato cuando todas las cuotas quedan pagadas', async () => {
    let contrato = contratoPrueba({
      modalidad_pago_contrato: 'contado',
      numero_cuotas_contrato: 1,
      estado_contrato: 'vigente',
    });
    const pagosRegistrados: ReturnType<typeof pagoPrueba>[] = [];

    contratosRepository.obtenerCompletoPorId.mockImplementation(
      async () => contrato,
    );
    contratosRepository.actualizar.mockImplementation(async (_id, cambios) => {
      contrato = {
        ...contrato,
        ...cambios,
      };
      return contrato;
    });
    pagosRepository.listarPorContrato.mockImplementation(
      async () => pagosRegistrados,
    );
    pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    pagosRepository.crear.mockImplementation(async (datos) => {
      const pago = pagoPrueba({
        ...datos,
        id_pago: idsPrueba.pago,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      pagosRegistrados.push(pago);
      return pago;
    });

    await service.registrarPago(idsPrueba.contrato, {
      observaciones_pago: 'Pago de cierre',
    });

    expect(contratosRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.contrato,
      expect.objectContaining({
        estado_contrato: 'cerrado',
        fecha_cierre_contrato: fechaHoyLaPazPrueba(),
      }),
    );
    expect(propiedadesRepository.actualizar).toHaveBeenCalledWith(
      contrato.id_propiedad,
      expect.objectContaining({
        fecha_cierre_propiedad: fechaHoyLaPazPrueba(),
      }),
    );
  });
});
