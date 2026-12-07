import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import { iniciarSesionWeb } from '../../../soporte/qa/sesion-qa';
import { congelarSoloFecha } from '../../../soporte/qa/reloj-qa';

function fechaLaPaz(desplazamientoDias = 0) {
  const fecha = new Date(Date.now() + desplazamientoDias * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
  }).format(fecha);
}

describe('Integracion real visitas administrativas (HU-16, HU-17, HU-18)', () => {
  let qa: ContextoQa;
  let secretaria: UsuarioQa;
  let asesor: UsuarioQa;
  let cookies: string[];

  const crearPropiedadAsesor = async (
    opciones: { estado?: string; activa?: boolean } = {},
  ) =>
    (
      await qa.datos.crearPropiedad({
        captador: asesor,
        colocador: asesor,
        ...opciones,
      })
    ).propiedad;

  const programar = async (cuerpo: Record<string, unknown>) => {
    const respuesta = await qa
      .http()
      .post('/api/visitas')
      .set('Cookie', cookies)
      .send(cuerpo);
    if (respuesta.status === 201) {
      qa.datos.registrar('citavisita', 'id_cita', respuesta.body.datos.id_cita);
    }
    return respuesta;
  };

  const insertarCita = async (
    idPropiedad: string,
    inicioMs: number,
    estado: string,
    duracion = 60,
  ) =>
    qa.datos.insertar<Record<string, string>>('citavisita', 'id_cita', {
      id_propiedad: idPropiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_inicio_cita: new Date(inicioMs).toISOString(),
      fecha_fin_cita: new Date(inicioMs + duracion * 60000).toISOString(),
      duracion_minutos_cita: duracion,
      estado_cita: estado,
      motivo_cancelacion_cita: estado === 'cancelada' ? 'Prueba' : null,
      es_activo_cita: ![
        'cancelada',
        'realizada',
        'no_asistio_cliente',
        'no_asistio_asesor',
      ].includes(estado),
    });

  beforeAll(async () => {
    qa = await crearContextoQa();
    secretaria = await qa.datos.crearUsuario('SECRETARIA');
    asesor = await qa.datos.crearUsuario('ASESOR');
    cookies = await iniciarSesionWeb(qa, secretaria);
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-16 POSITIVO: programa una visita con cliente registrado y la persiste en horario UTC equivalente a La Paz', async () => {
    const propiedad = await crearPropiedadAsesor();
    const cliente = await qa.datos.crearCliente();
    const fecha = fechaLaPaz(3);

    const respuesta = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fecha,
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
      lugar_encuentro_cita: '  Puerta   principal ',
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos).toMatchObject({
      estado_cita: 'pendiente',
      es_activo_cita: true,
      id_cliente: cliente.id_cliente,
      lugar_encuentro_cita: 'Puerta principal',
      fecha_inicio_cita: expect.stringContaining(`${fecha}T14:00:00`),
      fecha_fin_cita: expect.stringContaining(`${fecha}T17:00:00`),
    });
  });

  it('HU-16 POSITIVO: permite programar una visita con cliente anonimo', async () => {
    const propiedad = await crearPropiedadAsesor();

    const respuesta = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fechaLaPaz(4),
      hora_inicio_cita: '08:00',
      duracion_minutos_cita: 210,
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos.id_cliente).toBeNull();
  });

  describe('con reloj controlado en 2027-02-10 10:00 America/La_Paz', () => {
    let cookiesRelojControlado: string[];

    beforeEach(async () => {
      congelarSoloFecha(new Date('2027-02-10T14:00:00.000Z'));
      cookiesRelojControlado = await iniciarSesionWeb(qa, secretaria);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('HU-16 NEGATIVO: rechaza una visita a 23 horas y 30 minutos por falta de anticipacion minima', async () => {
      const propiedad = await crearPropiedadAsesor();

      const respuesta = await qa
        .http()
        .post('/api/visitas')
        .set('Cookie', cookiesRelojControlado)
        .send({
          id_propiedad: propiedad.id_propiedad,
          id_usuario_asesor: asesor.id_usuario,
          fecha_cita: '2027-02-11',
          hora_inicio_cita: '09:30',
          duracion_minutos_cita: 180,
        });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body.mensaje).toBe(
        'La cita debe programarse con al menos 24 horas de anticipacion',
      );
      expect(
        await qa.datos.contar('citavisita', {
          id_propiedad: propiedad.id_propiedad,
        }),
      ).toBe(0);
    });

    it('HU-16 LIMITE: acepta una visita exactamente 24 horas despues', async () => {
      const propiedad = await crearPropiedadAsesor();

      const respuesta = await qa
        .http()
        .post('/api/visitas')
        .set('Cookie', cookiesRelojControlado)
        .send({
          id_propiedad: propiedad.id_propiedad,
          id_usuario_asesor: asesor.id_usuario,
          fecha_cita: '2027-02-11',
          hora_inicio_cita: '10:00',
          duracion_minutos_cita: 180,
        });
      if (respuesta.status === 201) {
        qa.datos.registrar(
          'citavisita',
          'id_cita',
          respuesta.body.datos.id_cita,
        );
      }

      expect(respuesta.status).toBe(201);
      expect(respuesta.body.datos.fecha_inicio_cita).toContain(
        '2027-02-11T14:00:00',
      );
    });
  });

  it('HU-16 LIMITE: rechaza una visita que terminaria despues de las 22:00', async () => {
    const propiedad = await crearPropiedadAsesor();

    const respuesta = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fechaLaPaz(3),
      hora_inicio_cita: '19:00',
      duracion_minutos_cita: 210,
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'La cita debe quedar dentro del horario permitido',
    );
  });

  it('HU-16 LIMITE: acepta una visita que termina exactamente a las 22:00', async () => {
    const propiedad = await crearPropiedadAsesor();

    const respuesta = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fechaLaPaz(5),
      hora_inicio_cita: '18:00',
      duracion_minutos_cita: 240,
    });

    expect(respuesta.status).toBe(201);
  });

  it('HU-16 NEGATIVO: rechaza un cruce de agenda del mismo asesor e identifica el campo en conflicto', async () => {
    const propiedadA = await crearPropiedadAsesor();
    const propiedadB = await crearPropiedadAsesor();
    const fecha = fechaLaPaz(6);
    await programar({
      id_propiedad: propiedadA.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fecha,
      hora_inicio_cita: '09:00',
      duracion_minutos_cita: 180,
    });

    const respuesta = await programar({
      id_propiedad: propiedadB.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fecha,
      hora_inicio_cita: '11:00',
      duracion_minutos_cita: 180,
    });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body.mensaje).toBe(
      'Ya existe una cita programada en ese horario',
    );
    expect(respuesta.body.errores).toEqual([
      expect.objectContaining({ campo: 'id_usuario_asesor' }),
    ]);
    expect(
      await qa.datos.contar('citavisita', {
        id_propiedad: propiedadB.id_propiedad,
      }),
    ).toBe(0);
  });

  it('HU-16 NEGATIVO: rechaza programar una visita en una propiedad no disponible', async () => {
    const propiedad = await crearPropiedadAsesor({ estado: 'vendida' });

    const respuesta = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fechaLaPaz(3),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'La propiedad seleccionada no esta disponible para nuevas visitas',
    );
  });

  it('HU-16 NEGATIVO: rechaza asignar una propiedad no vinculada al asesor', async () => {
    const otroAsesor = await qa.datos.crearUsuario('ASESOR');
    const { propiedad } = await qa.datos.crearPropiedad({
      captador: otroAsesor,
      colocador: otroAsesor,
    });

    const respuesta = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fechaLaPaz(3),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'La propiedad seleccionada no esta vinculada al asesor elegido',
    );
  });

  it('HU-16 POSITIVO: la disponibilidad del dia devuelve el bloque ocupado recien programado', async () => {
    const propiedad = await crearPropiedadAsesor();
    const fecha = fechaLaPaz(7);
    const cita = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fecha,
      hora_inicio_cita: '15:00',
      duracion_minutos_cita: 180,
    });

    const respuesta = await qa
      .http()
      .get('/api/visitas/disponibilidad')
      .query({
        id_usuario_asesor: asesor.id_usuario,
        id_propiedad: propiedad.id_propiedad,
        fecha_cita: fecha,
      })
      .set('Cookie', cookies)
      .expect(200);

    expect(respuesta.body.datos.fecha_cita).toBe(fecha);
    expect(
      respuesta.body.datos.bloques_ocupados.map(
        (b: { id_cita: string }) => b.id_cita,
      ),
    ).toContain(cita.body.datos.id_cita);
  });

  it('HU-17 POSITIVO: confirma y luego cancela una visita futura con motivo registrado', async () => {
    const propiedad = await crearPropiedadAsesor();
    const cita = await programar({
      id_propiedad: propiedad.id_propiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fechaLaPaz(8),
      hora_inicio_cita: '10:30',
      duracion_minutos_cita: 180,
    });
    const idCita = cita.body.datos.id_cita as string;

    await qa
      .http()
      .patch(`/api/visitas/${idCita}/confirmar`)
      .set('Cookie', cookies)
      .expect(200);
    const confirmada = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      idCita,
    );
    await qa
      .http()
      .patch(`/api/visitas/${idCita}/cancelar`)
      .set('Cookie', cookies)
      .expect(200);
    const cancelada = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      idCita,
    );

    expect(confirmada).toMatchObject({
      estado_cita: 'confirmada',
      es_activo_cita: true,
    });
    expect(cancelada).toMatchObject({
      estado_cita: 'cancelada',
      es_activo_cita: false,
      motivo_cancelacion_cita: 'Cancelada desde la web administrativa',
    });
  });

  it('HU-17 NEGATIVO: no permite confirmar una visita ya confirmada', async () => {
    const propiedad = await crearPropiedadAsesor();
    const cita = await insertarCita(
      propiedad.id_propiedad,
      Date.now() + 3 * 86400000,
      'confirmada',
    );

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/${cita.id_cita}/confirmar`)
      .set('Cookie', cookies)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'Solo las citas pendientes se pueden confirmar',
    );
  });

  it('HU-17 POSITIVO: marca como realizada una visita ya iniciada y la cierra', async () => {
    const propiedad = await crearPropiedadAsesor();
    const cita = await insertarCita(
      propiedad.id_propiedad,
      Date.now() - 60 * 60000,
      'confirmada',
      120,
    );

    await qa
      .http()
      .patch(`/api/visitas/${cita.id_cita}/realizar`)
      .set('Cookie', cookies)
      .expect(200);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );
    expect(fila).toMatchObject({
      estado_cita: 'realizada',
      es_activo_cita: false,
    });
  });

  it('HU-17 NEGATIVO: no permite marcar como realizada una visita futura', async () => {
    const propiedad = await crearPropiedadAsesor();
    const cita = await insertarCita(
      propiedad.id_propiedad,
      Date.now() + 2 * 86400000,
      'confirmada',
    );

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/${cita.id_cita}/realizar`)
      .set('Cookie', cookies)
      .expect(400);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );
    expect(respuesta.body.mensaje).toBe('La cita aun no puede cerrarse');
    expect(fila?.estado_cita).toBe('confirmada');
  });

  it('HU-17 POSITIVO: registra inasistencia del cliente y luego reactiva la visita como pendiente', async () => {
    const propiedad = await crearPropiedadAsesor();
    const cita = await insertarCita(
      propiedad.id_propiedad,
      Date.now() - 30 * 60000,
      'pendiente',
    );

    await qa
      .http()
      .patch(`/api/visitas/${cita.id_cita}/no-asistio-cliente`)
      .set('Cookie', cookies)
      .expect(200);
    const conInasistencia = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );
    await qa
      .http()
      .patch(`/api/visitas/${cita.id_cita}/reactivar`)
      .set('Cookie', cookies)
      .expect(200);
    const reactivada = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );

    expect(conInasistencia).toMatchObject({
      estado_cita: 'no_asistio_cliente',
      es_activo_cita: false,
    });
    expect(reactivada).toMatchObject({
      estado_cita: 'pendiente',
      es_activo_cita: true,
    });
  });

  it('HU-17 NEGATIVO: solo permite eliminar fisicamente visitas canceladas', async () => {
    const propiedad = await crearPropiedadAsesor();
    const pendiente = await insertarCita(
      propiedad.id_propiedad,
      Date.now() + 3 * 86400000,
      'pendiente',
    );
    const cancelada = await insertarCita(
      propiedad.id_propiedad,
      Date.now() + 4 * 86400000,
      'cancelada',
    );

    const rechazo = await qa
      .http()
      .delete(`/api/visitas/${pendiente.id_cita}`)
      .set('Cookie', cookies)
      .expect(400);
    await qa
      .http()
      .delete(`/api/visitas/${cancelada.id_cita}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(rechazo.body.mensaje).toBe(
      'Solo las citas canceladas se pueden eliminar de forma permanente',
    );
    expect(
      await qa.datos.leer('citavisita', 'id_cita', pendiente.id_cita),
    ).not.toBeNull();
    expect(
      await qa.datos.leer('citavisita', 'id_cita', cancelada.id_cita),
    ).toBeNull();
  });

  it('HU-18 POSITIVO: el dashboard lista las confirmadas vencidas y la ayuda operativa las marca como inasistencia del asesor', async () => {
    const propiedad = await crearPropiedadAsesor();
    const vencida = await insertarCita(
      propiedad.id_propiedad,
      Date.now() - 3 * 86400000,
      'confirmada',
    );

    const dashboard = await qa
      .http()
      .get('/api/visitas/dashboard')
      .set('Cookie', cookies)
      .expect(200);
    const ayuda = await qa
      .http()
      .patch('/api/visitas/dashboard/confirmadas-vencidas/no-asistio-asesor')
      .set('Cookie', cookies)
      .expect(200);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      vencida.id_cita,
    );
    expect(dashboard.body.datos.fecha_operativa).toBe(fechaLaPaz());
    expect(
      dashboard.body.datos.citas_confirmadas_vencidas.map(
        (c: { id_cita: string }) => c.id_cita,
      ),
    ).toContain(vencida.id_cita);
    expect(ayuda.body.datos.id_citas_actualizadas).toContain(vencida.id_cita);
    expect(fila).toMatchObject({
      estado_cita: 'no_asistio_asesor',
      es_activo_cita: false,
    });
  });

  it('HU-20 POSITIVO: busca visitas por CI del asesor y devuelve paginacion consistente', async () => {
    const propiedad = await crearPropiedadAsesor();
    await insertarCita(
      propiedad.id_propiedad,
      Date.now() + 9 * 86400000,
      'pendiente',
    );

    const respuesta = await qa
      .http()
      .get('/api/visitas')
      .query({
        busqueda: asesor.ci_empleado,
        campoBusqueda: 'asesor_ci',
        limite: 50,
      })
      .set('Cookie', cookies)
      .expect(200);

    expect(respuesta.body.datos.registros.length).toBeGreaterThan(0);
    expect(
      respuesta.body.datos.registros.every(
        (visita: { id_usuario_asesor: string }) =>
          visita.id_usuario_asesor === asesor.id_usuario,
      ),
    ).toBe(true);
    expect(respuesta.body.datos.paginacion).toMatchObject({
      pagina: 1,
      limite: 50,
    });
  });

  it('HU-20 NEGATIVO: rechaza una busqueda por fecha con formato invalido', async () => {
    const respuesta = await qa
      .http()
      .get('/api/visitas')
      .query({ busqueda: '24/11/2026', campoBusqueda: 'fecha' })
      .set('Cookie', cookies)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'La fecha de busqueda no tiene un formato valido',
    );
  });
});
