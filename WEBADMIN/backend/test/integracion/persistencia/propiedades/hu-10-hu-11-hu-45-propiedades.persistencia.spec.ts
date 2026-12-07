import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import {
  iniciarSesionMovil,
  iniciarSesionWeb,
} from '../../../soporte/qa/sesion-qa';

describe('Integracion real propiedades, detalle y listado movil (HU-10, HU-11, HU-45)', () => {
  let qa: ContextoQa;
  let broker: UsuarioQa;
  let asesorCaptador: UsuarioQa;
  let asesorColocador: UsuarioQa;
  let secretaria: UsuarioQa;
  let cookies: string[];

  const crearPayloadPropiedad = async (
    sobrescritura: Record<string, unknown> = {},
  ) => {
    const propietario = await qa.datos.crearPropietario();
    const direccion = await qa.datos.crearDireccion();
    return {
      id_direccion: direccion.id_direccion,
      id_propietario: propietario.id_propietario,
      titulo_propiedad: `  Casa   QA ${qa.datos.textoUnico()} `,
      descripcion_propiedad: 'Propiedad de prueba',
      precio_publicado_propiedad: 250000,
      superficie_propiedad: 300,
      tipo_operacion_propiedad: 'venta',
      id_usuario_captador: asesorCaptador.id_usuario,
      id_usuario_colocador: asesorColocador.id_usuario,
      codigo_catastral_propiedad: `cat-${qa.datos.ciUnico()}`,
      porcentaje_captacion_propiedad: 5,
      porcentaje_colocacion_propiedad: 5,
      porcentaje_ganancia_empresa_propiedad: 20,
      ...sobrescritura,
    };
  };

  const crearPorApi = async (sobrescritura: Record<string, unknown> = {}) => {
    const respuesta = await qa
      .http()
      .post('/api/propiedades')
      .set('Cookie', cookies)
      .send(await crearPayloadPropiedad(sobrescritura));
    if (respuesta.status === 201) {
      qa.datos.registrar(
        'propiedad',
        'id_propiedad',
        respuesta.body.datos.id_propiedad,
      );
    }
    return respuesta;
  };

  beforeAll(async () => {
    qa = await crearContextoQa();
    broker = await qa.datos.crearUsuario('BROKER');
    asesorCaptador = await qa.datos.crearUsuario('ASESOR');
    asesorColocador = await qa.datos.crearUsuario('ASESOR');
    secretaria = await qa.datos.crearUsuario('SECRETARIA');
    cookies = await iniciarSesionWeb(qa, broker);
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-10 POSITIVO: crea una propiedad disponible con codigo publico secuencial y asesores asignados', async () => {
    const respuesta = await crearPorApi();

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos).toMatchObject({
      estado_propiedad: 'disponible',
      tipo_operacion_propiedad: 'venta',
      es_activo_propiedad: true,
      id_usuario_captador: asesorCaptador.id_usuario,
      id_usuario_colocador: asesorColocador.id_usuario,
      captador: {
        id_usuario: asesorCaptador.id_usuario,
        rol: { nombre_rol: 'ASESOR' },
      },
    });
    expect(respuesta.body.datos.codigo_publico_propiedad).toMatch(
      /^VENTA-\d+$/,
    );
    expect(respuesta.body.datos.titulo_propiedad).toMatch(/^Casa QA [A-Z]+$/);
    expect(respuesta.body.datos.codigo_catastral_propiedad).toMatch(
      /^CAT-\d+$/,
    );
  });

  it('HU-10 POSITIVO: dos altas consecutivas del mismo tipo generan codigos publicos distintos e incrementales', async () => {
    const primera = await crearPorApi({ tipo_operacion_propiedad: 'alquiler' });
    const segunda = await crearPorApi({ tipo_operacion_propiedad: 'alquiler' });

    const numero = (codigo: string) => Number(codigo.split('-')[1]);
    expect(segunda.body.datos.codigo_publico_propiedad).not.toBe(
      primera.body.datos.codigo_publico_propiedad,
    );
    expect(numero(segunda.body.datos.codigo_publico_propiedad)).toBe(
      numero(primera.body.datos.codigo_publico_propiedad) + 1,
    );
  });

  it('HU-10 NEGATIVO: rechaza asignar a una SECRETARIA como captador y no persiste la propiedad', async () => {
    const payload = await crearPayloadPropiedad({
      id_usuario_captador: secretaria.id_usuario,
    });

    const respuesta = await qa
      .http()
      .post('/api/propiedades')
      .set('Cookie', cookies)
      .send(payload)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'Solo se pueden asignar usuarios con rol asesor en la propiedad',
    );
    expect(
      await qa.datos.contar('propiedad', {
        id_propietario: payload.id_propietario,
      }),
    ).toBe(0);
  });

  it('HU-10 NEGATIVO: rechaza porcentajes cuya suma supera el 49%', async () => {
    const respuesta = await crearPorApi({
      porcentaje_captacion_propiedad: 10,
      porcentaje_colocacion_propiedad: 10,
      porcentaje_ganancia_empresa_propiedad: 30,
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'La suma de los tres porcentajes no puede superar el 49%',
    );
  });

  it('HU-10 LIMITE: acepta exactamente 49% cuando la empresa supera a los asesores', async () => {
    const respuesta = await crearPorApi({
      porcentaje_captacion_propiedad: 12,
      porcentaje_colocacion_propiedad: 12,
      porcentaje_ganancia_empresa_propiedad: 25,
    });

    expect(respuesta.status).toBe(201);
    expect(
      Number(respuesta.body.datos.porcentaje_ganancia_empresa_propiedad),
    ).toBe(25);
  });

  it('HU-10 LIMITE: rechaza que la empresa sea igual a la suma de captacion y colocacion', async () => {
    const respuesta = await crearPorApi({
      porcentaje_captacion_propiedad: 10,
      porcentaje_colocacion_propiedad: 10,
      porcentaje_ganancia_empresa_propiedad: 20,
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'El porcentaje de la empresa debe ser mayor a la suma de captacion y colocacion',
    );
  });

  it('HU-10 POSITIVO: al cambiar el tipo de operacion regenera el codigo publico y conserva relaciones', async () => {
    const creada = await crearPorApi();
    const idPropiedad = creada.body.datos.id_propiedad as string;

    const actualizada = await qa
      .http()
      .patch(`/api/propiedades/${idPropiedad}`)
      .set('Cookie', cookies)
      .send({
        tipo_operacion_propiedad: 'anticretico',
        precio_publicado_propiedad: 90000,
      })
      .expect(200);

    expect(actualizada.body.datos.codigo_publico_propiedad).toMatch(
      /^ANTICRETICO-\d+$/,
    );
    expect(actualizada.body.datos.id_propietario).toBe(
      creada.body.datos.id_propietario,
    );
    expect(Number(actualizada.body.datos.precio_publicado_propiedad)).toBe(
      90000,
    );
  });

  it('HU-10 POSITIVO: archiva y reactiva una propiedad reflejando el estado en persistencia', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();

    await qa
      .http()
      .patch(`/api/propiedades/${propiedad.id_propiedad}/archivar`)
      .set('Cookie', cookies)
      .expect(200);
    const archivada = await qa.datos.leer<Record<string, unknown>>(
      'propiedad',
      'id_propiedad',
      propiedad.id_propiedad,
    );
    await qa
      .http()
      .patch(`/api/propiedades/${propiedad.id_propiedad}/reactivar`)
      .set('Cookie', cookies)
      .expect(200);
    const reactivada = await qa.datos.leer<Record<string, unknown>>(
      'propiedad',
      'id_propiedad',
      propiedad.id_propiedad,
    );

    expect(archivada).toMatchObject({ es_activo_propiedad: false });
    expect(reactivada).toMatchObject({
      es_activo_propiedad: true,
      deleted_at: null,
    });
  });

  it('HU-10 POSITIVO: busca propiedades para copiar por codigo catastral', async () => {
    const creada = await crearPorApi();
    const codigoCatastral = creada.body.datos
      .codigo_catastral_propiedad as string;

    const respuesta = await qa
      .http()
      .get('/api/propiedades/copias')
      .query({ codigo: codigoCatastral.toLowerCase() })
      .set('Cookie', cookies)
      .expect(200);

    expect(
      respuesta.body.datos.map((p: { id_propiedad: string }) => p.id_propiedad),
    ).toContain(creada.body.datos.id_propiedad);
  });

  it('HU-11 POSITIVO: registra el detalle de la propiedad y lo actualiza', async () => {
    const creada = await crearPorApi();
    const idPropiedad = creada.body.datos.id_propiedad as string;

    const conDetalle = await qa
      .http()
      .post(`/api/propiedades/${idPropiedad}/detalle`)
      .set('Cookie', cookies)
      .send({
        num_dormitorios: 3,
        num_banos: 2,
        num_ambientes: 6,
        capacidad_estacionamiento: 1,
        piso_propiedad: 'pb',
        numero_unidad_propiedad: 'a-1',
        tiene_jardin: true,
        estado_construccion: 'bueno',
      })
      .expect(201);
    const actualizado = await qa
      .http()
      .patch(`/api/propiedades/${idPropiedad}/detalle`)
      .set('Cookie', cookies)
      .send({ num_banos: 3, tiene_piscina: true })
      .expect(200);

    expect(conDetalle.body.datos.detallepropiedad).toMatchObject({
      num_dormitorios: 3,
      piso_propiedad: 'PB',
      numero_unidad_propiedad: 'A-1',
      tiene_jardin: true,
    });
    expect(actualizado.body.datos.detallepropiedad).toMatchObject({
      num_banos: 3,
      tiene_piscina: true,
    });
  });

  it('HU-11 NEGATIVO: rechaza un segundo detalle para la misma propiedad', async () => {
    const creada = await crearPorApi();
    const idPropiedad = creada.body.datos.id_propiedad as string;
    const detalle = {
      num_dormitorios: 1,
      num_banos: 1,
      num_ambientes: 2,
      capacidad_estacionamiento: 0,
    };
    await qa
      .http()
      .post(`/api/propiedades/${idPropiedad}/detalle`)
      .set('Cookie', cookies)
      .send(detalle)
      .expect(201);

    const respuesta = await qa
      .http()
      .post(`/api/propiedades/${idPropiedad}/detalle`)
      .set('Cookie', cookies)
      .send(detalle)
      .expect(409);

    expect(respuesta.body.mensaje).toBe(
      'La propiedad ya tiene un detalle registrado',
    );
    expect(
      await qa.datos.contar('detallepropiedad', { id_propiedad: idPropiedad }),
    ).toBe(1);
  });

  it('HU-11 NEGATIVO: rechaza mas dormitorios que ambientes', async () => {
    const creada = await crearPorApi();

    const respuesta = await qa
      .http()
      .post(`/api/propiedades/${creada.body.datos.id_propiedad}/detalle`)
      .set('Cookie', cookies)
      .send({
        num_dormitorios: 4,
        num_banos: 1,
        num_ambientes: 3,
        capacidad_estacionamiento: 0,
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'El numero de dormitorios no puede ser mayor al numero de ambientes',
    );
  });

  it('HU-11 NEGATIVO: rechaza otra unidad con el mismo codigo catastral, piso y numero', async () => {
    const codigoCatastral = `DUP-${qa.datos.ciUnico()}`;
    const primera = await crearPorApi({
      codigo_catastral_propiedad: codigoCatastral,
    });
    const segunda = await crearPorApi({
      codigo_catastral_propiedad: codigoCatastral,
    });
    const detalle = {
      num_dormitorios: 1,
      num_banos: 1,
      num_ambientes: 2,
      capacidad_estacionamiento: 0,
      piso_propiedad: '3',
      numero_unidad_propiedad: '3B',
    };
    await qa
      .http()
      .post(`/api/propiedades/${primera.body.datos.id_propiedad}/detalle`)
      .set('Cookie', cookies)
      .send(detalle)
      .expect(201);

    const respuesta = await qa
      .http()
      .post(`/api/propiedades/${segunda.body.datos.id_propiedad}/detalle`)
      .set('Cookie', cookies)
      .send(detalle)
      .expect(409);

    expect(respuesta.body.mensaje).toBe(
      'Ya existe otra propiedad con el mismo codigo catastral, piso y unidad',
    );
    expect(
      await qa.datos.contar('detallepropiedad', {
        id_propiedad: segunda.body.datos.id_propiedad,
      }),
    ).toBe(0);
  });

  it('HU-45 POSITIVO: el ASESOR lista propiedades disponibles con coordenadas priorizando las que coloca', async () => {
    const otroAsesor = await qa.datos.crearUsuario('ASESOR');
    const prefijo = `MOVIL${qa.datos.textoUnico()}`;
    const propia = await qa.datos.crearPropiedad({
      colocador: asesorColocador,
      sobrescritura: { titulo_propiedad: `${prefijo} Zeta propia` },
    });
    const ajena = await qa.datos.crearPropiedad({
      colocador: otroAsesor,
      sobrescritura: { titulo_propiedad: `${prefijo} Alfa ajena` },
    });
    await qa.datos.crearPropiedad({
      colocador: asesorColocador,
      estado: 'vendida',
      sobrescritura: { titulo_propiedad: `${prefijo} vendida` },
    });
    await qa.datos.crearPropiedad({
      colocador: asesorColocador,
      direccion: { latitud_direccion: null, longitud_direccion: null },
      sobrescritura: { titulo_propiedad: `${prefijo} sin coordenadas` },
    });
    const tokens = await iniciarSesionMovil(qa, asesorColocador);

    const respuesta = await qa
      .http()
      .get('/api/propiedades/movil')
      .query({ busqueda: prefijo.toLowerCase(), limite: 5 })
      .set('Authorization', `Bearer ${tokens.token_acceso}`)
      .expect(200);

    const ids = respuesta.body.datos.registros.map(
      (p: { id_propiedad: string }) => p.id_propiedad,
    );
    expect(ids).toEqual([
      propia.propiedad.id_propiedad,
      ajena.propiedad.id_propiedad,
    ]);
    expect(respuesta.body.datos.registros[0].es_colocador_actual).toBe(true);
    expect(respuesta.body.datos.registros[1].es_colocador_actual).toBe(false);
  });

  it('HU-45 NEGATIVO: un usuario WEBADMIN no puede usar el listado movil de propiedades', async () => {
    await qa
      .http()
      .get('/api/propiedades/movil')
      .set('Cookie', cookies)
      .expect(403);
  });
});
