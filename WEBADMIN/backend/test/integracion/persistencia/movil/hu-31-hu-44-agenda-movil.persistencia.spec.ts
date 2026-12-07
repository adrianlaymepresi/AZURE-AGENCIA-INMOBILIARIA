import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import { iniciarSesionMovil } from '../../../soporte/qa/sesion-qa';

function fechaLaPaz(desplazamientoDias = 0) {
  const fecha = new Date(Date.now() + desplazamientoDias * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
  }).format(fecha);
}

const METROS_POR_GRADO_LATITUD = 111195;

describe('Integracion real API movil del asesor (HU-31 a HU-44)', () => {
  let qa: ContextoQa;
  let asesor: UsuarioQa;
  let otroAsesor: UsuarioQa;
  let bearer: string;
  let bearerOtro: string;
  let propiedad: Record<string, string>;
  let direccion: Record<string, string>;

  const insertarCita = async (
    inicioMs: number,
    estado: string,
    duracion = 60,
    asesorCita = asesor,
    idPropiedad?: string,
  ) =>
    qa.datos.insertar<Record<string, string>>('citavisita', 'id_cita', {
      id_propiedad: idPropiedad ?? propiedad.id_propiedad,
      id_usuario_asesor: asesorCita.id_usuario,
      fecha_inicio_cita: new Date(inicioMs).toISOString(),
      fecha_fin_cita: new Date(inicioMs + duracion * 60000).toISOString(),
      duracion_minutos_cita: duracion,
      estado_cita: estado,
    });

  beforeAll(async () => {
    qa = await crearContextoQa();
    asesor = await qa.datos.crearUsuario('ASESOR');
    otroAsesor = await qa.datos.crearUsuario('ASESOR');
    const creada = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
      direccion: { latitud_direccion: -16.5, longitud_direccion: -68.13 },
    });
    propiedad = creada.propiedad;
    direccion = creada.direccion;
    bearer = `Bearer ${(await iniciarSesionMovil(qa, asesor)).token_acceso}`;
    bearerOtro = `Bearer ${(await iniciarSesionMovil(qa, otroAsesor)).token_acceso}`;
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-31 NEGATIVO: rechaza el login movil de una SECRETARIA con credenciales correctas', async () => {
    const secretaria = await qa.datos.crearUsuario('SECRETARIA');

    const respuesta = await qa
      .http()
      .post('/api/auth/movil/iniciar-sesion')
      .send({
        nombre_usuario: secretaria.nombre_usuario,
        contrasenia: secretaria.contrasenia,
      })
      .expect(401);

    expect(respuesta.body.mensaje).toBe(
      'Tu usuario no tiene acceso a la aplicacion movil',
    );
  });

  it('HU-32 POSITIVO: renueva la sesion movil con token de refresco y obtiene un nuevo par de tokens', async () => {
    const tokens = await iniciarSesionMovil(qa, asesor);

    const respuesta = await qa
      .http()
      .post('/api/auth/movil/refrescar')
      .send({ token_refresco: tokens.token_refresco })
      .expect(201);

    expect(respuesta.body.datos.token_acceso).toEqual(expect.any(String));
    expect(respuesta.body.datos.usuario.rol).toBe('ASESOR');
  });

  it('HU-32 NEGATIVO: rechaza un token de refresco alterado', async () => {
    const tokens = await iniciarSesionMovil(qa, asesor);

    await qa
      .http()
      .post('/api/auth/movil/refrescar')
      .send({ token_refresco: `${tokens.token_refresco.slice(0, -2)}xx` })
      .expect(401);
  });

  it('HU-33 POSITIVO: devuelve el perfil movil con Bearer sin datos sensibles', async () => {
    const respuesta = await qa
      .http()
      .get('/api/auth/movil/perfil')
      .set('Authorization', bearer)
      .expect(200);

    expect(respuesta.body.datos).toMatchObject({
      id_usuario: asesor.id_usuario,
      rol: 'ASESOR',
    });
    expect(JSON.stringify(respuesta.body)).not.toMatch(
      /contrasenia_usuario|\$2[aby]\$/,
    );
  });

  it('HU-34 NEGATIVO: rechaza un cambio de contrasenia movil cuya confirmacion no coincide', async () => {
    const respuesta = await qa
      .http()
      .patch('/api/auth/movil/cambiar-contrasenia')
      .set('Authorization', bearer)
      .send({
        contrasenia_actual: asesor.contrasenia,
        contrasenia_nueva: 'NuevaMovil#2026',
        confirmar_contrasenia_nueva: 'Diferente#2026',
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'La confirmacion de la contrasenia no coincide',
    );
  });

  it('HU-34 NEGATIVO: rechaza una nueva contrasenia igual a la actual', async () => {
    const respuesta = await qa
      .http()
      .patch('/api/auth/movil/cambiar-contrasenia')
      .set('Authorization', bearer)
      .send({
        contrasenia_actual: asesor.contrasenia,
        contrasenia_nueva: asesor.contrasenia,
        confirmar_contrasenia_nueva: asesor.contrasenia,
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'La nueva contrasenia debe ser diferente a la actual',
    );
  });

  it('HU-35 POSITIVO: actualiza la foto de perfil movil en Storage QA y la expone en el perfil', async () => {
    const respuesta = await qa
      .http()
      .patch('/api/auth/movil/perfil/foto')
      .set('Authorization', bearer)
      .attach('archivo', Buffer.alloc(1024, 7), {
        filename: 'perfil.webp',
        contentType: 'image/webp',
      })
      .expect(200);
    const fila = await qa.datos.leer<Record<string, string>>(
      'usuario',
      'id_usuario',
      asesor.id_usuario,
    );
    qa.datos.registrarArchivo(
      fila!.nombre_bucket_foto_usuario,
      fila!.ruta_foto_usuario,
    );

    expect(respuesta.body.datos).toMatchObject({
      tipo_mime_foto_usuario: 'image/webp',
      tamano_bytes_foto_usuario: 1024,
    });
    expect(fila?.ruta_foto_usuario).toMatch(
      new RegExp(`^usuarios/${asesor.id_usuario}/perfil-`),
    );
  });

  it('HU-35 LIMITE: rechaza una foto movil de 1 MiB + 1 byte', async () => {
    const respuesta = await qa
      .http()
      .patch('/api/auth/movil/perfil/foto')
      .set('Authorization', bearer)
      .attach('archivo', Buffer.alloc(1024 * 1024 + 1, 1), {
        filename: 'grande.jpg',
        contentType: 'image/jpeg',
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'La imagen supera el limite de 1024 KB',
    );
  });

  it('HU-40 POSITIVO: crea una visita movil confirmada con 5 minutos mas un margen de anticipacion', async () => {
    const respuesta = await qa
      .http()
      .post('/api/visitas/movil')
      .set('Authorization', bearer)
      .send({
        id_propiedad: propiedad.id_propiedad,
        fecha_cita: fechaLaPaz(2),
        hora_inicio_cita: '07:00',
        duracion_minutos_cita: 30,
        estado_cita: 'confirmada',
        recordatorio_minutos_cita: 45,
      })
      .expect(201);
    qa.datos.registrar('citavisita', 'id_cita', respuesta.body.datos.id_cita);

    expect(respuesta.body.mensaje).toBe(
      'Cita creada como confirmada correctamente',
    );
    expect(respuesta.body.datos).toMatchObject({
      id_usuario_asesor: asesor.id_usuario,
      estado_cita: 'confirmada',
      recordatorio_minutos_cita: 45,
    });
  });

  it('HU-40 NEGATIVO: rechaza crear visita movil sobre una propiedad donde el asesor no es colocador', async () => {
    const { propiedad: ajena } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: otroAsesor,
    });

    const respuesta = await qa
      .http()
      .post('/api/visitas/movil')
      .set('Authorization', bearer)
      .send({
        id_propiedad: ajena.id_propiedad,
        fecha_cita: fechaLaPaz(2),
        hora_inicio_cita: '12:00',
        duracion_minutos_cita: 60,
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'La propiedad seleccionada no esta asignada a tu usuario colocador',
    );
  });

  it('HU-38 POSITIVO: lista solo la agenda del asesor autenticado con filtros y paginacion', async () => {
    const propia = await insertarCita(Date.now() + 10 * 86400000, 'pendiente');
    const { propiedad: propiedadOtro } = await qa.datos.crearPropiedad({
      captador: otroAsesor,
      colocador: otroAsesor,
    });
    const ajena = await insertarCita(
      Date.now() + 10 * 86400000,
      'pendiente',
      60,
      otroAsesor,
      propiedadOtro.id_propiedad,
    );

    const respuesta = await qa
      .http()
      .get('/api/visitas/movil')
      .query({
        estado_cita: 'pendiente',
        limite: 20,
        busqueda_propiedad: propiedad.codigo_publico_propiedad,
      })
      .set('Authorization', bearer)
      .expect(200);

    const ids = respuesta.body.datos.registros.map(
      (visita: { id_cita: string }) => visita.id_cita,
    );
    expect(ids).toContain(propia.id_cita);
    expect(ids).not.toContain(ajena.id_cita);
    expect(respuesta.body.datos.paginacion.limite).toBe(20);
  });

  it('HU-39 POSITIVO: el calendario devuelve visitas dentro del rango solicitado', async () => {
    const cita = await insertarCita(Date.now() + 12 * 86400000, 'confirmada');

    const respuesta = await qa
      .http()
      .get('/api/visitas/movil/calendario')
      .query({ fecha_desde: fechaLaPaz(11), fecha_hasta: fechaLaPaz(13) })
      .set('Authorization', bearer)
      .expect(200);

    expect(
      respuesta.body.datos.map((visita: { id_cita: string }) => visita.id_cita),
    ).toContain(cita.id_cita);
  });

  it('HU-39 LIMITE: rechaza un calendario de 63 dias y acepta 62', async () => {
    const rechazo = await qa
      .http()
      .get('/api/visitas/movil/calendario')
      .query({ fecha_desde: '2027-01-01', fecha_hasta: '2027-03-04' })
      .set('Authorization', bearer)
      .expect(400);
    await qa
      .http()
      .get('/api/visitas/movil/calendario')
      .query({ fecha_desde: '2027-01-01', fecha_hasta: '2027-03-03' })
      .set('Authorization', bearer)
      .expect(200);

    expect(rechazo.body.mensaje).toBe(
      'El rango del calendario es demasiado amplio',
    );
  });

  it('HU-41 POSITIVO: edita una cita propia pendiente cambiando a cliente anonimo', async () => {
    const cliente = await qa.datos.crearCliente();
    const cita = await qa.datos.insertar<Record<string, string>>(
      'citavisita',
      'id_cita',
      {
        id_propiedad: propiedad.id_propiedad,
        id_cliente: cliente.id_cliente,
        id_usuario_asesor: asesor.id_usuario,
        fecha_inicio_cita: new Date(Date.now() + 15 * 86400000).toISOString(),
        fecha_fin_cita: new Date(
          Date.now() + 15 * 86400000 + 3600000,
        ).toISOString(),
        duracion_minutos_cita: 60,
        estado_cita: 'pendiente',
      },
    );

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/movil/${cita.id_cita}`)
      .set('Authorization', bearer)
      .send({
        id_cliente: null,
        fecha_cita: fechaLaPaz(16),
        hora_inicio_cita: '16:30',
        duracion_minutos_cita: 90,
      })
      .expect(200);

    expect(respuesta.body.datos).toMatchObject({
      id_cliente: null,
      estado_cita: 'pendiente',
      duracion_minutos_cita: 90,
    });
  });

  it('HU-41 NEGATIVO: rechaza editar una cita confirmada desde movil sin modificarla', async () => {
    const cita = await insertarCita(Date.now() + 17 * 86400000, 'confirmada');

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/movil/${cita.id_cita}`)
      .set('Authorization', bearer)
      .send({ nota_cita: 'Cambio no permitido' })
      .expect(400);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );
    expect(respuesta.body.mensaje).toBe(
      'Solo las citas pendientes se pueden editar desde la app movil',
    );
    expect(fila?.nota_cita).toBeNull();
  });

  it('HU-41 NEGATIVO: otro asesor no puede editar una cita ajena', async () => {
    const cita = await insertarCita(Date.now() + 18 * 86400000, 'pendiente');

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/movil/${cita.id_cita}`)
      .set('Authorization', bearerOtro)
      .send({ nota_cita: 'Intrusion' })
      .expect(400);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );
    expect(respuesta.body.mensaje).toBe(
      'La cita seleccionada no pertenece a tu agenda movil',
    );
    expect(fila?.nota_cita).toBeNull();
  });

  it('HU-42 POSITIVO: elimina fisicamente una cita confirmada propia', async () => {
    const cita = await insertarCita(Date.now() + 19 * 86400000, 'confirmada');

    await qa
      .http()
      .delete(`/api/visitas/movil/${cita.id_cita}`)
      .set('Authorization', bearer)
      .expect(200);

    expect(
      await qa.datos.leer('citavisita', 'id_cita', cita.id_cita),
    ).toBeNull();
  });

  it('HU-42 NEGATIVO: no elimina una cita pendiente ni una cita ajena', async () => {
    const pendiente = await insertarCita(
      Date.now() + 20 * 86400000,
      'pendiente',
    );
    const confirmada = await insertarCita(
      Date.now() + 21 * 86400000,
      'confirmada',
    );

    const rechazoPendiente = await qa
      .http()
      .delete(`/api/visitas/movil/${pendiente.id_cita}`)
      .set('Authorization', bearer)
      .expect(400);
    await qa
      .http()
      .delete(`/api/visitas/movil/${confirmada.id_cita}`)
      .set('Authorization', bearerOtro)
      .expect(400);

    expect(rechazoPendiente.body.mensaje).toBe(
      'Solo las citas confirmadas se pueden eliminar desde la app movil',
    );
    expect(
      await qa.datos.leer('citavisita', 'id_cita', pendiente.id_cita),
    ).not.toBeNull();
    expect(
      await qa.datos.leer('citavisita', 'id_cita', confirmada.id_cita),
    ).not.toBeNull();
  });

  it('HU-43 POSITIVO: la disponibilidad movil excluye la cita que se esta editando', async () => {
    const fecha = fechaLaPaz(22);
    const inicio = Date.parse(`${fecha}T15:00:00.000Z`);
    const cita = await insertarCita(inicio, 'pendiente');

    const conCita = await qa
      .http()
      .get('/api/visitas/movil/disponibilidad')
      .query({ fecha_cita: fecha, id_propiedad: propiedad.id_propiedad })
      .set('Authorization', bearer)
      .expect(200);
    const excluyendo = await qa
      .http()
      .get('/api/visitas/movil/disponibilidad')
      .query({
        fecha_cita: fecha,
        id_propiedad: propiedad.id_propiedad,
        id_cita_excluir: cita.id_cita,
      })
      .set('Authorization', bearer)
      .expect(200);

    const ids = (cuerpo: {
      datos: { bloques_ocupados: Array<{ id_cita: string }> };
    }) => cuerpo.datos.bloques_ocupados.map((bloque) => bloque.id_cita);
    expect(ids(conCita.body)).toContain(cita.id_cita);
    expect(ids(excluyendo.body)).not.toContain(cita.id_cita);
  });

  it('HU-44 POSITIVO: marca asistencia dentro del radio y la ventana, dejando la cita realizada', async () => {
    const cita = await insertarCita(Date.now() + 5 * 60000, 'confirmada', 60);

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/movil/${cita.id_cita}/asistencia`)
      .set('Authorization', bearer)
      .send({
        latitud_usuario:
          Number(direccion.latitud_direccion) + 100 / METROS_POR_GRADO_LATITUD,
        longitud_usuario: Number(direccion.longitud_direccion),
      })
      .expect(200);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );
    expect(respuesta.body.mensaje).toBe('Asistencia marcada correctamente');
    expect(fila).toMatchObject({
      estado_cita: 'realizada',
      es_activo_cita: false,
    });
    expect(String(fila?.observacion_resultado_cita)).toContain(
      'Distancia aproximada: 100 metros',
    );
  });

  it('HU-44 NEGATIVO: rechaza asistencia a 130 metros sin cambiar el estado', async () => {
    const cita = await insertarCita(Date.now() + 5 * 60000, 'confirmada', 60);

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/movil/${cita.id_cita}/asistencia`)
      .set('Authorization', bearer)
      .send({
        latitud_usuario:
          Number(direccion.latitud_direccion) + 130 / METROS_POR_GRADO_LATITUD,
        longitud_usuario: Number(direccion.longitud_direccion),
      })
      .expect(400);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      cita.id_cita,
    );
    expect(respuesta.body.mensaje).toBe(
      'Aun no estas dentro de la zona permitida para marcar asistencia',
    );
    expect(fila?.estado_cita).toBe('confirmada');
  });

  it('HU-44 NEGATIVO: rechaza asistencia antes de los 15 minutos previos al inicio', async () => {
    const cita = await insertarCita(Date.now() + 25 * 60000, 'confirmada', 60);

    const respuesta = await qa
      .http()
      .patch(`/api/visitas/movil/${cita.id_cita}/asistencia`)
      .set('Authorization', bearer)
      .send({
        latitud_usuario: Number(direccion.latitud_direccion),
        longitud_usuario: Number(direccion.longitud_direccion),
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe('La asistencia aun no se puede marcar');
  });

  it('HU-37 POSITIVO: al consultar visitas de hoy, una confirmada con ventana vencida se cierra como inasistencia del asesor', async () => {
    const vencida = await insertarCita(
      Date.now() - 3 * 3600000,
      'confirmada',
      60,
    );

    await qa
      .http()
      .get('/api/visitas/movil/hoy')
      .set('Authorization', bearer)
      .expect(200);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'citavisita',
      'id_cita',
      vencida.id_cita,
    );
    expect(fila).toMatchObject({
      estado_cita: 'no_asistio_asesor',
      es_activo_cita: false,
    });
  });

  it('HU-47 NEGATIVO: rechaza el acceso a la agenda movil sin token', async () => {
    const respuesta = await qa.http().get('/api/visitas/movil').expect(401);

    expect(respuesta.body).toEqual(
      expect.objectContaining({
        exito: false,
        mensaje: 'Debes iniciar sesion para continuar',
      }),
    );
  });
});
