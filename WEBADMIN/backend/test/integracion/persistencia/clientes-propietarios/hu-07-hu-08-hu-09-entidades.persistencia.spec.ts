import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import { iniciarSesionWeb } from '../../../soporte/qa/sesion-qa';

describe('Integracion real clientes, propietarios y direcciones (HU-07, HU-08, HU-09)', () => {
  let qa: ContextoQa;
  let secretaria: UsuarioQa;
  let cookies: string[];

  beforeAll(async () => {
    qa = await crearContextoQa();
    secretaria = await qa.datos.crearUsuario('SECRETARIA');
    cookies = await iniciarSesionWeb(qa, secretaria);
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-07 POSITIVO: registra un cliente con datos normalizados y lo recupera por id', async () => {
    const ci = qa.datos.ciUnico();

    const creado = await qa
      .http()
      .post('/api/clientes')
      .set('Cookie', cookies)
      .send({
        ci_cliente: ci,
        nombres_completo_cliente: '  ana   lucia ',
        apellidos_completo_cliente: 'flores',
        telefono_cliente: '+59170011223',
        correo_electronico_cliente: `CLIENTE.${ci}@QA.TEST`,
        presupuesto_max_cliente: 85000.5,
        origen_cliente: 'web',
        id_usuario_registrador: secretaria.id_usuario,
      })
      .expect(201);
    const idCliente = creado.body.datos.id_cliente as string;
    qa.datos.registrar('cliente', 'id_cliente', idCliente);

    const consultado = await qa
      .http()
      .get(`/api/clientes/${idCliente}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(consultado.body.datos).toMatchObject({
      ci_cliente: ci,
      nombres_completo_cliente: 'ANA LUCIA',
      apellidos_completo_cliente: 'FLORES',
      correo_electronico_cliente: `cliente.${ci}@qa.test`,
      origen_cliente: 'web',
      es_activo_cliente: true,
    });
    expect(Number(consultado.body.datos.presupuesto_max_cliente)).toBe(85000.5);
  });

  it('HU-07 NEGATIVO: rechaza un CI de cliente duplicado y mantiene un solo registro', async () => {
    const cliente = await qa.datos.crearCliente();

    const respuesta = await qa
      .http()
      .post('/api/clientes')
      .set('Cookie', cookies)
      .send({
        ci_cliente: cliente.ci_cliente,
        nombres_completo_cliente: 'Otro',
        apellidos_completo_cliente: 'Cliente',
      })
      .expect(409);

    expect(respuesta.body.mensaje).toBe('Ya existe un cliente con ese CI');
    expect(
      await qa.datos.contar('cliente', { ci_cliente: cliente.ci_cliente }),
    ).toBe(1);
  });

  it('HU-07 LIMITE: rechaza un CI con 5 digitos y un presupuesto negativo por validacion DTO', async () => {
    const respuesta = await qa
      .http()
      .post('/api/clientes')
      .set('Cookie', cookies)
      .send({
        ci_cliente: '12345',
        nombres_completo_cliente: 'Limite',
        apellidos_completo_cliente: 'Prueba',
        presupuesto_max_cliente: -1,
      })
      .expect(400);

    const campos = respuesta.body.errores.map(
      (error: { campo: string }) => error.campo,
    );
    expect(campos).toEqual(
      expect.arrayContaining(['ci_cliente', 'presupuesto_max_cliente']),
    );
    expect(await qa.datos.contar('cliente', { ci_cliente: '12345' })).toBe(0);
  });

  it('HU-07 POSITIVO: archiva un cliente, lo excluye de activos, lo muestra en archivados y lo reactiva', async () => {
    const cliente = await qa.datos.crearCliente();

    await qa
      .http()
      .patch(`/api/clientes/${cliente.id_cliente}/archivar`)
      .set('Cookie', cookies)
      .expect(200);
    const activos = await qa
      .http()
      .get('/api/clientes')
      .query({ busqueda: cliente.ci_cliente, campoBusqueda: 'ci_cliente' })
      .set('Cookie', cookies)
      .expect(200);
    const archivados = await qa
      .http()
      .get('/api/clientes')
      .query({ busqueda: cliente.ci_cliente, estadoRegistro: 'archivados' })
      .set('Cookie', cookies)
      .expect(200);
    await qa
      .http()
      .patch(`/api/clientes/${cliente.id_cliente}/reactivar`)
      .set('Cookie', cookies)
      .expect(200);
    const fila = await qa.datos.leer<Record<string, unknown>>(
      'cliente',
      'id_cliente',
      cliente.id_cliente,
    );

    expect(activos.body.datos.registros).toHaveLength(0);
    expect(archivados.body.datos.registros).toHaveLength(1);
    expect(fila).toMatchObject({ es_activo_cliente: true, deleted_at: null });
  });

  it('HU-07 NEGATIVO: bloquea eliminar un cliente con una visita vinculada', async () => {
    const asesor = await qa.datos.crearUsuario('ASESOR');
    const { propiedad } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
    });
    const cliente = await qa.datos.crearCliente();
    await qa.datos.insertar('citavisita', 'id_cita', {
      id_propiedad: propiedad.id_propiedad,
      id_cliente: cliente.id_cliente,
      id_usuario_asesor: asesor.id_usuario,
      fecha_inicio_cita: '2027-03-10T14:00:00.000Z',
      fecha_fin_cita: '2027-03-10T15:00:00.000Z',
    });

    const respuesta = await qa
      .http()
      .delete(`/api/clientes/${cliente.id_cliente}`)
      .set('Cookie', cookies)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'No se puede eliminar el cliente porque tiene informacion vinculada',
    );
    expect(
      await qa.datos.leer('cliente', 'id_cliente', cliente.id_cliente),
    ).not.toBeNull();
  });

  it('HU-07 NEGATIVO: devuelve 404 controlado al consultar un cliente inexistente', async () => {
    const respuesta = await qa
      .http()
      .get('/api/clientes/00000000-0000-4000-8000-000000000000')
      .set('Cookie', cookies)
      .expect(404);

    expect(respuesta.body.mensaje).toBe('No se encontro el recurso solicitado');
  });

  it('HU-08 POSITIVO: registra, actualiza y elimina un propietario sin propiedades', async () => {
    const ci = qa.datos.ciUnico();
    const creado = await qa
      .http()
      .post('/api/propietarios')
      .set('Cookie', cookies)
      .send({
        ci_propietario: ci,
        nombres_completo_propietario: 'jorge',
        apellidos_completo_propietario: 'mendoza',
        fecha_nacimiento_propietario: '1980-05-20',
      })
      .expect(201);
    const idPropietario = creado.body.datos.id_propietario as string;
    qa.datos.registrar('propietario', 'id_propietario', idPropietario);

    const actualizado = await qa
      .http()
      .patch(`/api/propietarios/${idPropietario}`)
      .set('Cookie', cookies)
      .send({ telefono_propietario: '+59176543210' })
      .expect(200);
    await qa
      .http()
      .delete(`/api/propietarios/${idPropietario}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(creado.body.datos.nombres_completo_propietario).toBe('JORGE');
    expect(actualizado.body.datos.telefono_propietario).toBe('+59176543210');
    expect(
      await qa.datos.leer('propietario', 'id_propietario', idPropietario),
    ).toBeNull();
  });

  it('HU-08 NEGATIVO: bloquea eliminar un propietario con propiedad vinculada y conserva ambos registros', async () => {
    const { propiedad, propietario } = await qa.datos.crearPropiedad();

    const respuesta = await qa
      .http()
      .delete(`/api/propietarios/${propietario.id_propietario}`)
      .set('Cookie', cookies)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'No se puede eliminar el propietario porque tiene propiedades vinculadas',
    );
    expect(
      await qa.datos.leer(
        'propietario',
        'id_propietario',
        propietario.id_propietario,
      ),
    ).not.toBeNull();
    expect(
      await qa.datos.leer('propiedad', 'id_propiedad', propiedad.id_propiedad),
    ).not.toBeNull();
  });

  it('HU-08 NEGATIVO: rechaza actualizar un propietario con el CI de otro propietario', async () => {
    const primero = await qa.datos.crearPropietario();
    const segundo = await qa.datos.crearPropietario();

    const respuesta = await qa
      .http()
      .patch(`/api/propietarios/${segundo.id_propietario}`)
      .set('Cookie', cookies)
      .send({ ci_propietario: primero.ci_propietario })
      .expect(409);

    const filaSegundo = await qa.datos.leer<Record<string, unknown>>(
      'propietario',
      'id_propietario',
      segundo.id_propietario,
    );
    expect(respuesta.body.mensaje).toBe('Ya existe un propietario con ese CI');
    expect(filaSegundo?.ci_propietario).toBe(segundo.ci_propietario);
  });

  it('HU-09 POSITIVO: registra una direccion con coordenadas redondeadas a 8 decimales', async () => {
    const calle = `Avenida QA ${qa.datos.textoUnico()} 123`;

    const creada = await qa
      .http()
      .post('/api/direcciones')
      .set('Cookie', cookies)
      .send({
        departamento_direccion: 'la paz',
        ciudad_direccion: '  La   Paz ',
        zona_direccion: 'Sopocachi',
        calle_direccion: calle,
        latitud_direccion: -16.51234567,
        longitud_direccion: -68.12345678,
      })
      .expect(201);
    qa.datos.registrar(
      'direccion',
      'id_direccion',
      creada.body.datos.id_direccion,
    );

    expect(creada.body.datos).toMatchObject({
      departamento_direccion: 'LA PAZ',
      ciudad_direccion: 'La Paz',
      calle_direccion: calle,
    });
    expect(Number(creada.body.datos.latitud_direccion)).toBeCloseTo(
      -16.51234567,
      8,
    );
  });

  it('HU-09 NEGATIVO: rechaza coordenadas ya registradas por otra direccion', async () => {
    const existente = await qa.datos.crearDireccion();

    const respuesta = await qa
      .http()
      .post('/api/direcciones')
      .set('Cookie', cookies)
      .send({
        departamento_direccion: 'LA PAZ',
        ciudad_direccion: 'La Paz',
        calle_direccion: `Calle distinta ${qa.datos.textoUnico()}`,
        latitud_direccion: Number(existente.latitud_direccion),
        longitud_direccion: Number(existente.longitud_direccion),
      })
      .expect(409);

    expect(respuesta.body.mensaje).toBe(
      'Ya existe una direccion registrada en esa ubicacion del mapa',
    );
  });

  it('HU-09 NEGATIVO: rechaza una direccion textual identica en otra ubicacion', async () => {
    const existente = await qa.datos.crearDireccion();

    const respuesta = await qa
      .http()
      .post('/api/direcciones')
      .set('Cookie', cookies)
      .send({
        departamento_direccion: existente.departamento_direccion,
        ciudad_direccion: existente.ciudad_direccion,
        zona_direccion: existente.zona_direccion,
        calle_direccion: existente.calle_direccion,
        latitud_direccion: -17.1,
        longitud_direccion: -66.1,
      })
      .expect(409);

    expect(respuesta.body.mensaje).toBe(
      'Ya existe una direccion registrada con esos mismos datos',
    );
  });

  it('HU-09 LIMITE: rechaza latitud 90.00000001 fuera del rango permitido', async () => {
    const respuesta = await qa
      .http()
      .post('/api/direcciones')
      .set('Cookie', cookies)
      .send({
        departamento_direccion: 'LA PAZ',
        ciudad_direccion: 'La Paz',
        calle_direccion: 'Calle limite',
        latitud_direccion: 90.00000001,
        longitud_direccion: -68,
      })
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'latitud_direccion' }),
      ]),
    );
  });

  it('HU-09 POSITIVO: actualiza la zona de una direccion y lista referencias excluyendo la direccion editada', async () => {
    const direccion = await qa.datos.crearDireccion();

    const actualizada = await qa
      .http()
      .patch(`/api/direcciones/${direccion.id_direccion}`)
      .set('Cookie', cookies)
      .send({ zona_direccion: 'Miraflores QA' })
      .expect(200);
    const referencias = await qa
      .http()
      .get('/api/direcciones/mapa/referencias')
      .query({ excluirIdDireccion: direccion.id_direccion })
      .set('Cookie', cookies)
      .expect(200);

    expect(actualizada.body.datos.zona_direccion).toBe('Miraflores QA');
    expect(
      referencias.body.datos.some(
        (ref: { id_direccion: string }) =>
          ref.id_direccion === direccion.id_direccion,
      ),
    ).toBe(false);
  });
});
