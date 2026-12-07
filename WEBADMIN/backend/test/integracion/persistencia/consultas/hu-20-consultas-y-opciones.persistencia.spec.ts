import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import {
  iniciarSesionMovil,
  iniciarSesionWeb,
} from '../../../soporte/qa/sesion-qa';

function fechaLaPaz(desplazamientoDias = 0) {
  const fecha = new Date(Date.now() + desplazamientoDias * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
  }).format(fecha);
}

describe('Integracion real de consultas por id, listados, opciones de agenda y mapa (HU-03, HU-05 a HU-20, HU-40)', () => {
  let qa: ContextoQa;
  let administrador: UsuarioQa;
  let asesor: UsuarioQa;
  let cookies: string[];
  let bearer: string;

  beforeAll(async () => {
    qa = await crearContextoQa();
    administrador = await qa.datos.crearUsuario('ADMINISTRADOR');
    asesor = await qa.datos.crearUsuario('ASESOR', {
      empleado: { nombres_completo_empleado: 'ASESOR CONSULTA' },
    });
    cookies = await iniciarSesionWeb(qa, administrador);
    bearer = `Bearer ${(await iniciarSesionMovil(qa, asesor)).token_acceso}`;
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-04 HU-05 HU-06 POSITIVO: consulta por id de rol, empleado y usuario devuelve el registro persistido sin hash', async () => {
    const rol = await qa
      .http()
      .get(`/api/roles/${asesor.id_rol}`)
      .set('Cookie', cookies)
      .expect(200);
    const empleado = await qa
      .http()
      .get(`/api/empleados/${asesor.id_empleado}`)
      .set('Cookie', cookies)
      .expect(200);
    const usuario = await qa
      .http()
      .get(`/api/usuarios/${asesor.id_usuario}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(rol.body.datos.nombre_rol).toBe('ASESOR');
    expect(empleado.body.datos).toMatchObject({
      id_empleado: asesor.id_empleado,
      ci_empleado: asesor.ci_empleado,
    });
    expect(usuario.body.datos).toMatchObject({ id_usuario: asesor.id_usuario });
    expect(usuario.body.datos).not.toHaveProperty('contrasenia_usuario');
  });

  it('HU-04 NEGATIVO: un id de rol no numerico es rechazado por ParseIntPipe', async () => {
    const respuesta = await qa
      .http()
      .get('/api/roles/abc')
      .set('Cookie', cookies)
      .expect(400);

    expect(respuesta.body.exito).toBe(false);
  });

  it('HU-05 HU-20 POSITIVO: lista empleados buscando por CI y actualiza el telefono', async () => {
    const listado = await qa
      .http()
      .get('/api/empleados')
      .query({ busqueda: asesor.ci_empleado, campoBusqueda: 'ci_empleado' })
      .set('Cookie', cookies)
      .expect(200);
    const actualizado = await qa
      .http()
      .patch(`/api/empleados/${asesor.id_empleado}`)
      .set('Cookie', cookies)
      .send({ telefono_empleado: '+59177777777' })
      .expect(200);

    expect(
      listado.body.datos.registros.map(
        (e: { id_empleado: string }) => e.id_empleado,
      ),
    ).toEqual([asesor.id_empleado]);
    expect(actualizado.body.datos.telefono_empleado).toBe('+59177777777');
  });

  it('HU-06 NEGATIVO: actualizar un usuario con una contrasenia debil es rechazado por DTO', async () => {
    const respuesta = await qa
      .http()
      .patch(`/api/usuarios/${asesor.id_usuario}`)
      .set('Cookie', cookies)
      .send({ contrasenia_usuario: 'debil' })
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'contrasenia_usuario' }),
      ]),
    );
  });

  it('HU-07 POSITIVO: actualiza el telefono de un cliente', async () => {
    const cliente = await qa.datos.crearCliente();

    const respuesta = await qa
      .http()
      .patch(`/api/clientes/${cliente.id_cliente}`)
      .set('Cookie', cookies)
      .send({
        telefono_cliente: '+59160000000',
        origen_cliente: 'redes_sociales',
      })
      .expect(200);

    expect(respuesta.body.datos).toMatchObject({
      telefono_cliente: '+59160000000',
      origen_cliente: 'redes_sociales',
    });
  });

  it('HU-08 POSITIVO: lista, consulta, archiva y reactiva propietarios', async () => {
    const propietario = await qa.datos.crearPropietario();

    const listado = await qa
      .http()
      .get('/api/propietarios')
      .query({
        busqueda: propietario.ci_propietario,
        campoBusqueda: 'ci_propietario',
      })
      .set('Cookie', cookies)
      .expect(200);
    await qa
      .http()
      .get(`/api/propietarios/${propietario.id_propietario}`)
      .set('Cookie', cookies)
      .expect(200);
    await qa
      .http()
      .patch(`/api/propietarios/${propietario.id_propietario}/archivar`)
      .set('Cookie', cookies)
      .expect(200);
    const archivado = await qa.datos.leer<Record<string, unknown>>(
      'propietario',
      'id_propietario',
      propietario.id_propietario,
    );
    await qa
      .http()
      .patch(`/api/propietarios/${propietario.id_propietario}/reactivar`)
      .set('Cookie', cookies)
      .expect(200);

    expect(listado.body.datos.registros).toHaveLength(1);
    expect(archivado).toMatchObject({ es_activo_propietario: false });
    expect(
      await qa.datos.leer(
        'propietario',
        'id_propietario',
        propietario.id_propietario,
      ),
    ).toMatchObject({ es_activo_propietario: true });
  });

  it('HU-09 POSITIVO: lista direcciones buscando por calle y consulta una por id', async () => {
    const direccion = await qa.datos.crearDireccion();

    const listado = await qa
      .http()
      .get('/api/direcciones')
      .query({ busqueda: direccion.calle_direccion, campoBusqueda: 'calle' })
      .set('Cookie', cookies)
      .expect(200);
    const detalle = await qa
      .http()
      .get(`/api/direcciones/${direccion.id_direccion}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(
      listado.body.datos.registros.map(
        (d: { id_direccion: string }) => d.id_direccion,
      ),
    ).toEqual([direccion.id_direccion]);
    expect(detalle.body.datos.calle_direccion).toBe(direccion.calle_direccion);
  });

  it('HU-09 NEGATIVO: si el proveedor de mapas no responde, la busqueda y la reversa informan un error controlado para registro manual', async () => {
    const texto = await qa
      .http()
      .get('/api/direcciones/mapa/buscar')
      .query({ texto: 'Plaza Murillo', proveedor: 'openstreetmap' })
      .set('Cookie', cookies)
      .expect(400);
    const reversa = await qa
      .http()
      .get('/api/direcciones/mapa/reversa')
      .query({
        latitud_direccion: -16.5,
        longitud_direccion: -68.1,
        proveedor: 'openstreetmap',
      })
      .set('Cookie', cookies)
      .expect(400);

    expect(texto.body.mensaje).toBe(
      'No se pudo consultar OpenStreetMap en este momento.',
    );
    expect(reversa.body.mensaje).toBe(
      'No se pudo consultar OpenStreetMap en este momento.',
    );
  });

  it('HU-10 HU-12 HU-13 POSITIVO: lista propiedades, consulta una por id y lista sus imagenes y documentos vacios', async () => {
    const { propiedad } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
    });

    const listado = await qa
      .http()
      .get('/api/propiedades')
      .query({ busqueda: propiedad.codigo_publico_propiedad })
      .set('Cookie', cookies)
      .expect(200);
    const detalle = await qa
      .http()
      .get(`/api/propiedades/${propiedad.id_propiedad}`)
      .set('Cookie', cookies)
      .expect(200);
    const imagenes = await qa
      .http()
      .get(`/api/propiedades/${propiedad.id_propiedad}/imagenes`)
      .set('Cookie', cookies)
      .expect(200);
    const documentos = await qa
      .http()
      .get(`/api/propiedades/${propiedad.id_propiedad}/documentos`)
      .set('Cookie', cookies)
      .expect(200);

    expect(listado.body.datos.registros).toHaveLength(1);
    expect(detalle.body.datos).toMatchObject({
      id_propiedad: propiedad.id_propiedad,
      colocador: { id_usuario: asesor.id_usuario },
    });
    expect(imagenes.body.datos.registros).toEqual([]);
    expect(documentos.body.datos.registros).toEqual([]);
  });

  it('HU-12 HU-13 NEGATIVO: una imagen o documento inexistente devuelve 404', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    const inexistente = '00000000-0000-4000-8000-000000000000';

    await qa
      .http()
      .get(`/api/propiedades/${propiedad.id_propiedad}/imagenes/${inexistente}`)
      .set('Cookie', cookies)
      .expect(404);
    await qa
      .http()
      .get(
        `/api/propiedades/${propiedad.id_propiedad}/documentos/${inexistente}`,
      )
      .set('Cookie', cookies)
      .expect(404);
  });

  it('HU-14 POSITIVO: lista contratos buscando por codigo publico y consulta el contrato por id', async () => {
    const { propiedad } = await qa.datos.crearPropiedad({ colocador: asesor });
    const cliente = await qa.datos.crearCliente();
    const contrato = await qa.datos.insertar<Record<string, string>>(
      'contratooperacion',
      'id_contrato_operacion',
      {
        id_propiedad: propiedad.id_propiedad,
        id_cliente: cliente.id_cliente,
        id_usuario_colocador: asesor.id_usuario,
        tipo_operacion_contrato: 'venta',
        modalidad_pago_contrato: 'contado',
        numero_cuotas_contrato: 1,
        precio_cierre_contrato: 1000,
        fecha_inicio_contrato: fechaLaPaz(),
      },
    );

    const listado = await qa
      .http()
      .get('/api/pagos')
      .query({
        busqueda: propiedad.codigo_publico_propiedad,
        campoBusqueda: 'codigo_publico',
      })
      .set('Cookie', cookies)
      .expect(200);
    const detalle = await qa
      .http()
      .get(`/api/pagos/${contrato.id_contrato_operacion}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(listado.body.datos.registros).toEqual([
      expect.objectContaining({
        id_contrato_operacion: contrato.id_contrato_operacion,
        total_pagos_registrados: 0,
      }),
    ]);
    expect(detalle.body.datos).toMatchObject({
      id_contrato_operacion: contrato.id_contrato_operacion,
      cliente: { ci_cliente: cliente.ci_cliente },
    });
  });

  it('HU-16 POSITIVO: las opciones de agenda listan asesores, clientes y propiedades vinculadas al asesor', async () => {
    const { propiedad } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
    });
    const cliente = await qa.datos.crearCliente();

    const asesores = await qa
      .http()
      .get('/api/visitas/opciones/asesores')
      .query({ busqueda: asesor.ci_empleado, campoBusqueda: 'ci' })
      .set('Cookie', cookies)
      .expect(200);
    const clientes = await qa
      .http()
      .get('/api/visitas/opciones/clientes')
      .query({ busqueda: cliente.ci_cliente, campoBusqueda: 'ci' })
      .set('Cookie', cookies)
      .expect(200);
    const propiedades = await qa
      .http()
      .get('/api/visitas/opciones/propiedades')
      .query({
        id_usuario_asesor: asesor.id_usuario,
        busqueda: propiedad.codigo_publico_propiedad,
        campoBusqueda: 'codigo',
      })
      .set('Cookie', cookies)
      .expect(200);

    expect(
      asesores.body.datos.registros.map(
        (a: { id_usuario: string }) => a.id_usuario,
      ),
    ).toEqual([asesor.id_usuario]);
    expect(
      clientes.body.datos.registros.map(
        (c: { id_cliente: string }) => c.id_cliente,
      ),
    ).toEqual([cliente.id_cliente]);
    expect(
      propiedades.body.datos.registros.map(
        (p: { id_propiedad: string }) => p.id_propiedad,
      ),
    ).toEqual([propiedad.id_propiedad]);
  });

  it('HU-17 POSITIVO: consulta una visita por id y la reprograma con nota normalizada', async () => {
    const { propiedad } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
    });
    const programada = await qa
      .http()
      .post('/api/visitas')
      .set('Cookie', cookies)
      .send({
        id_propiedad: propiedad.id_propiedad,
        id_usuario_asesor: asesor.id_usuario,
        fecha_cita: fechaLaPaz(10),
        hora_inicio_cita: '09:00',
        duracion_minutos_cita: 180,
        nota_cita: '  Llevar   planos ',
      })
      .expect(201);
    qa.datos.registrar('citavisita', 'id_cita', programada.body.datos.id_cita);

    const detalle = await qa
      .http()
      .get(`/api/visitas/${programada.body.datos.id_cita}`)
      .set('Cookie', cookies)
      .expect(200);
    const reprogramada = await qa
      .http()
      .patch(`/api/visitas/${programada.body.datos.id_cita}`)
      .set('Cookie', cookies)
      .send({ hora_inicio_cita: '14:00', duracion_minutos_cita: 210 })
      .expect(200);

    expect(detalle.body.datos.nota_cita).toBe('Llevar planos');
    expect(reprogramada.body.datos).toMatchObject({
      duracion_minutos_cita: 210,
      fecha_inicio_cita: expect.stringContaining('T18:00:00'),
    });
  });

  it('HU-40 POSITIVO: las opciones moviles listan clientes y propiedades colocadas por el asesor; la visita propia se consulta por id', async () => {
    const { propiedad } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
    });
    const cliente = await qa.datos.crearCliente();
    const cita = await qa.datos.insertar<Record<string, string>>(
      'citavisita',
      'id_cita',
      {
        id_propiedad: propiedad.id_propiedad,
        id_usuario_asesor: asesor.id_usuario,
        fecha_inicio_cita: new Date(Date.now() + 5 * 86400000).toISOString(),
        fecha_fin_cita: new Date(
          Date.now() + 5 * 86400000 + 3600000,
        ).toISOString(),
        duracion_minutos_cita: 60,
      },
    );

    const clientes = await qa
      .http()
      .get('/api/visitas/movil/opciones/clientes')
      .query({ busqueda: cliente.ci_cliente, campoBusqueda: 'ci' })
      .set('Authorization', bearer)
      .expect(200);
    const propiedades = await qa
      .http()
      .get('/api/visitas/movil/opciones/propiedades')
      .query({
        busqueda: propiedad.codigo_publico_propiedad,
        campoBusqueda: 'codigo',
      })
      .set('Authorization', bearer)
      .expect(200);
    const visita = await qa
      .http()
      .get(`/api/visitas/movil/${cita.id_cita}`)
      .set('Authorization', bearer)
      .expect(200);

    expect(
      clientes.body.datos.registros.map(
        (c: { id_cliente: string }) => c.id_cliente,
      ),
    ).toEqual([cliente.id_cliente]);
    expect(
      propiedades.body.datos.registros.map(
        (p: { id_propiedad: string }) => p.id_propiedad,
      ),
    ).toEqual([propiedad.id_propiedad]);
    expect(visita.body.datos.id_cita).toBe(cita.id_cita);
  });

  it('HU-03 POSITIVO: el usuario web sube su foto de perfil y luego la elimina', async () => {
    const subida = await qa
      .http()
      .patch('/api/auth/perfil/foto')
      .set('Cookie', cookies)
      .attach('archivo', Buffer.alloc(2048, 3), {
        filename: 'perfil.png',
        contentType: 'image/png',
      })
      .expect(200);
    const fila = await qa.datos.leer<Record<string, string>>(
      'usuario',
      'id_usuario',
      administrador.id_usuario,
    );
    qa.datos.registrarArchivo(
      fila!.nombre_bucket_foto_usuario,
      fila!.ruta_foto_usuario,
    );

    const eliminada = await qa
      .http()
      .delete('/api/auth/perfil/foto')
      .set('Cookie', cookies)
      .expect(200);
    const objeto = await qa.supabase.storage
      .from(fila!.nombre_bucket_foto_usuario)
      .download(fila!.ruta_foto_usuario);

    expect(subida.body.datos).toMatchObject({
      tipo_mime_foto_usuario: 'image/png',
      tamano_bytes_foto_usuario: 2048,
    });
    expect(eliminada.body.datos.url_foto_usuario).toBeNull();
    expect(objeto.error).not.toBeNull();
  });
});
