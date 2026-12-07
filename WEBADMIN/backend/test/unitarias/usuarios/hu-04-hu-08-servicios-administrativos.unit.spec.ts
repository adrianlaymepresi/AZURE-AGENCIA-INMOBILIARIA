import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as bcrypt from 'bcryptjs';
import { ClientesService } from '../../../src/modules/clientes/clientes.service';
import { EmpleadosService } from '../../../src/modules/empleados/empleados.service';
import { PropietariosService } from '../../../src/modules/propietarios/propietarios.service';
import { RolesService } from '../../../src/modules/roles/roles.service';
import { UsuariosService } from '../../../src/modules/usuarios/usuarios.service';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

type Mock = jest.Mock<(...argumentos: any[]) => any>;
const mock = (): Mock => jest.fn<(...argumentos: any[]) => any>();

function repositorioBase(extra: string[] = []) {
  return Object.fromEntries(
    ['obtenerPorId', 'crear', 'actualizar', 'eliminarFisico', ...extra].map(
      (metodo) => [metodo, mock()],
    ),
  ) as Record<string, Mock>;
}

describe('ClientesService - normalizacion, duplicados y vinculaciones (HU-07)', () => {
  let repositorio: Record<string, Mock>;
  let referencias: { contarPorCampo: Mock };
  let servicio: ClientesService;

  beforeEach(() => {
    repositorio = repositorioBase(['listarClientes', 'existeCi']);
    referencias = { contarPorCampo: mock() };
    repositorio.obtenerPorId.mockResolvedValue({ id_cliente: 'c1' });
    repositorio.existeCi.mockResolvedValue(false);
    repositorio.crear.mockImplementation(async (datos: unknown) => datos);
    repositorio.actualizar.mockImplementation(
      async (_id: unknown, datos: unknown) => datos,
    );
    servicio = new ClientesService(repositorio as never, referencias as never);
  });

  it('POSITIVO: crea con valores opcionales nulos cuando no se envian', async () => {
    const respuesta = await servicio.crear({
      ci_cliente: ' 1234567 ',
      nombres_completo_cliente: 'ana',
      apellidos_completo_cliente: 'paz',
    });

    expect(respuesta.datos).toEqual({
      ci_cliente: '1234567',
      nombres_completo_cliente: 'ANA',
      apellidos_completo_cliente: 'PAZ',
      telefono_cliente: null,
      correo_electronico_cliente: null,
      preferencia_zona_cliente: null,
      presupuesto_max_cliente: null,
      origen_cliente: null,
      id_usuario_registrador: null,
      es_activo_cliente: true,
    });
  });

  it('POSITIVO: actualiza todos los campos enviados normalizando y convirtiendo vacios en null', async () => {
    const respuesta = await servicio.actualizar('c1', {
      ci_cliente: '7654321',
      nombres_completo_cliente: ' luz ',
      apellidos_completo_cliente: ' mar ',
      telefono_cliente: '  ',
      correo_electronico_cliente: ' A@B.CO ',
      preferencia_zona_cliente: ' Sur ',
      presupuesto_max_cliente: 1000,
      origen_cliente: 'referido',
      id_usuario_registrador: ' u1 ',
    });
    const vacios = await servicio.actualizar('c1', {
      correo_electronico_cliente: '',
      preferencia_zona_cliente: '',
      presupuesto_max_cliente: undefined,
      id_usuario_registrador: '',
    } as never);

    expect(respuesta.datos).toMatchObject({
      ci_cliente: '7654321',
      nombres_completo_cliente: 'LUZ',
      telefono_cliente: null,
      correo_electronico_cliente: 'a@b.co',
      preferencia_zona_cliente: 'Sur',
      origen_cliente: 'referido',
      id_usuario_registrador: 'u1',
    });
    expect(vacios.datos).toMatchObject({
      correo_electronico_cliente: null,
      preferencia_zona_cliente: null,
      id_usuario_registrador: null,
    });
    expect(repositorio.existeCi).toHaveBeenCalledWith('7654321', 'c1');
  });

  it('NEGATIVO: rechaza el CI de otro cliente en la actualizacion', async () => {
    repositorio.existeCi.mockResolvedValue(true);

    await esperarFalloApi(
      servicio.actualizar('c1', { ci_cliente: '7654321' }),
      409,
      'Ya existe un cliente con ese CI',
    );
    expect(repositorio.actualizar).not.toHaveBeenCalled();
  });

  it('POSITIVO: archiva, reactiva, lista y elimina un cliente sin vinculaciones', async () => {
    referencias.contarPorCampo.mockResolvedValue(0);
    repositorio.listarClientes.mockResolvedValue({ registros: [] });

    await servicio.listar({});
    const archivado = await servicio.archivar('c1');
    const reactivado = await servicio.reactivar('c1');
    const eliminado = await servicio.eliminar('c1');

    expect(archivado.datos).toMatchObject({ es_activo_cliente: false });
    expect(reactivado.datos).toMatchObject({
      es_activo_cliente: true,
      deleted_at: null,
    });
    expect(eliminado).toEqual({
      mensaje: 'Registro eliminado correctamente',
      datos: { id_cliente: 'c1' },
    });
  });

  it('NEGATIVO: bloquea eliminar un cliente con contratos aunque no tenga visitas', async () => {
    referencias.contarPorCampo
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(1);

    await esperarFalloApi(
      servicio.eliminar('c1'),
      400,
      'No se puede eliminar el cliente porque tiene informacion vinculada',
    );
    expect(repositorio.eliminarFisico).not.toHaveBeenCalled();
  });
});

