import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import { iniciarSesionWeb } from '../../../soporte/qa/sesion-qa';

function fechaLaPaz(desplazamientoDias = 0) {
  const fecha = new Date(Date.now() + desplazamientoDias * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
  }).format(fecha);
}

describe('Integracion real contratos y pagos (HU-14, HU-15)', () => {
  let qa: ContextoQa;
  let secretaria: UsuarioQa;
  let asesor: UsuarioQa;
  let cookies: string[];

  const prepararPropiedadYCliente = async (
    tipo: 'venta' | 'alquiler' | 'anticretico' = 'venta',
  ) => {
    const { propiedad } = await qa.datos.crearPropiedad({
      tipo,
      captador: asesor,
      colocador: asesor,
    });
    const cliente = await qa.datos.crearCliente();
    return { propiedad, cliente };
  };

  const crearContrato = async (cuerpo: Record<string, unknown>) => {
    const respuesta = await qa
      .http()
      .post('/api/pagos')
      .set('Cookie', cookies)
      .send(cuerpo);
    if (respuesta.status === 201) {
      qa.datos.registrar(
        'contratooperacion',
        'id_contrato_operacion',
        respuesta.body.datos.id_contrato_operacion,
      );
    }
    return respuesta;
  };

  beforeAll(async () => {
    qa = await crearContextoQa();
    secretaria = await qa.datos.crearUsuario('SECRETARIA');
    asesor = await qa.datos.crearUsuario('ASESOR');
    cookies = await iniciarSesionWeb(qa, secretaria);
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-14 POSITIVO: crea un contrato de venta al contado y marca la propiedad como vendida', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');

    const respuesta = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 140000,
      fecha_inicio_contrato: fechaLaPaz(),
      observaciones_contrato: '  Firma   en notaria ',
    });

    const filaPropiedad = await qa.datos.leer<Record<string, unknown>>(
      'propiedad',
      'id_propiedad',
      propiedad.id_propiedad,
    );
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos).toMatchObject({
      tipo_operacion_contrato: 'venta',
      modalidad_pago_contrato: 'contado',
      numero_cuotas_contrato: 1,
      estado_contrato: 'vigente',
      id_usuario_colocador: asesor.id_usuario,
      observaciones_contrato: 'Firma en notaria',
      total_pagos_registrados: 0,
    });
    expect(filaPropiedad?.estado_propiedad).toBe('vendida');
  });

  it('HU-14 POSITIVO: un alquiler en cuotas genera 12 cuotas y fecha fin a 12 meses', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('alquiler');
    const inicio = fechaLaPaz();

    const respuesta = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'cuotas',
      precio_cierre_contrato: 1000,
      fecha_inicio_contrato: inicio,
    });
    const cronograma = await qa
      .http()
      .get(`/api/pagos/${respuesta.body.datos.id_contrato_operacion}/cuotas`)
      .set('Cookie', cookies)
      .expect(200);

    const [anio, mes, dia] = inicio.split('-').map(Number);
    const diasMesObjetivo = new Date(Date.UTC(anio + 1, mes, 0)).getUTCDate();
    const fechaFinEsperada = `${anio + 1}-${String(mes).padStart(2, '0')}-${String(
      Math.min(dia, diasMesObjetivo),
    ).padStart(2, '0')}`;
    const cuotas = cronograma.body.datos.cuotas as Array<
      Record<string, unknown>
    >;
    const suma = cuotas.reduce(
      (total, cuota) => total + Math.round(Number(cuota.monto_pago) * 100),
      0,
    );
    expect(respuesta.body.datos.numero_cuotas_contrato).toBe(12);
    expect(respuesta.body.datos.fecha_fin_contrato).toBe(fechaFinEsperada);
    expect(cuotas).toHaveLength(12);
    expect(suma).toBe(100000);
    expect(cuotas[0]).toMatchObject({
      numero_cuota_pago: 1,
      puede_pagar: true,
      estado_pago: 'pendiente',
    });
    expect(cuotas[1]).toMatchObject({
      numero_cuota_pago: 2,
      puede_pagar: false,
    });
    expect(cuotas[11].monto_pago).toBe(83.37);
  });

  it('HU-14 NEGATIVO: rechaza un segundo contrato sobre una propiedad ya contratada', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const cuerpo = {
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 100000,
      fecha_inicio_contrato: fechaLaPaz(),
    };
    await crearContrato(cuerpo);

    const respuesta = await crearContrato(cuerpo);

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.mensaje).toBe(
      'La propiedad seleccionada ya tiene un contrato registrado',
    );
    expect(
      await qa.datos.contar('contratooperacion', {
        id_propiedad: propiedad.id_propiedad,
      }),
    ).toBe(1);
  });

  it('HU-14 NEGATIVO: rechaza modalidad contado para un alquiler sin crear contrato ni cambiar la propiedad', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('alquiler');

    const respuesta = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 3000,
      fecha_inicio_contrato: fechaLaPaz(),
    });

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'propiedad',
      'id_propiedad',
      propiedad.id_propiedad,
    );
    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'La modalidad de pago no corresponde al tipo de operacion',
    );
    expect(fila?.estado_propiedad).toBe('disponible');
    expect(
      await qa.datos.contar('contratooperacion', {
        id_propiedad: propiedad.id_propiedad,
      }),
    ).toBe(0);
  });

  it('HU-14 LIMITE: acepta inicio 5 dias atras y rechaza 6 dias atras y fechas futuras', async () => {
    const valida = await prepararPropiedadYCliente('anticretico');
    const antigua = await prepararPropiedadYCliente('anticretico');
    const futura = await prepararPropiedadYCliente('anticretico');
    const base = {
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 50000,
    };

    const conCincoDias = await crearContrato({
      ...base,
      id_propiedad: valida.propiedad.id_propiedad,
      id_cliente: valida.cliente.id_cliente,
      fecha_inicio_contrato: fechaLaPaz(-5),
    });
    const conSeisDias = await crearContrato({
      ...base,
      id_propiedad: antigua.propiedad.id_propiedad,
      id_cliente: antigua.cliente.id_cliente,
      fecha_inicio_contrato: fechaLaPaz(-6),
    });
    const manana = await crearContrato({
      ...base,
      id_propiedad: futura.propiedad.id_propiedad,
      id_cliente: futura.cliente.id_cliente,
      fecha_inicio_contrato: fechaLaPaz(1),
    });

    expect(conCincoDias.status).toBe(201);
    expect(conCincoDias.body.datos.estado_contrato).toBe('vigente');
    expect(conSeisDias.status).toBe(400);
    expect(conSeisDias.body.mensaje).toBe(
      'La fecha de inicio no puede ser mayor a 5 dias retroactivos',
    );
    expect(manana.status).toBe(400);
    expect(manana.body.mensaje).toBe('La fecha de inicio no puede ser futura');
  });

  it('HU-14 NEGATIVO: rechaza contrato con cliente archivado', async () => {
    const { propiedad } = await prepararPropiedadYCliente('venta');
    const cliente = await qa.datos.crearCliente({
      es_activo_cliente: false,
      deleted_at: new Date().toISOString(),
    });

    const respuesta = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 1000,
      fecha_inicio_contrato: fechaLaPaz(),
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'El cliente seleccionado no se encuentra activo',
    );
  });

  it('HU-14 NEGATIVO: rechaza contrato sobre propiedad sin colocador asignado', async () => {
    const { propiedad } = await qa.datos.crearPropiedad({ tipo: 'venta' });
    const cliente = await qa.datos.crearCliente();

    const respuesta = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 1000,
      fecha_inicio_contrato: fechaLaPaz(),
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'La propiedad seleccionada no tiene usuario colocador asignado',
    );
  });

  it('HU-15 POSITIVO: registra el pago unico, cierra el contrato y la propiedad; la anulacion el mismo dia lo reabre', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 120000.5,
      fecha_inicio_contrato: fechaLaPaz(),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;

    const pago = await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({ observaciones_pago: 'Transferencia' })
      .expect(201);
    const contratoCerrado = await qa.datos.leer<Record<string, unknown>>(
      'contratooperacion',
      'id_contrato_operacion',
      idContrato,
    );
    const propiedadCerrada = await qa.datos.leer<Record<string, unknown>>(
      'propiedad',
      'id_propiedad',
      propiedad.id_propiedad,
    );
    const idPago = pago.body.datos.cuotas[0].id_pago as string;

    await qa
      .http()
      .patch(`/api/pagos/${idContrato}/cuotas/${idPago}/anular`)
      .set('Cookie', cookies)
      .expect(200);
    const contratoReabierto = await qa.datos.leer<Record<string, unknown>>(
      'contratooperacion',
      'id_contrato_operacion',
      idContrato,
    );
    const pagoAnulado = await qa.datos.leer<Record<string, unknown>>(
      'pago',
      'id_pago',
      idPago,
    );
    const propiedadReabierta = await qa.datos.leer<Record<string, unknown>>(
      'propiedad',
      'id_propiedad',
      propiedad.id_propiedad,
    );

    expect(pago.body.datos.cuotas[0]).toMatchObject({
      estado_pago: 'pagado',
      monto_pago: 120000.5,
      puede_anular: true,
    });
    expect(contratoCerrado).toMatchObject({
      estado_contrato: 'cerrado',
      fecha_cierre_contrato: fechaLaPaz(),
    });
    expect(propiedadCerrada?.fecha_cierre_propiedad).toBe(fechaLaPaz());
    expect(contratoReabierto).toMatchObject({
      estado_contrato: 'vigente',
      fecha_cierre_contrato: null,
    });
    expect(pagoAnulado?.estado_pago).toBe('anulado');
    expect(propiedadReabierta?.fecha_cierre_propiedad).toBeNull();
  });

  it('HU-15 POSITIVO: tras anular, la misma cuota puede volver a pagarse reutilizando el registro', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 5000,
      fecha_inicio_contrato: fechaLaPaz(),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;
    const primerPago = await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({})
      .expect(201);
    const idPago = primerPago.body.datos.cuotas[0].id_pago as string;
    await qa
      .http()
      .patch(`/api/pagos/${idContrato}/cuotas/${idPago}/anular`)
      .set('Cookie', cookies)
      .expect(200);

    const segundoPago = await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({})
      .expect(201);

    expect(segundoPago.body.datos.cuotas[0]).toMatchObject({
      id_pago: idPago,
      estado_pago: 'pagado',
    });
    expect(
      await qa.datos.contar('pago', { id_contrato_operacion: idContrato }),
    ).toBe(1);
  });

  it('HU-15 NEGATIVO: bloquea pagar una cuota cuando el contrato ya completo todas sus cuotas', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 7000,
      fecha_inicio_contrato: fechaLaPaz(),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;
    await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({})
      .expect(201);

    const respuesta = await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({})
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'El contrato ya completo todas las cuotas programadas',
    );
    expect(
      await qa.datos.contar('pago', { id_contrato_operacion: idContrato }),
    ).toBe(1);
  });

  it('HU-15 NEGATIVO: la cuota 2 de un alquiler no esta habilitada antes de su fecha programada', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('alquiler');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'cuotas',
      precio_cierre_contrato: 2400,
      fecha_inicio_contrato: fechaLaPaz(),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;
    await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({})
      .expect(201);

    const respuesta = await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({})
      .expect(400);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'contratooperacion',
      'id_contrato_operacion',
      idContrato,
    );
    expect(respuesta.body.mensaje).toBe(
      'La cuota aun no se encuentra habilitada para pago',
    );
    expect(fila?.estado_contrato).toBe('vigente');
    expect(
      await qa.datos.contar('pago', { id_contrato_operacion: idContrato }),
    ).toBe(1);
  });

  it('HU-15 NEGATIVO: rechaza anular un pago registrado en un dia anterior y conserva el estado pagado', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 9000,
      fecha_inicio_contrato: fechaLaPaz(-2),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;
    const pago = await qa.datos.insertar<Record<string, string>>(
      'pago',
      'id_pago',
      {
        id_contrato_operacion: idContrato,
        numero_cuota_pago: 1,
        monto_pago: 9000,
        fecha_programada_pago: fechaLaPaz(-2),
        fecha_realizada_pago: fechaLaPaz(-1),
        estado_pago: 'pagado',
      },
    );

    const respuesta = await qa
      .http()
      .patch(`/api/pagos/${idContrato}/cuotas/${pago.id_pago}/anular`)
      .set('Cookie', cookies)
      .expect(400);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'pago',
      'id_pago',
      pago.id_pago,
    );
    expect(respuesta.body.mensaje).toBe(
      'El pago solo se puede anular el mismo dia en que fue registrado',
    );
    expect(fila?.estado_pago).toBe('pagado');
  });

  it('HU-14 NEGATIVO: no permite eliminar un contrato con pagos realizados', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 3000,
      fecha_inicio_contrato: fechaLaPaz(),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;
    await qa
      .http()
      .post(`/api/pagos/${idContrato}/cuotas`)
      .set('Cookie', cookies)
      .send({})
      .expect(201);

    const respuesta = await qa
      .http()
      .delete(`/api/pagos/${idContrato}`)
      .set('Cookie', cookies)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'No se puede eliminar el contrato porque ya tiene pagos realizados',
    );
    expect(
      await qa.datos.leer(
        'contratooperacion',
        'id_contrato_operacion',
        idContrato,
      ),
    ).not.toBeNull();
  });

  it('HU-14 POSITIVO: elimina un contrato sin pagos y la propiedad vuelve a estar disponible', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'cuotas',
      precio_cierre_contrato: 60000,
      fecha_inicio_contrato: fechaLaPaz(),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;

    await qa
      .http()
      .delete(`/api/pagos/${idContrato}`)
      .set('Cookie', cookies)
      .expect(200);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'propiedad',
      'id_propiedad',
      propiedad.id_propiedad,
    );
    expect(
      await qa.datos.leer(
        'contratooperacion',
        'id_contrato_operacion',
        idContrato,
      ),
    ).toBeNull();
    expect(fila?.estado_propiedad).toBe('disponible');
  });

  it('HU-14 POSITIVO: cambia la modalidad de una venta sin pagos de cuotas a contado y recalcula cuotas', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'cuotas',
      precio_cierre_contrato: 60000,
      fecha_inicio_contrato: fechaLaPaz(),
    });

    const respuesta = await qa
      .http()
      .patch(`/api/pagos/${contrato.body.datos.id_contrato_operacion}`)
      .set('Cookie', cookies)
      .send({
        modalidad_pago_contrato: 'contado',
        precio_cierre_contrato: 58000,
      })
      .expect(200);

    expect(respuesta.body.datos).toMatchObject({
      modalidad_pago_contrato: 'contado',
      numero_cuotas_contrato: 1,
    });
    expect(Number(respuesta.body.datos.precio_cierre_contrato)).toBe(58000);
  });

  it('HU-14 POSITIVO: lista propiedades disponibles para contrato excluyendo las ya contratadas', async () => {
    const libre = await prepararPropiedadYCliente('venta');
    const contratada = await prepararPropiedadYCliente('venta');
    await crearContrato({
      id_propiedad: contratada.propiedad.id_propiedad,
      id_cliente: contratada.cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 1000,
      fecha_inicio_contrato: fechaLaPaz(),
    });

    const respuesta = await qa
      .http()
      .get('/api/pagos/opciones/propiedades')
      .query({
        busqueda: `QA-${qa.datos.idEjecucion}`,
        campoBusqueda: 'codigo_publico',
        limite: 50,
      })
      .set('Cookie', cookies)
      .expect(200);

    const ids = respuesta.body.datos.registros.map(
      (p: { id_propiedad: string }) => p.id_propiedad,
    );
    expect(ids).toContain(libre.propiedad.id_propiedad);
    expect(ids).not.toContain(contratada.propiedad.id_propiedad);
  });

  it('HU-15 INVARIANTE: dos pagos simultaneos de la misma cuota producen un solo pago registrado', async () => {
    const { propiedad, cliente } = await prepararPropiedadYCliente('venta');
    const contrato = await crearContrato({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 4000,
      fecha_inicio_contrato: fechaLaPaz(),
    });
    const idContrato = contrato.body.datos.id_contrato_operacion as string;

    const respuestas = await Promise.all([
      qa
        .http()
        .post(`/api/pagos/${idContrato}/cuotas`)
        .set('Cookie', cookies)
        .send({}),
      qa
        .http()
        .post(`/api/pagos/${idContrato}/cuotas`)
        .set('Cookie', cookies)
        .send({}),
    ]);

    const estados = respuestas.map((respuesta) => respuesta.status).sort();
    expect(estados[0]).toBe(201);
    expect([400, 409]).toContain(estados[1]);
    expect(
      await qa.datos.contar('pago', {
        id_contrato_operacion: idContrato,
        estado_pago: 'pagado',
      }),
    ).toBe(1);
  });
});
