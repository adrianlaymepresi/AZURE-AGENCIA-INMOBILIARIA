import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import { iniciarSesionWeb } from '../../../soporte/qa/sesion-qa';

describe('Integracion real roles, empleados y usuarios (HU-04, HU-05, HU-06)', () => {
  let qa: ContextoQa;
  let administrador: UsuarioQa;
  let broker: UsuarioQa;
  let secretaria: UsuarioQa;
  let cookiesAdministrador: string[];
  let cookiesBroker: string[];
  let cookiesSecretaria: string[];

  beforeAll(async () => {
    qa = await crearContextoQa();
    administrador = await qa.datos.crearUsuario('ADMINISTRADOR');
    broker = await qa.datos.crearUsuario('BROKER');
    secretaria = await qa.datos.crearUsuario('SECRETARIA');
    cookiesAdministrador = await iniciarSesionWeb(qa, administrador);
    cookiesBroker = await iniciarSesionWeb(qa, broker);
    cookiesSecretaria = await iniciarSesionWeb(qa, secretaria);
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-04 POSITIVO: el ADMINISTRADOR crea un rol, lo edita y lo desactiva con persistencia verificable', async () => {
    const nombreRol = `ROL QA ${qa.datos.textoUnico()}`;

    const creado = await qa
      .http()
      .post('/api/roles')
      .set('Cookie', cookiesAdministrador)
      .send({
        nombre_rol: `  ${nombreRol}  `,
        descripcion_rol: '  Rol temporal  ',
      })
      .expect(201);
    const idRol = creado.body.datos.id_rol as number;
    qa.datos.registrar('rol', 'id_rol', idRol);

    await qa
      .http()
      .patch(`/api/roles/${idRol}`)
      .set('Cookie', cookiesAdministrador)
      .send({ descripcion_rol: 'Descripcion actualizada' })
      .expect(200);
    await qa
      .http()
      .delete(`/api/roles/${idRol}`)
      .set('Cookie', cookiesAdministrador)
      .expect(200);

    const fila = await qa.datos.leer<Record<string, unknown>>(
      'rol',
      'id_rol',
      idRol,
    );
    expect(creado.body.mensaje).toBe('Rol creado correctamente');
    expect(fila).toMatchObject({
      nombre_rol: nombreRol,
      descripcion_rol: 'Descripcion actualizada',
      es_activo_rol: false,
    });
  });

  it('HU-04 NEGATIVO: rechaza un rol duplicado sin importar mayusculas y no crea un segundo registro', async () => {
    const respuesta = await qa
      .http()
      .post('/api/roles')
      .set('Cookie', cookiesAdministrador)
      .send({ nombre_rol: 'asesor' })
      .expect(409);

    expect(respuesta.body.mensaje).toBe('Ya existe un rol con ese nombre');
    expect(await qa.datos.contar('rol', { nombre_rol: 'asesor' })).toBe(0);
  });

  it('HU-04 POSITIVO: el BROKER puede consultar roles paginados y buscar por nombre', async () => {
    const respuesta = await qa
      .http()
      .get('/api/roles')
      .query({ busqueda: 'ases', campoBusqueda: 'nombre_rol', limite: 5 })
      .set('Cookie', cookiesBroker)
      .expect(200);

    expect(
      respuesta.body.datos.registros.map(
        (rol: { nombre_rol: string }) => rol.nombre_rol,
      ),
    ).toContain('ASESOR');
    expect(respuesta.body.datos.paginacion).toMatchObject({
      pagina: 1,
      limite: 5,
    });
  });

  it('HU-04 NEGATIVO: el BROKER no puede crear roles (403) y no se persiste nada', async () => {
    const nombreRol = `ROL BROKER ${qa.datos.textoUnico()}`;

    await qa
      .http()
      .post('/api/roles')
      .set('Cookie', cookiesBroker)
      .send({ nombre_rol: nombreRol })
      .expect(403);

    expect(await qa.datos.contar('rol', { nombre_rol: nombreRol })).toBe(0);
  });

  it('HU-04 NEGATIVO: la SECRETARIA no puede consultar roles', async () => {
    const respuesta = await qa
      .http()
      .get('/api/roles')
      .set('Cookie', cookiesSecretaria)
      .expect(403);

    expect(respuesta.body.mensaje).toBe(
      'No tienes permisos para realizar esta accion',
    );
  });

  it('HU-05 POSITIVO: registra un empleado normalizando nombres y correo, y lo archiva y reactiva', async () => {
    const ci = qa.datos.ciUnico();

    const creado = await qa
      .http()
      .post('/api/empleados')
      .set('Cookie', cookiesBroker)
      .send({
        ci_empleado: ci,
        nombres_completo_empleado: '  maria   jose ',
        apellidos_completo_empleado: 'quispe  mamani',
        correo_electronico_empleado: `  QA.${ci}@Legacy-Prime-QA.test `.trim(),
        sexo_empleado: '1',
        telefono_empleado: '+59171234567',
      })
      .expect(201);
    const idEmpleado = creado.body.datos.id_empleado as string;
    qa.datos.registrar('empleado', 'id_empleado', idEmpleado);

    await qa
      .http()
      .patch(`/api/empleados/${idEmpleado}/archivar`)
      .set('Cookie', cookiesBroker)
      .expect(200);
    const archivado = await qa.datos.leer<Record<string, unknown>>(
      'empleado',
      'id_empleado',
      idEmpleado,
    );
    await qa
      .http()
      .patch(`/api/empleados/${idEmpleado}/reactivar`)
      .set('Cookie', cookiesBroker)
      .expect(200);
    const reactivado = await qa.datos.leer<Record<string, unknown>>(
      'empleado',
      'id_empleado',
      idEmpleado,
    );

    expect(creado.body.datos).toMatchObject({
      nombres_completo_empleado: 'MARIA JOSE',
      apellidos_completo_empleado: 'QUISPE MAMANI',
      correo_electronico_empleado: `qa.${ci}@legacy-prime-qa.test`,
    });
    expect(archivado).toMatchObject({ es_activo_empleado: false });
    expect(archivado?.deleted_at).not.toBeNull();
    expect(reactivado).toMatchObject({
      es_activo_empleado: true,
      deleted_at: null,
    });
  });

  it('HU-05 NEGATIVO: rechaza un empleado con CI duplicado y conserva un solo registro', async () => {
    const respuesta = await qa
      .http()
      .post('/api/empleados')
      .set('Cookie', cookiesAdministrador)
      .send({
        ci_empleado: broker.ci_empleado,
        nombres_completo_empleado: 'Duplicado',
        apellidos_completo_empleado: 'Prueba',
        correo_electronico_empleado: `otro.${qa.datos.ciUnico()}@legacy-prime-qa.test`,
      })
      .expect(409);

    expect(respuesta.body.mensaje).toBe('Ya existe un empleado con ese CI');
    expect(
      await qa.datos.contar('empleado', { ci_empleado: broker.ci_empleado }),
    ).toBe(1);
  });

  it('HU-05 NEGATIVO: bloquea eliminar un empleado con usuario vinculado y lo conserva', async () => {
    const respuesta = await qa
      .http()
      .delete(`/api/empleados/${secretaria.id_empleado}`)
      .set('Cookie', cookiesAdministrador)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'No se puede eliminar el empleado porque tiene usuarios vinculados',
    );
    expect(
      await qa.datos.leer('empleado', 'id_empleado', secretaria.id_empleado),
    ).not.toBeNull();
    expect(
      await qa.datos.leer('usuario', 'id_usuario', secretaria.id_usuario),
    ).not.toBeNull();
  });

  it('HU-05 POSITIVO: elimina fisicamente un empleado sin usuarios vinculados', async () => {
    const empleado = await qa.datos.crearEmpleado();

    await qa
      .http()
      .delete(`/api/empleados/${empleado.id_empleado}`)
      .set('Cookie', cookiesAdministrador)
      .expect(200);

    expect(
      await qa.datos.leer('empleado', 'id_empleado', empleado.id_empleado),
    ).toBeNull();
  });

  it('HU-05 NEGATIVO: la SECRETARIA no tiene acceso a empleados', async () => {
    await qa
      .http()
      .get('/api/empleados')
      .set('Cookie', cookiesSecretaria)
      .expect(403);
  });

  it('HU-06 POSITIVO: crea un usuario a partir del CI del empleado, sin exponer el hash, con credencial inicial funcional', async () => {
    const roles = await qa.datos.obtenerRoles();
    const empleado = await qa.datos.crearEmpleado({
      nombres_completo_empleado: 'LUCIA FERNANDA',
      apellidos_completo_empleado: 'ROJAS VEGA',
      sexo_empleado: '1',
    });

    const respuesta = await qa
      .http()
      .post('/api/usuarios')
      .set('Cookie', cookiesBroker)
      .send({
        ci_empleado: empleado.ci_empleado,
        id_rol: roles.ASESOR,
        nombre_usuario: 'ignorado',
        contrasenia_usuario: 'Ignorada#2026',
      })
      .expect(201);
    qa.datos.registrar(
      'usuario',
      'id_usuario',
      respuesta.body.datos.id_usuario,
    );

    expect(respuesta.body.datos).toMatchObject({
      nombre_usuario: `LUCIAROJAS${empleado.ci_empleado}`,
      id_rol: roles.ASESOR,
      es_activo_usuario: true,
    });
    expect(respuesta.body.datos).not.toHaveProperty('contrasenia_usuario');
    await qa
      .http()
      .post('/api/auth/movil/iniciar-sesion')
      .send({
        nombre_usuario: `LUCIAROJAS${empleado.ci_empleado}`,
        contrasenia: `${empleado.ci_empleado}ASESORA`,
      })
      .expect(201);
  });

  it('HU-06 NEGATIVO: rechaza un segundo usuario con el mismo empleado y rol', async () => {
    const roles = await qa.datos.obtenerRoles();

    const respuesta = await qa
      .http()
      .post('/api/usuarios')
      .set('Cookie', cookiesAdministrador)
      .send({
        ci_empleado: broker.ci_empleado,
        id_rol: roles.BROKER,
        nombre_usuario: 'duplicado',
        contrasenia_usuario: 'Duplicada#2026',
      })
      .expect(409);

    expect(respuesta.body.mensaje).toBe(
      'El empleado ya tiene un usuario con ese rol',
    );
    expect(
      await qa.datos.contar('usuario', { id_empleado: broker.id_empleado }),
    ).toBe(1);
  });

  it('HU-06 NEGATIVO: rechaza crear usuario para un CI inexistente', async () => {
    const roles = await qa.datos.obtenerRoles();

    const respuesta = await qa
      .http()
      .post('/api/usuarios')
      .set('Cookie', cookiesAdministrador)
      .send({
        ci_empleado: '99999999',
        id_rol: roles.ASESOR,
        nombre_usuario: 'inexistente',
        contrasenia_usuario: 'Inexistente#2026',
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe('No existe un empleado con ese CI');
  });

  it('HU-06 NEGATIVO: la SECRETARIA lista usuarios pero no puede crearlos', async () => {
    const roles = await qa.datos.obtenerRoles();
    const empleado = await qa.datos.crearEmpleado();

    await qa
      .http()
      .get('/api/usuarios')
      .set('Cookie', cookiesSecretaria)
      .expect(200);
    await qa
      .http()
      .post('/api/usuarios')
      .set('Cookie', cookiesSecretaria)
      .send({
        ci_empleado: empleado.ci_empleado,
        id_rol: roles.ASESOR,
        nombre_usuario: 'secretaria',
        contrasenia_usuario: 'Secretaria#2026',
      })
      .expect(403);

    expect(
      await qa.datos.contar('usuario', { id_empleado: empleado.id_empleado }),
    ).toBe(0);
  });

  it('HU-06 POSITIVO: filtra usuarios por rol y busqueda, ocultando el hash en el listado', async () => {
    const respuesta = await qa
      .http()
      .get('/api/usuarios')
      .query({
        nombre_rol: 'SECRETARIA',
        busqueda: secretaria.ci_empleado,
        campoBusqueda: 'ci_empleado',
      })
      .set('Cookie', cookiesAdministrador)
      .expect(200);

    expect(respuesta.body.datos.registros).toHaveLength(1);
    expect(respuesta.body.datos.registros[0]).toMatchObject({
      id_usuario: secretaria.id_usuario,
    });
    expect(respuesta.body.datos.registros[0]).not.toHaveProperty(
      'contrasenia_usuario',
    );
  });

  it('HU-06 POSITIVO: archiva un usuario y su inicio de sesion queda bloqueado; al reactivar vuelve a funcionar', async () => {
    const usuario = await qa.datos.crearUsuario('SECRETARIA');

    await qa
      .http()
      .patch(`/api/usuarios/${usuario.id_usuario}/archivar`)
      .set('Cookie', cookiesAdministrador)
      .expect(200);
    await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: usuario.nombre_usuario,
        contrasenia: usuario.contrasenia,
      })
      .expect(401);
    await qa
      .http()
      .patch(`/api/usuarios/${usuario.id_usuario}/reactivar`)
      .set('Cookie', cookiesAdministrador)
      .expect(200);
    await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: usuario.nombre_usuario,
        contrasenia: usuario.contrasenia,
      })
      .expect(201);
  });

  it('HU-06 NEGATIVO: bloquea eliminar un usuario que registro clientes', async () => {
    const usuario = await qa.datos.crearUsuario('SECRETARIA');
    await qa.datos.crearCliente({ id_usuario_registrador: usuario.id_usuario });

    const respuesta = await qa
      .http()
      .delete(`/api/usuarios/${usuario.id_usuario}`)
      .set('Cookie', cookiesAdministrador)
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'No se puede eliminar el usuario porque tiene informacion vinculada',
    );
    expect(
      await qa.datos.leer('usuario', 'id_usuario', usuario.id_usuario),
    ).not.toBeNull();
  });
});