describe('PropietariosService - actualizaciones parciales y relaciones (HU-08)', () => {
  let repositorio: Record<string, Mock>;
  let referencias: { contarPorCampo: Mock };
  let servicio: PropietariosService;

  beforeEach(() => {
    repositorio = repositorioBase(['listarPropietarios', 'existeCi']);
    referencias = { contarPorCampo: mock() };
    repositorio.obtenerPorId.mockResolvedValue({ id_propietario: 'p1' });
    repositorio.existeCi.mockResolvedValue(false);
    repositorio.crear.mockImplementation(async (datos: unknown) => datos);
    repositorio.actualizar.mockImplementation(
      async (_id: unknown, datos: unknown) => datos,
    );
    servicio = new PropietariosService(
      repositorio as never,
      referencias as never,
    );
  });

  it('POSITIVO: crea con opcionales nulos y con correo normalizado cuando se envia', async () => {
    const sinOpcionales = await servicio.crear({
      ci_propietario: '1234567',
      nombres_completo_propietario: 'jo',
      apellidos_completo_propietario: 'li',
    });
    const conCorreo = await servicio.crear({
      ci_propietario: '1234568',
      nombres_completo_propietario: 'jo',
      apellidos_completo_propietario: 'li',
      correo_electronico_propietario: ' X@Y.COM ',
      telefono_propietario: ' +59170000000 ',
      fecha_nacimiento_propietario: '1980-01-01',
    });

    expect(sinOpcionales.datos).toMatchObject({
      fecha_nacimiento_propietario: null,
      telefono_propietario: null,
      correo_electronico_propietario: null,
    });
    expect(conCorreo.datos).toMatchObject({
      correo_electronico_propietario: 'x@y.com',
      telefono_propietario: '+59170000000',
      fecha_nacimiento_propietario: '1980-01-01',
    });
  });

  it('POSITIVO: actualiza todos los campos y convierte vacios en null', async () => {
    const completo = await servicio.actualizar('p1', {
      ci_propietario: '2222222',
      nombres_completo_propietario: 'ana',
      apellidos_completo_propietario: 'rios',
      fecha_nacimiento_propietario: '1990-02-02',
      telefono_propietario: '+59171111111',
      correo_electronico_propietario: 'A@B.CO',
    });
    const vacio = await servicio.actualizar('p1', {
      fecha_nacimiento_propietario: '',
      telefono_propietario: '',
      correo_electronico_propietario: '',
    });

    expect(completo.datos).toMatchObject({
      ci_propietario: '2222222',
      nombres_completo_propietario: 'ANA',
      correo_electronico_propietario: 'a@b.co',
    });
    expect(vacio.datos).toMatchObject({
      fecha_nacimiento_propietario: null,
      telefono_propietario: null,
      correo_electronico_propietario: null,
    });
  });

  it('POSITIVO: lista, archiva, reactiva y elimina un propietario sin propiedades', async () => {
    referencias.contarPorCampo.mockResolvedValue(0);
    repositorio.listarPropietarios.mockResolvedValue({ registros: [] });

    await servicio.listar({});
    expect((await servicio.archivar('p1')).datos).toMatchObject({
      es_activo_propietario: false,
    });
    expect((await servicio.reactivar('p1')).datos).toMatchObject({
      es_activo_propietario: true,
    });
    expect((await servicio.eliminar('p1')).datos).toEqual({
      id_propietario: 'p1',
    });
  });

  it('NEGATIVO: rechaza CI duplicado al crear', async () => {
    repositorio.existeCi.mockResolvedValue(true);

    await esperarFalloApi(
      servicio.crear({
        ci_propietario: '1234567',
        nombres_completo_propietario: 'a',
        apellidos_completo_propietario: 'b',
      }),
      409,
      'Ya existe un propietario con ese CI',
    );
  });
});

