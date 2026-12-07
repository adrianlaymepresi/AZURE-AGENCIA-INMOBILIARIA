import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { crearPagosServiceUnitario } from '../../soporte/unitarias-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

const contratoBase = {
  id_contrato_operacion: 'c1',
  id_propiedad: 'p1',
  id_cliente: 'cl1',
  tipo_operacion_contrato: 'venta',
  modalidad_pago_contrato: 'cuotas',
  numero_cuotas_contrato: 12,
  precio_cierre_contrato: 1000,
  fecha_inicio_contrato: '2027-01-31',
  estado_contrato: 'vigente',
  observaciones_contrato: 'Original',
};

describe('PagosService - contratos, cronograma, pagos y anulaciones con reloj de Bolivia (HU-14, HU-15)', () => {
  let contexto: ReturnType<typeof crearPagosServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2027-03-10T15:00:00.000Z'),
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'],
    });
    contexto = crearPagosServiceUnitario();
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoBase,
    );
    contexto.contratosRepository.existeContratoPorPropiedad.mockResolvedValue(
      false,
    );
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([]);
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
      id_propiedad: 'p1',
      es_activo_propiedad: true,
      id_usuario_colocador: 'u1',
      tipo_operacion_propiedad: 'venta',
    });
    contexto.clientesRepository.obtenerPorId.mockResolvedValue({
      es_activo_cliente: true,
    });
    contexto.usuariosRepository.obtenerPorId.mockResolvedValue({
      id_usuario: 'u1',
      es_activo_usuario: true,
      deleted_at: null,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('POSITIVO: el listado agrega totales de pagos registrados y pagados por contrato', async () => {
    contexto.contratosRepository.listarContratos.mockResolvedValue({
      registros: [
        { id_contrato_operacion: 'c1' },
        { id_contrato_operacion: 'c2' },
      ],
      paginacion: {},
    });
    contexto.contratosRepository.listarResumenPagosPorContratos.mockResolvedValue(
      [
        { id_contrato_operacion: 'c1', estado_pago: 'pagado' },
        { id_contrato_operacion: 'c1', estado_pago: 'anulado' },
      ],
    );

    const resultado = await contexto.pagosService.listarContratos({});

    expect(resultado.registros).toEqual([
      {
        id_contrato_operacion: 'c1',
        total_pagos_registrados: 2,
        total_pagos_pagados: 1,
      },
      {
        id_contrato_operacion: 'c2',
        total_pagos_registrados: 0,
        total_pagos_pagados: 0,
      },
    ]);
  });

  it('LIMITE: el cronograma de 12 cuotas desde el 31 de enero ajusta al ultimo dia de cada mes y asigna el residuo a la ultima', async () => {
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue({
      ...contratoBase,
      precio_cierre_contrato: 1000.01,
    });

    const { cuotas } = await contexto.pagosService.obtenerCronogramaPagos('c1');

    expect(cuotas.map((c) => c.fecha_programada_pago).slice(0, 4)).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ]);
    expect(cuotas[0]).toMatchObject({
      monto_pago: 83.33,
      estado_pago: 'vencido',
      puede_pagar: true,
    });
    expect(cuotas[1]).toMatchObject({
      estado_pago: 'vencido',
      puede_pagar: false,
    });
    expect(cuotas[2]).toMatchObject({
      estado_pago: 'pendiente',
      puede_pagar: false,
    });
    expect(cuotas[11].monto_pago).toBe(83.38);
    expect(Math.round(cuotas.reduce((t, c) => t + c.monto_pago, 0) * 100)).toBe(
      100001,
    );
  });

  it('POSITIVO: crea un alquiler en cuotas con 12 cuotas, fecha fin y propiedad alquilada; anticretico queda anticretada', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValueOnce({
      id_propiedad: 'p1',
      es_activo_propiedad: true,
      id_usuario_colocador: 'u1',
      tipo_operacion_propiedad: 'alquiler',
    });
    contexto.contratosRepository.crear.mockResolvedValue({
      id_contrato_operacion: 'c1',
    });

    await contexto.pagosService.crearContrato({
      id_propiedad: 'p1',
      id_cliente: 'cl1',
      modalidad_pago_contrato: 'cuotas',
      precio_cierre_contrato: 1200,
      fecha_inicio_contrato: '2027-03-10',
      observaciones_contrato: '  ',
    });
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValueOnce({
      id_propiedad: 'p1',
      es_activo_propiedad: true,
      id_usuario_colocador: 'u1',
      tipo_operacion_propiedad: 'anticretico',
    });
    await contexto.pagosService.crearContrato({
      id_propiedad: 'p1',
      id_cliente: 'cl1',
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 1200,
      fecha_inicio_contrato: '2027-03-05',
    });

    expect(contexto.contratosRepository.crear).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        numero_cuotas_contrato: 12,
        fecha_fin_contrato: '2028-03-10',
        observaciones_contrato: null,
      }),
    );
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenNthCalledWith(
      1,
      'p1',
      expect.objectContaining({ estado_propiedad: 'alquilada' }),
    );
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenNthCalledWith(
      2,
      'p1',
      expect.objectContaining({ estado_propiedad: 'anticretada' }),
    );
  });

  it.each([
    [
      {
        es_activo_propiedad: false,
        id_usuario_colocador: 'u1',
        tipo_operacion_propiedad: 'venta',
      },
      null,
      'La propiedad seleccionada no se encuentra activa',
    ],
    [
      {
        es_activo_propiedad: true,
        id_usuario_colocador: 'u1',
        tipo_operacion_propiedad: 'venta',
      },
      { es_activo_usuario: false, deleted_at: null },
      'El usuario colocador de la propiedad no se encuentra activo',
    ],
    [
      {
        es_activo_propiedad: true,
        id_usuario_colocador: 'u1',
        tipo_operacion_propiedad: 'venta',
      },
      { es_activo_usuario: true, deleted_at: '2027-01-01' },
      'El usuario colocador de la propiedad no se encuentra activo',
    ],
    [
      {
        es_activo_propiedad: true,
        id_usuario_colocador: 'u1',
        tipo_operacion_propiedad: 'anticretico',
      },
      null,
      'La modalidad de pago no corresponde al tipo de operacion',
    ],
  ])(
    'NEGATIVO: rechaza crear contrato en condicion invalida %#',
    async (propiedad, colocador, mensaje) => {
      contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
        id_propiedad: 'p1',
        ...propiedad,
      });
      if (colocador) {
        contexto.usuariosRepository.obtenerPorId.mockResolvedValue(colocador);
      }

      await esperarFalloApi(
        contexto.pagosService.crearContrato({
          id_propiedad: 'p1',
          id_cliente: 'cl1',
          modalidad_pago_contrato: 'cuotas',
          precio_cierre_contrato: 10,
          fecha_inicio_contrato: '2027-03-10',
        }),
        400,
        mensaje,
      );
      expect(contexto.contratosRepository.crear).not.toHaveBeenCalled();
    },
  );

  it('POSITIVO: actualiza modalidad, cliente, precio y observaciones de un contrato sin pagos', async () => {
    await contexto.pagosService.actualizarContrato('c1', {
      modalidad_pago_contrato: 'contado',
      id_cliente: 'cl2',
      precio_cierre_contrato: 900,
      observaciones_contrato: '  Nueva   nota ',
    });
    await contexto.pagosService.actualizarContrato('c1', {});

    expect(contexto.contratosRepository.actualizar).toHaveBeenNthCalledWith(
      1,
      'c1',
      expect.objectContaining({
        id_cliente: 'cl2',
        modalidad_pago_contrato: 'contado',
        numero_cuotas_contrato: 1,
        precio_cierre_contrato: 900,
        fecha_fin_contrato: '2027-02-28',
        observaciones_contrato: 'Nueva nota',
      }),
    );
    expect(contexto.contratosRepository.actualizar).toHaveBeenNthCalledWith(
      2,
      'c1',
      expect.objectContaining({
        id_cliente: 'cl1',
        precio_cierre_contrato: 1000,
        observaciones_contrato: 'Original',
      }),
    );
    expect(
      contexto.contratosRepository.existeContratoPorPropiedad,
    ).toHaveBeenCalledWith('p1', 'c1');
  });

  it('NEGATIVO: bloquea cambiar la modalidad con pagos realizados y actualizar con cliente inactivo', async () => {
    contexto.pagosRepository.listarPorContrato.mockResolvedValueOnce([
      { estado_pago: 'pagado' },
    ]);
    await esperarFalloApi(
      contexto.pagosService.actualizarContrato('c1', {
        modalidad_pago_contrato: 'contado',
      }),
      400,
      'La modalidad de pago ya no se puede modificar porque el contrato tiene pagos realizados',
    );

    contexto.clientesRepository.obtenerPorId.mockResolvedValue({
      es_activo_cliente: false,
    });
    await esperarFalloApi(
      contexto.pagosService.actualizarContrato('c1', {}),
      400,
      'El cliente seleccionado no se encuentra activo',
    );
    expect(contexto.contratosRepository.actualizar).not.toHaveBeenCalled();
  });

  it('POSITIVO: con pagos realizados permite actualizar otros datos manteniendo la misma modalidad', async () => {
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([
      { estado_pago: 'pagado' },
    ]);

    await contexto.pagosService.actualizarContrato('c1', {
      modalidad_pago_contrato: 'cuotas',
      precio_cierre_contrato: 1100,
    });

    expect(contexto.contratosRepository.actualizar).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ precio_cierre_contrato: 1100 }),
    );
  });

  it('POSITIVO: registra la cuota 1 vencida habilitada y NEGATIVO: rechaza pagar sobre contrato anulado', async () => {
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);

    await contexto.pagosService.registrarPago('c1', {
      observaciones_pago: ' Efectivo ',
    });
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue({
      ...contratoBase,
      estado_contrato: 'anulado',
    });
    await esperarFalloApi(
      contexto.pagosService.registrarPago('c1', {}),
      400,
      'No se puede registrar pagos sobre un contrato anulado',
    );

    expect(contexto.pagosRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        numero_cuota_pago: 1,
        monto_pago: 83.33,
        fecha_programada_pago: '2027-01-31',
        fecha_realizada_pago: '2027-03-10',
        observaciones_pago: 'Efectivo',
      }),
    );
  });

  it('NEGATIVO: rechaza una cuota ya registrada no anulada (doble pago)', async () => {
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue({
      id_pago: 'x',
      estado_pago: 'pagado',
    });

    await esperarFalloApi(
      contexto.pagosService.registrarPago('c1', {}),
      409,
      'La cuota seleccionada ya fue registrada',
    );
    expect(contexto.pagosRepository.crear).not.toHaveBeenCalled();
  });

  it('POSITIVO: al completar la ultima cuota cierra contrato y propiedad con la fecha de Bolivia', async () => {
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue({
      ...contratoBase,
      numero_cuotas_contrato: 1,
      modalidad_pago_contrato: 'contado',
    });
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    contexto.pagosRepository.listarPorContrato
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ estado_pago: 'pagado' }]);

    await contexto.pagosService.registrarPago('c1', {});

    expect(contexto.contratosRepository.actualizar).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        estado_contrato: 'cerrado',
        fecha_cierre_contrato: '2027-03-10',
      }),
    );
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({ fecha_cierre_propiedad: '2027-03-10' }),
    );
  });

  it('POSITIVO: si el contrato estaba cerrado pero quedan cuotas pendientes, la sincronizacion lo reabre', async () => {
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue({
      ...contratoBase,
      estado_contrato: 'cerrado',
    });
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue({
      id_pago: 'anulado-1',
      estado_pago: 'anulado',
    });

    await contexto.pagosService.registrarPago('c1', {});

    expect(contexto.pagosRepository.actualizar).toHaveBeenCalledWith(
      'anulado-1',
      expect.objectContaining({
        estado_pago: 'pagado',
        observaciones_pago: null,
      }),
    );
    expect(contexto.contratosRepository.actualizar).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        estado_contrato: 'vigente',
        fecha_cierre_contrato: null,
      }),
    );
  });

  it('LIMITE: la fecha de Bolivia cambia a medianoche local, no a medianoche UTC', async () => {
    jest.setSystemTime(new Date('2027-03-11T03:59:59.000Z'));
    contexto.pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);

    await contexto.pagosService.registrarPago('c1', {});

    expect(contexto.pagosRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({ fecha_realizada_pago: '2027-03-10' }),
    );
  });

  it.each([
    [
      [
        { id_pago: 'p2', estado_pago: 'pagado', numero_cuota_pago: 2 },
        { id_pago: 'p1', estado_pago: 'pagado', numero_cuota_pago: 1 },
      ],
      {
        id_pago: 'p1',
        estado_pago: 'pagado',
        fecha_realizada_pago: '2027-03-10',
      },
      'Solo puedes anular el ultimo pago registrado',
    ],
    [
      [],
      {
        id_pago: 'p1',
        estado_pago: 'pagado',
        fecha_realizada_pago: '2027-03-10',
      },
      'Solo puedes anular el ultimo pago registrado',
    ],
    [
      [{ id_pago: 'p1', estado_pago: 'pagado', numero_cuota_pago: 1 }],
      {
        id_pago: 'p1',
        estado_pago: 'pendiente',
        fecha_realizada_pago: '2027-03-10',
      },
      'Solo los pagos marcados como pagados se pueden anular',
    ],
    [
      [{ id_pago: 'p1', estado_pago: 'pagado', numero_cuota_pago: 1 }],
      {
        id_pago: 'p1',
        estado_pago: 'pagado',
        fecha_realizada_pago: '2027-03-09',
      },
      'El pago solo se puede anular el mismo dia en que fue registrado',
    ],
  ])(
    'NEGATIVO: rechaza anulaciones no permitidas %#',
    async (pagos, pago, mensaje) => {
      contexto.pagosRepository.listarPorContrato.mockResolvedValue(pagos);
      contexto.pagosRepository.obtenerPorIdYContrato.mockResolvedValue(pago);

      await esperarFalloApi(
        contexto.pagosService.anularPago('c1', 'p1'),
        400,
        mensaje,
      );
      expect(contexto.pagosRepository.actualizar).not.toHaveBeenCalled();
    },
  );

  it('POSITIVO: anular el ultimo pago de un contrato vigente no modifica el contrato', async () => {
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([
      {
        id_pago: 'p1',
        estado_pago: 'pagado',
        numero_cuota_pago: 1,
        fecha_realizada_pago: '2027-03-10',
      },
    ]);
    contexto.pagosRepository.obtenerPorIdYContrato.mockResolvedValue({
      id_pago: 'p1',
      estado_pago: 'pagado',
      fecha_realizada_pago: '2027-03-10',
    });

    const respuesta = await contexto.pagosService.anularPago('c1', 'p1');

    expect(respuesta.mensaje).toBe('Pago anulado correctamente');
    expect(contexto.contratosRepository.actualizar).not.toHaveBeenCalled();
    expect(respuesta.datos.cuotas[0]).toMatchObject({ puede_anular: true });
  });

  it('POSITIVO: elimina un contrato sin pagos y busca propiedades disponibles para contrato', async () => {
    contexto.contratosRepository.buscarPropiedadesDisponibles.mockResolvedValue(
      { registros: [] },
    );

    const respuesta = await contexto.pagosService.eliminarContrato('c1');
    await contexto.pagosService.buscarPropiedadesDisponibles({});

    expect(respuesta).toEqual({
      mensaje: 'Contrato eliminado correctamente',
      datos: { id_contrato_operacion: 'c1' },
    });
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        estado_propiedad: 'disponible',
        fecha_cierre_propiedad: null,
      }),
    );
  });
});
