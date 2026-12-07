import { ContextoQa, crearContextoQa } from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import {
  obtenerCookies,
  iniciarSesionWeb,
} from '../../../soporte/qa/sesion-qa';

describe('Integracion real Auth WEBADMIN (Nest + Supabase QA)', () => {
  let qa: ContextoQa;
  let administrador: UsuarioQa;
  let secretaria: UsuarioQa;
  let asesor: UsuarioQa;
  let administradorInactivo: UsuarioQa;

  beforeAll(async () => {
    qa = await crearContextoQa();
    administrador = await qa.datos.crearUsuario('ADMINISTRADOR');
    secretaria = await qa.datos.crearUsuario('SECRETARIA');
    asesor = await qa.datos.crearUsuario('ASESOR');
    administradorInactivo = await qa.datos.crearUsuario('ADMINISTRADOR', {
      activo: false,
    });
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-01 POSITIVO: inicia sesion con credenciales validas, escribe cookies HttpOnly y persiste la ultima sesion', async () => {
    const antes = await qa.datos.leer<{ ultima_sesion_usuario: string | null }>(
      'usuario',
      'id_usuario',
      administrador.id_usuario,
    );

    const respuesta = await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: administrador.nombre_usuario.toLowerCase(),
        contrasenia: administrador.contrasenia,
      })
      .expect(201);

    const cookies = obtenerCookies(respuesta);
    const despues = await qa.datos.leer<{
      ultima_sesion_usuario: string | null;
    }>('usuario', 'id_usuario', administrador.id_usuario);

    expect(antes?.ultima_sesion_usuario).toBeNull();
    expect(despues?.ultima_sesion_usuario).not.toBeNull();
    expect(respuesta.body.datos).toMatchObject({
      id_usuario: administrador.id_usuario,
      rol: 'ADMINISTRADOR',
      permisos: { puede_ver_roles: true },
    });
    expect(JSON.stringify(respuesta.body)).not.toContain('contrasenia_usuario');
    expect(JSON.stringify(respuesta.body)).not.toMatch(/\$2[aby]\$/);
    expect(
      cookies.some((c) => c.startsWith('token_acceso=') && /HttpOnly/i.test(c)),
    ).toBe(true);
    expect(
      cookies.some(
        (c) => c.startsWith('token_refresco=') && /HttpOnly/i.test(c),
      ),
    ).toBe(true);
  });

  it('HU-01 NEGATIVO: rechaza contrasenia incorrecta con 401 sin generar cookies ni registrar sesion', async () => {
    const respuesta = await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: secretaria.nombre_usuario,
        contrasenia: 'Incorrecta#2026',
      })
      .expect(401);

    const fila = await qa.datos.leer<{ ultima_sesion_usuario: string | null }>(
      'usuario',
      'id_usuario',
      secretaria.id_usuario,
    );

    expect(respuesta.body).toMatchObject({
      exito: false,
      mensaje: 'Usuario o contrasenia incorrectos',
    });
    expect(respuesta.headers['set-cookie']).toBeUndefined();
    expect(fila?.ultima_sesion_usuario).toBeNull();
  });

  it('HU-01 NEGATIVO: rechaza un usuario inexistente con el mismo mensaje generico', async () => {
    const respuesta = await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: `NOEXISTE${qa.datos.idEjecucion}`,
        contrasenia: 'ClaveQa#2026',
      })
      .expect(401);

    expect(respuesta.body.mensaje).toBe('Usuario o contrasenia incorrectos');
  });

  it('HU-01 NEGATIVO: rechaza a un ASESOR en WEBADMIN aunque sus credenciales sean correctas', async () => {
    const respuesta = await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: asesor.nombre_usuario,
        contrasenia: asesor.contrasenia,
      })
      .expect(401);

    expect(respuesta.body.mensaje).toBe(
      'Tu usuario no tiene acceso a la WEBADMIN',
    );
    expect(respuesta.headers['set-cookie']).toBeUndefined();
  });

  it('HU-01 NEGATIVO: rechaza a un usuario archivado con credenciales correctas', async () => {
    const respuesta = await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: administradorInactivo.nombre_usuario,
        contrasenia: administradorInactivo.contrasenia,
      })
      .expect(401);

    expect(respuesta.body.mensaje).toBe(
      'Tu usuario no tiene acceso a la WEBADMIN',
    );
  });

  it('HU-01 LIMITE: rechaza por DTO un nombre de usuario menor a 4 caracteres sin consultar sesion', async () => {
    const respuesta = await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({ nombre_usuario: 'abc', contrasenia: 'ClaveQa#2026' })
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'nombre_usuario' }),
      ]),
    );
  });

  it('HU-02 POSITIVO: renueva la sesion con la cookie de refresco y emite cookies nuevas', async () => {
    const cookies = await iniciarSesionWeb(qa, secretaria);

    const respuesta = await qa
      .http()
      .post('/api/auth/refrescar')
      .set('Cookie', cookies)
      .expect(201);

    expect(respuesta.body.mensaje).toBe('Sesion renovada correctamente');
    expect(respuesta.body.datos.rol).toBe('SECRETARIA');
    expect(
      obtenerCookies(respuesta).some((c) => c.startsWith('token_acceso=')),
    ).toBe(true);
  });

  it('HU-02 NEGATIVO: rechaza la renovacion sin cookie de refresco', async () => {
    const respuesta = await qa.http().post('/api/auth/refrescar').expect(401);

    expect(respuesta.body.mensaje).toBe(
      'La sesion expiro. Inicia sesion nuevamente',
    );
  });

  it('HU-02 NEGATIVO: rechaza un token de acceso usado como token de refresco', async () => {
    const cookies = await iniciarSesionWeb(qa, administrador);
    const tokenAcceso = cookies
      .find((cookie) => cookie.startsWith('token_acceso='))!
      .split(';')[0]
      .split('=')[1];

    const respuesta = await qa
      .http()
      .post('/api/auth/refrescar')
      .set('Cookie', [`token_refresco=${tokenAcceso}`])
      .expect(401);

    expect(respuesta.body.mensaje).toBe(
      'La sesion expiro. Inicia sesion nuevamente',
    );
  });

  it('HU-02 POSITIVO: el cierre de sesion expira ambas cookies de autenticacion', async () => {
    const cookies = await iniciarSesionWeb(qa, administrador);

    const respuesta = await qa
      .http()
      .post('/api/auth/cerrar-sesion')
      .set('Cookie', cookies)
      .expect(201);

    const cookiesLimpias = obtenerCookies(respuesta);
    expect(respuesta.body.datos).toEqual({ sesion_cerrada: true });
    expect(
      cookiesLimpias.some(
        (c) =>
          c.startsWith('token_acceso=;') && /Expires=Thu, 01 Jan 1970/.test(c),
      ),
    ).toBe(true);
    expect(cookiesLimpias.some((c) => c.startsWith('token_refresco=;'))).toBe(
      true,
    );
  });

  it('HU-03 POSITIVO: devuelve el perfil persistido sin hash de contrasenia', async () => {
    const cookies = await iniciarSesionWeb(qa, secretaria);

    const respuesta = await qa
      .http()
      .get('/api/auth/perfil')
      .set('Cookie', cookies)
      .expect(200);

    expect(respuesta.body.datos).toMatchObject({
      id_usuario: secretaria.id_usuario,
      ci_empleado: secretaria.ci_empleado,
      rol: 'SECRETARIA',
      permisos: {
        solo_cambiar_contrasenias_asesor: true,
        puede_ver_roles: false,
      },
    });
    expect(respuesta.body.datos).not.toHaveProperty('contrasenia_usuario');
  });

  it('HU-03 NEGATIVO: rechaza el perfil con un JWT de firma invalida', async () => {
    const respuesta = await qa
      .http()
      .get('/api/auth/perfil')
      .set(
        'Authorization',
        'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.firmaInvalida',
      )
      .expect(401);

    expect(respuesta.body.mensaje).toBe('Debes iniciar sesion para continuar');
  });

  it('HU-03 POSITIVO: cambia la contrasenia propia, la nueva permite iniciar sesion y la anterior deja de funcionar', async () => {
    const usuario = await qa.datos.crearUsuario('BROKER');
    const cookies = await iniciarSesionWeb(qa, usuario);
    const nuevaContrasenia = 'NuevaClave#2027';

    await qa
      .http()
      .patch('/api/auth/cambiar-contrasenia')
      .set('Cookie', cookies)
      .send({
        contrasenia_actual: usuario.contrasenia,
        contrasenia_nueva: nuevaContrasenia,
        confirmar_contrasenia_nueva: nuevaContrasenia,
      })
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
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: usuario.nombre_usuario,
        contrasenia: nuevaContrasenia,
      })
      .expect(201);
  });

  it('HU-03 NEGATIVO: rechaza el cambio de contrasenia con contrasenia actual incorrecta y conserva el hash', async () => {
    const usuario = await qa.datos.crearUsuario('BROKER');
    const cookies = await iniciarSesionWeb(qa, usuario);
    const hashAntes = (await qa.datos.leer<{ contrasenia_usuario: string }>(
      'usuario',
      'id_usuario',
      usuario.id_usuario,
    ))!.contrasenia_usuario;

    const respuesta = await qa
      .http()
      .patch('/api/auth/cambiar-contrasenia')
      .set('Cookie', cookies)
      .send({
        contrasenia_actual: 'Equivocada#2026',
        contrasenia_nueva: 'NuevaClave#2027',
        confirmar_contrasenia_nueva: 'NuevaClave#2027',
      })
      .expect(400);

    const hashDespues = (await qa.datos.leer<{ contrasenia_usuario: string }>(
      'usuario',
      'id_usuario',
      usuario.id_usuario,
    ))!.contrasenia_usuario;
    expect(respuesta.body.mensaje).toBe('La contrasenia actual no es correcta');
    expect(hashDespues).toBe(hashAntes);
  });

  it('HU-06 POSITIVO: la SECRETARIA restablece la contrasenia de un ASESOR', async () => {
    const asesorObjetivo = await qa.datos.crearUsuario('ASESOR');
    const cookies = await iniciarSesionWeb(qa, secretaria);

    const respuesta = await qa
      .http()
      .patch(
        `/api/auth/usuarios/${asesorObjetivo.id_usuario}/restablecer-contrasenia`,
      )
      .set('Cookie', cookies)
      .send({
        contrasenia_nueva: 'Restablecida#2026',
        confirmar_contrasenia_nueva: 'Restablecida#2026',
      })
      .expect(200);

    expect(respuesta.body.datos.id_usuario).toBe(asesorObjetivo.id_usuario);
    await qa
      .http()
      .post('/api/auth/movil/iniciar-sesion')
      .send({
        nombre_usuario: asesorObjetivo.nombre_usuario,
        contrasenia: 'Restablecida#2026',
      })
      .expect(201);
  });

  it('HU-06 NEGATIVO: la SECRETARIA no puede restablecer la contrasenia de un ADMINISTRADOR', async () => {
    const cookies = await iniciarSesionWeb(qa, secretaria);

    const respuesta = await qa
      .http()
      .patch(
        `/api/auth/usuarios/${administrador.id_usuario}/restablecer-contrasenia`,
      )
      .set('Cookie', cookies)
      .send({
        contrasenia_nueva: 'Restablecida#2026',
        confirmar_contrasenia_nueva: 'Restablecida#2026',
      })
      .expect(403);

    expect(respuesta.body.mensaje).toBe(
      'No tienes permisos para cambiar la contrasenia de este usuario',
    );
    await qa
      .http()
      .post('/api/auth/iniciar-sesion')
      .send({
        nombre_usuario: administrador.nombre_usuario,
        contrasenia: administrador.contrasenia,
      })
      .expect(201);
  });
});