describe('EmpleadosService - duplicidad por CI y correo y actualizaciones parciales (HU-05)', () => {
  let repositorio: Record<string, Mock>;
  let servicio: EmpleadosService;

  beforeEach(() => {
    repositorio = repositorioBase([
      'listarEmpleados',
      'existeCi',
      'existeCorreo',
    ]);
    repositorio.obtenerPorId.mockResolvedValue({ id_empleado: 'e1' });
    repositorio.existeCi.mockResolvedValue(false);
    repositorio.existeCorreo.mockResolvedValue(false);
    repositorio.crear.mockImplementation(async (datos: unknown) => datos);
    repositorio.actualizar.mockImplementation(
      async (_id: unknown, datos: unknown) => datos,
    );
    servicio = new EmpleadosService(
      repositorio as never,
      { contarPorCampo: mock() } as never,
    );
  });

  it('POSITIVO: crea con sexo masculino por defecto y opcionales nulos', async () => {
    const respuesta = await servicio.crear({
      ci_empleado: '1234567',
      nombres_completo_empleado: 'ana',
      apellidos_completo_empleado: 'paz',
      correo_electronico_empleado: ' ANA@QA.TEST ',
    });

    expect(respuesta.datos).toMatchObject({
      sexo_empleado: '0',
      fecha_nacimiento_empleado: null,
      telefono_empleado: null,
      correo_electronico_empleado: 'ana@qa.test',
    });
  });

  it('NEGATIVO: rechaza correo duplicado y LIMITE: valida CI y correo excluyendo el propio registro al actualizar', async () => {
    repositorio.existeCorreo.mockResolvedValueOnce(true);
    await esperarFalloApi(
      servicio.crear({
        ci_empleado: '1234567',
        nombres_completo_empleado: 'a',
        apellidos_completo_empleado: 'b',
        correo_electronico_empleado: 'x@y.co',
      }),
      409,
      'Ya existe un empleado con ese correo',
    );

    const respuesta = await servicio.actualizar('e1', {
      ci_empleado: '7654321',
      nombres_completo_empleado: 'luis',
      apellidos_completo_empleado: 'mar',
      correo_electronico_empleado: 'L@M.CO',
      fecha_nacimiento_empleado: '',
      sexo_empleado: '1',
      telefono_empleado: ' ',
    });

    expect(repositorio.existeCi).toHaveBeenLastCalledWith('7654321', 'e1');
    expect(repositorio.existeCorreo).toHaveBeenLastCalledWith('l@m.co', 'e1');
    expect(respuesta.datos).toMatchObject({
      nombres_completo_empleado: 'LUIS',
      fecha_nacimiento_empleado: null,
      sexo_empleado: '1',
      telefono_empleado: null,
    });
  });

  it('POSITIVO: actualizacion vacia solo cambia la fecha de actualizacion; lista empleados', async () => {
    repositorio.listarEmpleados.mockResolvedValue({ registros: [] });

    const respuesta = await servicio.actualizar('e1', {});
    await servicio.listar({});

    expect(Object.keys(respuesta.datos as object)).toEqual(['updated_at']);
  });
});

