import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import { iniciarSesionWeb } from '../../../soporte/qa/sesion-qa';

describe('Integracion real catalogo publico, tipo de cambio y reportes (HU-19, HU-21 a HU-29, reportes)', () => {
  let qa: ContextoQa;
  let administrador: UsuarioQa;
  let cookies: string[];
  let asesorPublico: UsuarioQa;
  let asesorInactivo: UsuarioQa;
  let marcador: string;
  let tipoCambioOriginal: number;
  const propiedadesPorClave: Record<string, Record<string, string>> = {};

  beforeAll(async () => {
    qa = await crearContextoQa();
    administrador = await qa.datos.crearUsuario('ADMINISTRADOR');
    cookies = await iniciarSesionWeb(qa, administrador);
    marcador = `PUBQA${qa.datos.idEjecucion}`;
    asesorPublico = await qa.datos.crearUsuario('ASESOR', {
      empleado: {
        nombres_completo_empleado: 'ANA PUBLICA',
        telefono_empleado: '+59171112233',
      },
    });
    asesorInactivo = await qa.datos.crearUsuario('ASESOR', { activo: false });
    await qa.datos.crearUsuario('BROKER');
    await qa.datos.crearUsuario('SECRETARIA');

    const crear = async (
      clave: string,
      opciones: Parameters<typeof qa.datos.crearPropiedad>[0],
    ) => {
      const { propiedad } = await qa.datos.crearPropiedad({
        ...opciones,
        sobrescritura: {
          titulo_propiedad: `${marcador} ${clave}`,
          ...opciones?.sobrescritura,
        },
      });
      propiedadesPorClave[clave] = propiedad;
      return propiedad;
    };

    const ventaCara = await crear('Venta Casa Grande', {
      colocador: asesorPublico,
      tipo: 'venta',
      precio: 300000,
    });
    await qa.datos.insertar('detallepropiedad', 'id_detalle', {
      id_propiedad: ventaCara.id_propiedad,
      num_dormitorios: 4,
      num_banos: 3,
      num_ambientes: 8,
      tiene_piscina: true,
    });
    await crear('Alquiler Depto', {
      colocador: asesorPublico,
      tipo: 'alquiler',
      precio: 500,
    });
    await crear('Sin coordenadas', {
      colocador: asesorPublico,
      tipo: 'venta',
      precio: 90000,
      direccion: { latitud_direccion: null, longitud_direccion: null },
    });
    await crear('Archivada', { colocador: asesorPublico, activa: false });
    await crear('Reservada', { colocador: asesorPublico, estado: 'reservada' });
    await crear('Colocador inactivo', { colocador: asesorInactivo });

    const actual = await qa
      .http()
      .get('/api/configuraciones/tipo-cambio')
      .set('Cookie', cookies)
      .expect(200);
    tipoCambioOriginal = actual.body.datos.valor as number;
  });

  afterAll(async () => {
    if (qa && tipoCambioOriginal) {
      await qa
        .http()
        .patch('/api/configuraciones/tipo-cambio')
        .set('Cookie', cookies)
        .send({ valor: tipoCambioOriginal });
    }
    await qa?.cerrar();
  });

  const titulos = (registros: Array<{ titulo_propiedad: string }>) =>
    registros.map((registro) =>
      registro.titulo_propiedad.replace(`${marcador} `, ''),
    );

  it('HU-23 POSITIVO: el catalogo publico sin autenticacion muestra solo propiedades disponibles, activas y con colocador activo', async () => {
    const respuesta = await qa
      .http()
      .get('/api/publico/propiedades')
      .query({ busqueda: marcador, limite: 50 })
      .expect(200);

    expect(titulos(respuesta.body.datos.registros).sort()).toEqual(
      ['Alquiler Depto', 'Sin coordenadas', 'Venta Casa Grande'].sort(),
    );
    expect(JSON.stringify(respuesta.body)).not.toMatch(
      /porcentaje_|ci_empleado|contrasenia/,
    );
  });

  it('HU-24 POSITIVO: combina filtros de operacion, precio, dormitorios y piscina', async () => {
    const respuesta = await qa
      .http()
      .get('/api/publico/propiedades')
      .query({
        busqueda: marcador,
        tipoOperacion: 'venta',
        precioMin: 200000,
        dormitoriosMin: 4,
        tienePiscina: 'true',
      })
      .expect(200);

    expect(titulos(respuesta.body.datos.registros)).toEqual([
      'Venta Casa Grande',
    ]);
    expect(respuesta.body.datos.registros[0]).toMatchObject({
      num_dormitorios: 4,
      num_banos: 3,
    });
  });

  it('HU-24 NEGATIVO: devuelve lista vacia y paginacion coherente cuando no hay coincidencias', async () => {
    const respuesta = await qa
      .http()
      .get('/api/publico/propiedades')
      .query({ busqueda: marcador, precioMax: 1 })
      .expect(200);

    expect(respuesta.body.datos.registros).toEqual([]);
    expect(respuesta.body.datos.paginacion).toMatchObject({
      total: 0,
      totalPaginas: 1,
      tieneSiguiente: false,
    });
  });

  it('HU-24 NEGATIVO: rechaza un precio minimo negativo por validacion', async () => {
    await qa
      .http()
      .get('/api/publico/propiedades')
      .query({ precioMin: -1 })
      .expect(400);
  });

  it('HU-25 POSITIVO: el mapa publico excluye propiedades sin coordenadas', async () => {
    const respuesta = await qa
      .http()
      .get('/api/publico/propiedades/mapa')
      .query({ busqueda: marcador })
      .expect(200);

    const puntos = respuesta.body.datos.propiedades as Array<{
      titulo_propiedad: string;
      latitud_direccion: number;
    }>;
    expect(titulos(puntos).sort()).toEqual([
      'Alquiler Depto',
      'Venta Casa Grande',
    ]);
    expect(
      puntos.every(
        (punto) =>
          Number.isFinite(punto.latitud_direccion) &&
          punto.latitud_direccion !== 0,
      ),
    ).toBe(true);
  });

  it('HU-26 POSITIVO: devuelve el detalle publico por codigo sin distinguir mayusculas', async () => {
    const propiedad = propiedadesPorClave['Venta Casa Grande'];

    const respuesta = await qa
      .http()
      .get(
        `/api/publico/propiedades/${propiedad.codigo_publico_propiedad.toLowerCase()}`,
      )
      .expect(200);

    expect(respuesta.body.datos.propiedad).toMatchObject({
      codigo_publico_propiedad: propiedad.codigo_publico_propiedad,
      estado_propiedad: 'disponible',
      galeria: [],
      asesor_responsable: {
        nombre_usuario: asesorPublico.nombre_usuario,
        telefono: '+59171112233',
      },
    });
  });

  it('HU-26 NEGATIVO: responde 404 para una propiedad archivada o reservada', async () => {
    await qa
      .http()
      .get(
        `/api/publico/propiedades/${propiedadesPorClave.Archivada.codigo_publico_propiedad}`,
      )
      .expect(404);
    const reservada = await qa
      .http()
      .get(
        `/api/publico/propiedades/${propiedadesPorClave.Reservada.codigo_publico_propiedad}`,
      )
      .expect(404);

    expect(reservada.body.mensaje).toBe(
      'No se encontro la propiedad publica solicitada',
    );
  });

  it('HU-27 POSITIVO: el perfil publico del asesor lista sus propiedades publicas con telefono para contacto', async () => {
    const respuesta = await qa
      .http()
      .get(
        `/api/publico/asesores/${asesorPublico.nombre_usuario.toLowerCase()}`,
      )
      .expect(200);

    expect(respuesta.body.datos).toMatchObject({
      nombre_usuario: asesorPublico.nombre_usuario,
      telefono: '+59171112233',
      total_propiedades_publicas: 3,
    });
  });

  it('HU-27 NEGATIVO: el perfil de un asesor archivado no esta disponible', async () => {
    const respuesta = await qa
      .http()
      .get(`/api/publico/asesores/${asesorInactivo.nombre_usuario}`)
      .expect(404);

    expect(respuesta.body.mensaje).toBe('No se encontro el asesor solicitado');
  });

  it('HU-21 HU-22 POSITIVO: el inicio publico muestra gerencia BROKER antes de SECRETARIA y excluye ADMINISTRADOR e inactivos', async () => {
    const respuesta = await qa.http().get('/api/publico/inicio').expect(200);

    const gerencia = respuesta.body.datos.gerencia as Array<{
      rol: string;
      nombre_usuario: string;
    }>;
    const asesores = respuesta.body.datos.asesores as Array<{
      nombre_usuario: string;
      total_propiedades_publicas: number;
    }>;
    const roles = gerencia.map((miembro) => miembro.rol);
    const nombresTodos = [...gerencia, ...asesores].map(
      (miembro) => miembro.nombre_usuario,
    );
    expect(roles.indexOf('BROKER')).toBeLessThan(
      roles.lastIndexOf('SECRETARIA'),
    );
    expect(nombresTodos).not.toContain(administrador.nombre_usuario);
    expect(nombresTodos).not.toContain(asesorInactivo.nombre_usuario);
    expect(
      asesores.find((a) => a.nombre_usuario === asesorPublico.nombre_usuario)
        ?.total_propiedades_publicas,
    ).toBe(3);
  });

  it('HU-19 POSITIVO: actualiza el tipo de cambio y el catalogo publico usa el nuevo valor (HU-29)', async () => {
    await qa
      .http()
      .patch('/api/configuraciones/tipo-cambio')
      .set('Cookie', cookies)
      .send({ valor: 6.9612 })
      .expect(200);

    const catalogo = await qa
      .http()
      .get('/api/publico/propiedades')
      .query({ busqueda: marcador })
      .expect(200);
    const listado = await qa
      .http()
      .get('/api/configuraciones')
      .set('Cookie', cookies)
      .expect(200);

    expect(catalogo.body.datos.tipo_cambio.valor).toBe(6.9612);
    expect(listado.body.datos[0]).toMatchObject({
      id: 'tipo_cambio_usd_bob',
      valor_numerico: 6.9612,
    });
  });

  it('HU-19 LIMITE: rechaza tipo de cambio con 5 decimales, cero y mayor a 100 sin modificar el valor guardado', async () => {
    await qa
      .http()
      .patch('/api/configuraciones/tipo-cambio')
      .set('Cookie', cookies)
      .send({ valor: 6.96 })
      .expect(200);

    const respuestas = await Promise.all(
      [6.96123, 0, 100.01].map((valor) =>
        qa
          .http()
          .patch('/api/configuraciones/tipo-cambio')
          .set('Cookie', cookies)
          .send({ valor }),
      ),
    );
    const vigente = await qa
      .http()
      .get('/api/configuraciones/tipo-cambio')
      .set('Cookie', cookies)
      .expect(200);

    expect(respuestas.map((respuesta) => respuesta.status)).toEqual([
      400, 400, 400,
    ]);
    expect(vigente.body.datos.valor).toBe(6.96);
  });

  it('HU-19 NEGATIVO: el tipo de cambio requiere autenticacion', async () => {
    await qa
      .http()
      .patch('/api/configuraciones/tipo-cambio')
      .send({ valor: 7 })
      .expect(401);
  });

  it('REPORTES POSITIVO: el reporte de ventas acumula pagos pagados y calcula comisiones por porcentaje', async () => {
    const propiedad = propiedadesPorClave['Alquiler Depto'];
    const cliente = await qa.datos.crearCliente();
    const contrato = await qa.datos.insertar<Record<string, string>>(
      'contratooperacion',
      'id_contrato_operacion',
      {
        id_propiedad: propiedad.id_propiedad,
        id_cliente: cliente.id_cliente,
        id_usuario_colocador: asesorPublico.id_usuario,
        tipo_operacion_contrato: 'alquiler',
        modalidad_pago_contrato: 'cuotas',
        numero_cuotas_contrato: 12,
        precio_cierre_contrato: 1200,
        fecha_inicio_contrato: '2026-01-05',
        fecha_fin_contrato: '2027-01-05',
      },
    );
    await qa.datos.insertar('pago', 'id_pago', {
      id_contrato_operacion: contrato.id_contrato_operacion,
      numero_cuota_pago: 1,
      monto_pago: 100,
      fecha_programada_pago: '2026-01-05',
      fecha_realizada_pago: '2026-01-05',
      estado_pago: 'pagado',
    });
    await qa.datos.insertar('pago', 'id_pago', {
      id_contrato_operacion: contrato.id_contrato_operacion,
      numero_cuota_pago: 2,
      monto_pago: 100,
      fecha_programada_pago: '2026-02-05',
      fecha_realizada_pago: '2026-02-06',
      estado_pago: 'anulado',
    });

    const respuesta = await qa
      .http()
      .get('/api/reportes/ventas')
      .set('Cookie', cookies)
      .expect(200);

    const fila = respuesta.body.datos.propiedades.find(
      (item: { id_contrato_operacion: string }) =>
        item.id_contrato_operacion === contrato.id_contrato_operacion,
    );
    expect(fila).toMatchObject({
      total_pagado_propiedad: 100,
      pagos_realizados: 1,
      comision_captacion_acumulada: 5,
      comision_colocacion_acumulada: 5,
      ganancia_empresa_acumulada: 20,
      saldo_pendiente_estimado: 1100,
      porcentaje_avance_pago: 8.33,
      ultima_fecha_pago: '2026-01-05',
    });
  });
});