describe('RolesService - unicidad del nombre y actualizaciones (HU-04)', () => {
  let repositorio: Record<string, Mock>;
  let servicio: RolesService;

  beforeEach(() => {
    repositorio = repositorioBase(['listarRoles', 'buscarPorNombre']);
    repositorio.obtenerPorId.mockResolvedValue({ id_rol: 5 });
    repositorio.buscarPorNombre.mockResolvedValue(null);
    repositorio.crear.mockImplementation(async (datos: unknown) => datos);
    repositorio.actualizar.mockImplementation(
      async (_id: unknown, datos: unknown) => datos,
    );
    servicio = new RolesService(repositorio as never);
  });

  it('POSITIVO: crea un rol activo por defecto sin descripcion y otro inactivo con descripcion', async () => {
    const porDefecto = await servicio.crear({ nombre_rol: ' GERENTE ' });
    const inactivo = await servicio.crear({
      nombre_rol: 'AUDITOR',
      descripcion_rol: ' Revisa ',
      es_activo_rol: false,
    });

    expect(porDefecto.datos).toEqual({
      nombre_rol: 'GERENTE',
      descripcion_rol: null,
      es_activo_rol: true,
    });
    expect(inactivo.datos).toEqual({
      nombre_rol: 'AUDITOR',
      descripcion_rol: 'Revisa',
      es_activo_rol: false,
    });
  });

  it('POSITIVO: permite renombrar al mismo nombre del propio rol y actualizar descripcion vacia y estado', async () => {
    repositorio.buscarPorNombre.mockResolvedValue({ id_rol: 5 });

    const respuesta = await servicio.actualizar(5, {
      nombre_rol: ' GERENTE ',
      descripcion_rol: '',
      es_activo_rol: true,
    });
    const sinCambios = await servicio.actualizar(5, {});

    expect(respuesta.datos).toMatchObject({
      nombre_rol: 'GERENTE',
      descripcion_rol: null,
      es_activo_rol: true,
    });
    expect(Object.keys(sinCambios.datos as object)).toEqual(['updated_at']);
  });

  it('NEGATIVO: rechaza renombrar con el nombre de otro rol', async () => {
    repositorio.buscarPorNombre.mockResolvedValue({ id_rol: 9 });

    await esperarFalloApi(
      servicio.actualizar(5, { nombre_rol: 'ASESOR' }),
      409,
      'Ya existe un rol con ese nombre',
    );
    expect(repositorio.actualizar).not.toHaveBeenCalled();
  });

  it('POSITIVO: lista y desactiva', async () => {
    repositorio.listarRoles.mockResolvedValue({ registros: [] });

    await servicio.listar({});
    expect((await servicio.desactivar(5)).datos).toMatchObject({
      es_activo_rol: false,
    });
  });
});

describe('UsuariosService - nombre de usuario, credencial inicial y vinculaciones (HU-06)', () => {
  let usuarios: Record<string, Mock>;
  let empleados: Record<string, Mock>;
  let roles: Record<string, Mock>;
  let referencias: { contarPorCampo: Mock };
  let servicio: UsuariosService;

  const empleado = {
    id_empleado: 'e1',
    ci_empleado: '1234567',
    nombres_completo_empleado: 'MARIA JOSE',
    apellidos_completo_empleado: 'PÉREZ LÓPEZ',
    sexo_empleado: '1',
  };

  beforeEach(() => {
    usuarios = repositorioBase([
      'listarUsuarios',
      'existeNombreUsuario',
      'existeUsuarioPorEmpleadoYRol',
    ]);
    empleados = { buscarPorCi: mock(), obtenerPorId: mock() };
    roles = { obtenerPorId: mock() };
    referencias = { contarPorCampo: mock() };
    empleados.buscarPorCi.mockResolvedValue(empleado);
    roles.obtenerPorId.mockResolvedValue({
      id_rol: 3,
      nombre_rol: 'SECRETARIA',
    });
    usuarios.existeNombreUsuario.mockResolvedValue(false);
    usuarios.existeUsuarioPorEmpleadoYRol.mockResolvedValue(false);
    usuarios.crear.mockImplementation(async (datos: unknown) => ({
      id_usuario: 'u1',
      ...(datos as object),
    }));
    usuarios.actualizar.mockImplementation(
      async (_id: unknown, datos: unknown) => ({
        id_usuario: 'u1',
        contrasenia_usuario: 'hash',
        ...(datos as object),
      }),
    );
    usuarios.obtenerPorId.mockResolvedValue({
      id_usuario: 'u1',
      id_empleado: 'e1',
      id_rol: 3,
      contrasenia_usuario: 'hash',
      empleado: {
        ci_empleado: '1234567',
        nombres_completo_empleado: 'MARIA',
        apellidos_completo_empleado: 'PEREZ',
        sexo_empleado: '1',
      },
      rol: { nombre_rol: 'SECRETARIA' },
    });
    servicio = new UsuariosService(
      usuarios as never,
      empleados as never,
      roles as never,
      referencias as never,
    );
  });

  it('POSITIVO: genera el nombre sin tildes y la credencial inicial segun rol y sexo, sin exponer el hash', async () => {
    const respuesta = await servicio.crear({
      ci_empleado: ' 1234567 ',
      id_rol: 3,
      nombre_usuario: 'x',
      contrasenia_usuario: 'y',
    });

    const hash = (
      usuarios.crear.mock.calls[0][0] as { contrasenia_usuario: string }
    ).contrasenia_usuario;
    expect(respuesta.datos).toMatchObject({
      nombre_usuario: 'MARIAPEREZ1234567',
    });
    expect(respuesta.datos).not.toHaveProperty('contrasenia_usuario');
    expect(await bcrypt.compare('1234567SECRETARIA', hash)).toBe(true);
  });

  it('LIMITE: si el nombre base existe agrega el rol visible por sexo; si tambien existe rechaza', async () => {
    usuarios.existeNombreUsuario
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const conRol = await servicio.crear({
      ci_empleado: '1234567',
      id_rol: 3,
      nombre_usuario: 'x',
      contrasenia_usuario: 'y',
    });
    usuarios.existeNombreUsuario.mockResolvedValue(true);

    await esperarFalloApi(
      servicio.crear({
        ci_empleado: '1234567',
        id_rol: 3,
        nombre_usuario: 'x',
        contrasenia_usuario: 'y',
      }),
      409,
      'Ya existe un usuario con ese nombre',
    );
    expect(conRol.datos).toMatchObject({
      nombre_usuario: 'MARIAPEREZ1234567SECRETARIA',
    });
  });

  it('NEGATIVO: rechaza CI inexistente al crear', async () => {
    empleados.buscarPorCi.mockResolvedValue(null);

    await esperarFalloApi(
      servicio.crear({
        ci_empleado: '9999999',
        id_rol: 3,
        nombre_usuario: 'x',
        contrasenia_usuario: 'y',
      }),
      400,
      'No existe un empleado con ese CI',
    );
  });

  it('POSITIVO: al cambiar empleado y rol regenera el nombre y hashea la nueva contrasenia', async () => {
    roles.obtenerPorId.mockResolvedValue({ id_rol: 4, nombre_rol: 'ASESOR' });

    const respuesta = await servicio.actualizar('u1', {
      ci_empleado: '1234567',
      id_rol: 4,
      contrasenia_usuario: 'Nueva#2026',
    });

    const datos = usuarios.actualizar.mock.calls[0][1] as Record<
      string,
      string
    >;
    expect(datos).toMatchObject({
      id_empleado: 'e1',
      id_rol: 4,
      nombre_usuario: 'MARIAPEREZ1234567',
    });
    expect(await bcrypt.compare('Nueva#2026', datos.contrasenia_usuario)).toBe(
      true,
    );
    expect(usuarios.existeUsuarioPorEmpleadoYRol).toHaveBeenCalledWith(
      'e1',
      4,
      'u1',
    );
    expect(respuesta.datos).not.toHaveProperty('contrasenia_usuario');
  });

  it('POSITIVO: al cambiar solo el rol usa los datos del empleado actual; sin cambios no regenera el nombre', async () => {
    roles.obtenerPorId.mockResolvedValue({ id_rol: 4, nombre_rol: 'ASESOR' });
    await servicio.actualizar('u1', { id_rol: 4 });
    usuarios.obtenerPorId.mockResolvedValue({
      id_usuario: 'u1',
      id_empleado: 'e1',
      id_rol: 3,
      empleado: null,
      rol: null,
    });
    await servicio.actualizar('u1', { id_rol: 4 });
    await servicio.actualizar('u1', {});

    expect(usuarios.actualizar.mock.calls[0][1]).toMatchObject({
      nombre_usuario: 'MARIAPEREZ1234567',
    });
    expect(usuarios.actualizar.mock.calls[1][1]).not.toHaveProperty(
      'nombre_usuario',
    );
    expect(usuarios.actualizar.mock.calls[2][1]).not.toHaveProperty(
      'nombre_usuario',
    );
  });

  it('NEGATIVO: rechaza asignar a un empleado un rol que ya tiene en otra cuenta', async () => {
    usuarios.existeUsuarioPorEmpleadoYRol.mockResolvedValue(true);

    await esperarFalloApi(
      servicio.actualizar('u1', { id_rol: 3 }),
      409,
      'El empleado ya tiene un usuario con ese rol',
    );
  });

  it('POSITIVO: lista y obtiene usuarios sin contrasenia; archiva y reactiva', async () => {
    usuarios.listarUsuarios.mockResolvedValue({
      registros: [{ id_usuario: 'u1', contrasenia_usuario: 'hash' }],
      paginacion: {},
    });

    const listado = await servicio.listar({});
    const obtenido = await servicio.obtenerPorId('u1');
    const archivado = await servicio.archivar('u1');
    const reactivado = await servicio.reactivar('u1');

    expect(listado.registros[0]).toEqual({ id_usuario: 'u1' });
    expect(obtenido).not.toHaveProperty('contrasenia_usuario');
    expect(archivado.datos).toMatchObject({ es_activo_usuario: false });
    expect(reactivado.datos).toMatchObject({
      es_activo_usuario: true,
      deleted_at: null,
    });
  });

  it.each([0, 1, 2, 3, 4])(
    'NEGATIVO: bloquea eliminar un usuario si la vinculacion %i tiene registros',
    async (posicion) => {
      referencias.contarPorCampo.mockImplementation(async () => 0);
      referencias.contarPorCampo.mockImplementation(
        async (tabla: string, campo: string) => {
          const relaciones = [
            'cliente.id_usuario_registrador',
            'propiedad.id_usuario_captador',
            'propiedad.id_usuario_colocador',
            'citavisita.id_usuario_asesor',
            'contratooperacion.id_usuario_colocador',
          ];
          return relaciones.indexOf(`${tabla}.${campo}`) === posicion ? 1 : 0;
        },
      );

      await esperarFalloApi(
        servicio.eliminar('u1'),
        400,
        'No se puede eliminar el usuario porque tiene informacion vinculada',
      );
      expect(usuarios.eliminarFisico).not.toHaveBeenCalled();
    },
  );

  it('POSITIVO: elimina un usuario sin vinculaciones', async () => {
    referencias.contarPorCampo.mockResolvedValue(0);

    expect(await servicio.eliminar('u1')).toEqual({
      mensaje: 'Registro eliminado correctamente',
      datos: { id_usuario: 'u1' },
    });
  });
});
