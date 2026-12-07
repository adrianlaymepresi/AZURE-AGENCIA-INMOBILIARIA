import { describe, expect, it } from '@jest/globals';
import { ReferenciasRepository } from '../../../src/common/database/referencias.repository';
import { AuthRepository } from '../../../src/modules/auth/auth.repository';
import { ClientesRepository } from '../../../src/modules/clientes/clientes.repository';
import { ConfiguracionesRepository } from '../../../src/modules/configuraciones/configuraciones.repository';
import { DireccionesRepository } from '../../../src/modules/direcciones/direcciones.repository';
import { DocumentosPropiedadRepository } from '../../../src/modules/documentos-propiedad/documentos-propiedad.repository';
import { EmpleadosRepository } from '../../../src/modules/empleados/empleados.repository';
import { ImagenesPropiedadRepository } from '../../../src/modules/imagenes-propiedad/imagenes-propiedad.repository';
import { ContratosRepository } from '../../../src/modules/pagos/contratos.repository';
import { PagosRepository } from '../../../src/modules/pagos/pagos.repository';
import { DetallePropiedadRepository } from '../../../src/modules/propiedades/detalle-propiedad.repository';
import { PropiedadesRepository } from '../../../src/modules/propiedades/propiedades.repository';
import { PropietariosRepository } from '../../../src/modules/propietarios/propietarios.repository';
import { PublicoRepository } from '../../../src/modules/publico/publico.repository';
import { ReportesRepository } from '../../../src/modules/reportes/reportes.repository';
import { RolesRepository } from '../../../src/modules/roles/roles.repository';
import { UsuariosRepository } from '../../../src/modules/usuarios/usuarios.repository';
import { VisitasRepository } from '../../../src/modules/visitas/visitas.repository';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  crearSupabaseFalso,
  ERROR_SUPABASE_SIMULADO,
  tieneOperacion,
} from '../../soporte/supabase-falso';

const operaciones = (consulta: {
  operaciones: Array<{ metodo: string; argumentos: unknown[] }>;
}) =>
  consulta.operaciones.map((operacion) => [
    operacion.metodo,
    ...operacion.argumentos,
  ]);

describe('BaseRepository mediante ClientesRepository - consultas generadas y valores nulos', () => {
  it('POSITIVO: listar aplica filtro nulo con is, filtro con eq, excluye eliminados y ordena descendente', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));
    const repositorio = new ClientesRepository(supabaseService);

    const resultado = await repositorio.listar({
      campoEliminado: 'deleted_at',
      filtros: { origen_cliente: null, es_activo_cliente: true },
      ordenPor: 'created_at',
      ascendente: false,
    });

    expect(resultado).toEqual([]);
    expect(operaciones(consultas[0])).toEqual([
      ['select', '*'],
      ['is', 'deleted_at', null],
      ['is', 'origen_cliente', null],
      ['eq', 'es_activo_cliente', true],
      ['order', 'created_at', { ascending: false }],
    ]);
  });

  it('POSITIVO: listar incluye eliminados y usa orden ascendente por defecto', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: [{ id_cliente: 'a' }],
    }));

    const resultado = await new ClientesRepository(supabaseService).listar({
      campoEliminado: 'deleted_at',
      incluirEliminados: true,
      ordenPor: 'ci_cliente',
    });

    expect(resultado).toEqual([{ id_cliente: 'a' }]);
    expect(tieneOperacion(consultas[0], 'is')).toBe(false);
    expect(tieneOperacion(consultas[0], 'order')).toBe(true);
  });

  it.each([
    [
      { estadoRegistro: 'archivados' },
      [['eq', 'es_activo_cliente', false]],
      false,
    ],
    [{ estadoRegistro: 'todos' }, [], false],
    [{ soloActivos: false }, [], false],
    [{}, [['eq', 'es_activo_cliente', true]], true],
  ])(
    'LIMITE: listarPaginado con %j aplica los filtros de estado esperados',
    async (paginacion, filtrosEstado, excluyeEliminados) => {
      const { supabaseService, consultas } = crearSupabaseFalso(() => ({
        data: null,
        count: null,
      }));

      const resultado = await new ClientesRepository(
        supabaseService,
      ).listarClientes(paginacion as never);

      expect(resultado).toEqual({
        registros: [],
        paginacion: {
          pagina: 1,
          limite: 10,
          total: 0,
          totalPaginas: 1,
          tieneAnterior: false,
          tieneSiguiente: false,
        },
      });
      expect(operaciones(consultas[0]).filter((op) => op[0] === 'eq')).toEqual(
        filtrosEstado,
      );
      expect(tieneOperacion(consultas[0], 'is', 'deleted_at')).toBe(
        excluyeEliminados,
      );
    },
  );

  it('POSITIVO: listarPaginado admite filtros, busqueda exacta y rango calculado', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: [],
      count: 25,
    }));
    const repositorio = new ClientesRepository(supabaseService) as unknown as {
      listarPaginado: (opciones: unknown) => Promise<{ paginacion: unknown }>;
    };

    const resultado = await repositorio.listarPaginado({
      paginacion: { pagina: 3, limite: 10 },
      filtros: { origen_cliente: null, id_usuario_registrador: 'u1' },
      busqueda: { campo: 'ci_cliente', valor: '123', exacta: true },
    });

    expect(resultado.paginacion).toMatchObject({
      pagina: 3,
      total: 25,
      totalPaginas: 3,
      tieneSiguiente: false,
    });
    expect(operaciones(consultas[0])).toEqual(
      expect.arrayContaining([
        ['is', 'origen_cliente', null],
        ['eq', 'id_usuario_registrador', 'u1'],
        ['eq', 'ci_cliente', '123'],
        ['range', 20, 29],
      ]),
    );
  });

  it('POSITIVO: existePorCampo sin exclusion consulta solo el primer registro', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));

    const existe = await new ClientesRepository(supabaseService).existeCi(
      '123456',
    );

    expect(existe).toBe(false);
    expect(tieneOperacion(consultas[0], 'neq')).toBe(false);
    expect(tieneOperacion(consultas[0], 'range', 0)).toBe(true);
  });

  it('POSITIVO: ReferenciasRepository devuelve 0 cuando el conteo es nulo y existePorCampo responde segun el conteo', async () => {
    const sinConteo = new ReferenciasRepository(
      crearSupabaseFalso(() => ({ count: null })).supabaseService,
    );
    const conConteo = new ReferenciasRepository(
      crearSupabaseFalso(() => ({ count: 2 })).supabaseService,
    );

    expect(await sinConteo.contarPorCampo('cliente', 'id', 'x')).toBe(0);
    expect(await sinConteo.existePorCampo('cliente', 'id', 'x')).toBe(false);
    expect(await conConteo.existePorCampo('cliente', 'id', 'x')).toBe(true);
  });
});

describe('Campos de busqueda por defecto de repositorios administrativos', () => {
  it.each([
    [
      'clientes',
      (s: never) =>
        new ClientesRepository(s).listarClientes({
          busqueda: 'x',
          campoBusqueda: 'invalido',
        }),
      'ci_cliente',
    ],
    [
      'empleados',
      (s: never) =>
        new EmpleadosRepository(s).listarEmpleados({
          busqueda: 'x',
          campoBusqueda: 'invalido',
        }),
      'ci_empleado',
    ],
    [
      'propietarios',
      (s: never) =>
        new PropietariosRepository(s).listarPropietarios({
          busqueda: 'x',
          campoBusqueda: 'invalido',
        }),
      'ci_propietario',
    ],
    [
      'roles',
      (s: never) =>
        new RolesRepository(s).listarRoles({
          busqueda: 'x',
          campoBusqueda: 'invalido',
        }),
      'nombre_rol',
    ],
    [
      'direcciones',
      (s: never) =>
        new DireccionesRepository(s).listarDirecciones({
          busqueda: 'x',
          campoBusqueda: 'invalido',
        }),
      'calle_direccion',
    ],
    [
      'propiedades',
      (s: never) =>
        new PropiedadesRepository(s).listarPropiedades({
          busqueda: 'x',
          campoBusqueda: 'invalido',
        }),
      'codigo_publico_propiedad',
    ],
    [
      'clientes sin campo',
      (s: never) => new ClientesRepository(s).listarClientes({ busqueda: 'x' }),
      'ci_cliente',
    ],
    [
      'empleados sin campo',
      (s: never) =>
        new EmpleadosRepository(s).listarEmpleados({ busqueda: 'x' }),
      'ci_empleado',
    ],
    [
      'propietarios sin campo',
      (s: never) =>
        new PropietariosRepository(s).listarPropietarios({ busqueda: 'x' }),
      'ci_propietario',
    ],
    [
      'roles sin campo',
      (s: never) => new RolesRepository(s).listarRoles({ busqueda: 'x' }),
      'nombre_rol',
    ],
    [
      'direcciones sin campo',
      (s: never) =>
        new DireccionesRepository(s).listarDirecciones({ busqueda: 'x' }),
      'calle_direccion',
    ],
    [
      'propiedades sin campo',
      (s: never) =>
        new PropiedadesRepository(s).listarPropiedades({ busqueda: 'x' }),
      'codigo_publico_propiedad',
    ],
  ])(
    'LIMITE: %s usa el campo de busqueda por defecto ante un campo invalido o ausente',
    async (_nombre, ejecutar, campoEsperado) => {
      const { supabaseService, consultas } = crearSupabaseFalso(() => ({
        data: [],
        count: 0,
      }));

      await ejecutar(supabaseService as never);

      expect(tieneOperacion(consultas[0], 'ilike', campoEsperado)).toBe(true);
    },
  );

  it('POSITIVO: existeCi y existeCorreo de empleados no excluyen registros si no hay id actual', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: [{ id_empleado: 'e' }],
    }));
    const repositorio = new EmpleadosRepository(supabaseService);

    expect(await repositorio.existeCi('123456')).toBe(true);
    expect(await repositorio.existeCorreo('a@b.co')).toBe(true);
    expect(
      consultas.every((consulta) => !tieneOperacion(consulta, 'neq')),
    ).toBe(true);
  });

  it('POSITIVO: existeCi de propietarios excluye el registro actual y existeNombreUsuario funciona sin exclusion', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: [],
    }));

    await new PropietariosRepository(supabaseService).existeCi('123456', 'p1');
    await new UsuariosRepository(supabaseService).existeNombreUsuario('ANA');

    expect(tieneOperacion(consultas[0], 'neq', 'id_propietario')).toBe(true);
    expect(tieneOperacion(consultas[1], 'neq')).toBe(false);
  });
});

describe('AuthRepository - normalizacion de relaciones de sesion', () => {
  it('POSITIVO: normaliza empleado y rol cuando llegan como arreglos o nulos y actualiza la ultima sesion', async () => {
    const respuestas = [
      {
        data: {
          id_usuario: 'u1',
          empleado: [{ id_empleado: 'e1' }],
          rol: [{ nombre_rol: 'BROKER' }],
        },
      },
      { data: { id_usuario: 'u2', empleado: [], rol: [] } },
      { data: { id_usuario: 'u3' } },
      { data: null },
      { data: null },
      {},
    ];
    const { supabaseService, consultas } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );
    const repositorio = new AuthRepository(supabaseService);

    const conArreglos = await repositorio.obtenerParaSesion('u1');
    const conArreglosVacios = await repositorio.buscarUsuarioPorId('u2');
    const sinRelaciones = await repositorio.buscarUsuarioPorNombreUsuario('U3');
    const inexistentePorNombre =
      await repositorio.buscarPorNombreUsuario('NADIE');
    const inexistentePorId = await repositorio.buscarUsuarioPorId('nadie');
    await repositorio.actualizarUltimaSesion('u1', '2026-11-24T10:00:00.000Z');

    expect(conArreglos).toMatchObject({
      empleado: { id_empleado: 'e1' },
      rol: { nombre_rol: 'BROKER' },
    });
    expect(conArreglosVacios).toMatchObject({ empleado: null, rol: null });
    expect(sinRelaciones).toMatchObject({ empleado: null, rol: null });
    expect(inexistentePorNombre).toBeNull();
    expect(inexistentePorId).toBeNull();
    expect(operaciones(consultas[5])).toEqual([
      [
        'update',
        {
          ultima_sesion_usuario: '2026-11-24T10:00:00.000Z',
          updated_at: '2026-11-24T10:00:00.000Z',
        },
      ],
      ['eq', 'id_usuario', 'u1'],
    ]);
  });
});

describe('UsuariosRepository - filtros en memoria del listado de usuarios (HU-06, HU-20)', () => {
  const usuariosCrudos = [
    {
      id_usuario: 'u-activo',
      id_empleado: 'e1',
      id_rol: 4,
      nombre_usuario: 'ANAPEREZ111',
      es_activo_usuario: true,
      deleted_at: null,
      empleado: [
        {
          ci_empleado: '111111',
          nombres_completo_empleado: 'ANA',
          apellidos_completo_empleado: 'PEREZ',
        },
      ],
      rol: [{ nombre_rol: 'ASESOR' }],
    },
    {
      id_usuario: 'u-archivado',
      id_empleado: 'e2',
      id_rol: 3,
      nombre_usuario: 'LUISROJAS222',
      es_activo_usuario: false,
      deleted_at: '2026-01-01',
      empleado: {
        ci_empleado: '222222',
        nombres_completo_empleado: 'LUIS',
        apellidos_completo_empleado: 'ROJAS',
      },
      rol: { nombre_rol: 'SECRETARIA' },
    },
    {
      id_usuario: 'u-borrado',
      id_empleado: 'e3',
      id_rol: 2,
      nombre_usuario: 'SINREL333',
      es_activo_usuario: true,
      deleted_at: '2026-01-01',
    },
  ];

  const listar = async (consulta: Record<string, unknown>) => {
    const { supabaseService } = crearSupabaseFalso(() => ({
      data: usuariosCrudos,
    }));
    const resultado = await new UsuariosRepository(
      supabaseService,
    ).listarUsuarios(consulta as never);
    return resultado.registros.map((usuario) => usuario.id_usuario);
  };

  it.each([
    [{}, ['u-activo']],
    [{ estadoRegistro: 'archivados' }, ['u-archivado', 'u-borrado']],
    [{ soloActivos: false }, ['u-activo', 'u-archivado', 'u-borrado']],
    [{ estadoRegistro: 'todos', nombre_rol: 'SECRETARIA' }, ['u-archivado']],
    [
      {
        estadoRegistro: 'todos',
        busqueda: '1111',
        campoBusqueda: 'ci_empleado',
      },
      ['u-activo'],
    ],
    [
      {
        estadoRegistro: 'todos',
        busqueda: 'luis rojas',
        campoBusqueda: 'empleado',
      },
      ['u-archivado'],
    ],
    [
      { estadoRegistro: 'todos', busqueda: 'sinrel', campoBusqueda: 'usuario' },
      ['u-borrado'],
    ],
    [
      {
        estadoRegistro: 'todos',
        busqueda: 'u-activo',
        campoBusqueda: 'id_usuario',
      },
      ['u-activo'],
    ],
    [
      {
        estadoRegistro: 'todos',
        busqueda: 'u-act',
        campoBusqueda: 'id_usuario',
      },
      [],
    ],
    [
      { estadoRegistro: 'todos', busqueda: 'e2', campoBusqueda: 'id_empleado' },
      ['u-archivado'],
    ],
    [
      { estadoRegistro: 'todos', busqueda: '2', campoBusqueda: 'id_rol' },
      ['u-borrado'],
    ],
    [
      {
        estadoRegistro: 'todos',
        busqueda: 'perez',
        campoBusqueda: 'campo-libre',
      },
      ['u-activo'],
    ],
    [{ estadoRegistro: 'todos', busqueda: 'ana' }, ['u-activo']],
  ])(
    'LIMITE: listarUsuarios con %j devuelve %j',
    async (consulta, esperados) => {
      expect(await listar(consulta)).toEqual(esperados);
    },
  );

  it('POSITIVO: obtiene un usuario con relaciones normalizadas y detecta duplicado empleado-rol sin exclusion', async () => {
    const respuestas = [
      { data: usuariosCrudos[0] },
      { data: null },
      { data: [{ id_usuario: 'x' }] },
    ];
    const { supabaseService, consultas } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );
    const repositorio = new UsuariosRepository(supabaseService);

    const usuario =
      await repositorio.obtenerUsuarioConRelacionesPorId('u-activo');
    const sinDuplicado = await repositorio.existeUsuarioPorEmpleadoYRol(
      'e1',
      4,
    );
    const conDuplicado = await repositorio.existeUsuarioPorEmpleadoYRol(
      'e1',
      4,
      'otro',
    );

    expect(usuario).toMatchObject({
      empleado: { ci_empleado: '111111' },
      rol: { nombre_rol: 'ASESOR' },
    });
    expect(sinDuplicado).toBe(false);
    expect(conDuplicado).toBe(true);
    expect(tieneOperacion(consultas[1], 'neq')).toBe(false);
    expect(tieneOperacion(consultas[2], 'neq', 'id_usuario')).toBe(true);
  });
});

describe('PropiedadesRepository - codigo publico, listado movil y copias (HU-10, HU-45)', () => {
  it('POSITIVO: usa el codigo devuelto por la funcion RPC cuando existe', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: 'VENTA-90',
    }));

    const codigo = await new PropiedadesRepository(
      supabaseService,
    ).generarCodigoPublico('venta');

    expect(codigo).toBe('VENTA-90');
    expect(consultas[0]).toEqual({
      tabla: 'rpc:generar_codigo_publico_propiedad',
      operaciones: [
        { metodo: 'rpc', argumentos: [{ tipo_operacion_param: 'venta' }] },
      ],
    });
  });

  it.each([
    ['PGRST202', 'Could not find the function'],
    ['42883', 'operador'],
    ['XX', 'function missing'],
    ['XX', 'error en generar_codigo_publico_propiedad'],
  ])(
    'POSITIVO: si la funcion RPC no existe (%s) calcula el siguiente codigo desde los registros',
    async (codigo, mensaje) => {
      const respuestas = [
        { error: { code: codigo, message: mensaje } },
        {
          data: [
            { codigo_publico_propiedad: 'ALQUILER-7' },
            { codigo_publico_propiedad: 'ALQUILER-12' },
            { codigo_publico_propiedad: 'ALQUILER-X' },
          ],
        },
      ];
      const { supabaseService } = crearSupabaseFalso(
        () => respuestas.shift() ?? {},
      );

      expect(
        await new PropiedadesRepository(supabaseService).generarCodigoPublico(
          'alquiler',
        ),
      ).toBe('ALQUILER-13');
    },
  );

  it('POSITIVO: si la RPC devuelve vacio y no hay registros, el primer codigo de anticretico es ANTICRETICO-1', async () => {
    const respuestas = [{ data: '' }, { data: null }];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );

    expect(
      await new PropiedadesRepository(supabaseService).generarCodigoPublico(
        'anticretico',
      ),
    ).toBe('ANTICRETICO-1');
  });

  it('NEGATIVO: un error RPC distinto de funcion inexistente se propaga; tambien el error del respaldo por registros', async () => {
    const conErrorRpc = crearSupabaseFalso(() => ({
      error: { code: '23505', message: 'duplicado' },
    }));
    const respuestas = [{ data: null }, { error: ERROR_SUPABASE_SIMULADO }];
    const conErrorRespaldo = crearSupabaseFalso(() => respuestas.shift() ?? {});

    await esperarFalloApi(
      new PropiedadesRepository(
        conErrorRpc.supabaseService,
      ).generarCodigoPublico('venta'),
      409,
    );
    await esperarFalloApi(
      new PropiedadesRepository(
        conErrorRespaldo.supabaseService,
      ).generarCodigoPublico('venta'),
      500,
    );
  });

  it('POSITIVO: el listado movil filtra disponibles con coordenadas, busca por texto, prioriza al colocador y pagina con defaults', async () => {
    const direccion = (lat: number | null) => ({
      latitud_direccion: lat,
      longitud_direccion: lat === null ? null : -68,
      zona_direccion: null,
      calle_direccion: null,
      ciudad_direccion: null,
    });
    const { supabaseService } = crearSupabaseFalso(() => ({
      data: [
        {
          id_propiedad: 'b',
          titulo_propiedad: 'Beta',
          codigo_publico_propiedad: 'VENTA-2',
          estado_propiedad: 'disponible',
          id_usuario_colocador: 'otro',
          direccion: direccion(-16),
          detallepropiedad: [],
        },
        {
          id_propiedad: 'a',
          titulo_propiedad: 'Alfa',
          codigo_publico_propiedad: 'VENTA-1',
          estado_propiedad: 'disponible',
          id_usuario_colocador: 'otro',
          direccion: direccion(-16),
        },
        {
          id_propiedad: 'c',
          titulo_propiedad: 'Zeta',
          codigo_publico_propiedad: 'VENTA-3',
          codigo_catastral_propiedad: 'CAT',
          estado_propiedad: 'disponible',
          id_usuario_colocador: 'yo',
          direccion: direccion(-16),
          detallepropiedad: { num_dormitorios: 1 },
        },
        {
          id_propiedad: 'd',
          titulo_propiedad: 'Sin coord',
          codigo_publico_propiedad: 'VENTA-4',
          estado_propiedad: 'disponible',
          id_usuario_colocador: 'yo',
          direccion: direccion(null),
        },
        {
          id_propiedad: 'e',
          titulo_propiedad: 'Sin direccion',
          codigo_publico_propiedad: 'VENTA-5',
          estado_propiedad: 'disponible',
          id_usuario_colocador: 'yo',
        },
        {
          id_propiedad: 'f',
          titulo_propiedad: 'Vendida',
          codigo_publico_propiedad: 'VENTA-6',
          estado_propiedad: 'vendida',
          id_usuario_colocador: 'yo',
          direccion: direccion(-16),
        },
        {
          id_propiedad: 'g',
          titulo_propiedad: 'Delta',
          codigo_publico_propiedad: 'VENTA-7',
          estado_propiedad: 'disponible',
          id_usuario_colocador: 'yo',
          direccion: direccion(-16),
        },
      ],
    }));
    const repositorio = new PropiedadesRepository(supabaseService);

    const todas = await repositorio.listarPropiedadesMovil('yo', {});
    const filtradas = await repositorio.listarPropiedadesMovil('yo', {
      busqueda: ' venta-1 ',
      pagina: 1,
      limite: 5,
    });

    expect(todas.registros.map((p) => p.id_propiedad)).toEqual([
      'g',
      'c',
      'a',
      'b',
    ]);
    expect(todas.registros[0]).toMatchObject({
      es_colocador_actual: true,
      detallepropiedad: null,
    });
    expect(todas.paginacion.limite).toBe(5);
    expect(filtradas.registros.map((p) => p.id_propiedad)).toEqual(['a']);
  });

  it('POSITIVO: buscarParaCopiar combina coincidencias por codigo publico y catastral sin duplicados y maneja datos nulos', async () => {
    const respuestas = [
      { data: [{ id_propiedad: 'p1' }, { id_propiedad: 'p2' }] },
      { data: [{ id_propiedad: 'p2' }, { id_propiedad: 'p3' }] },
      { data: null },
      { data: null },
    ];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );
    const repositorio = new PropiedadesRepository(supabaseService);

    const combinadas = await repositorio.buscarParaCopiar('CAT');
    const vacias = await repositorio.buscarParaCopiar('NADA');

    expect(combinadas.map((p) => p.id_propiedad)).toEqual(['p1', 'p2', 'p3']);
    expect(vacias).toEqual([]);
  });

  it('NEGATIVO: buscarParaCopiar propaga el error de la consulta por codigo catastral', async () => {
    const respuestas = [{ data: [] }, { error: ERROR_SUPABASE_SIMULADO }];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );

    await esperarFalloApi(
      new PropiedadesRepository(supabaseService).buscarParaCopiar('CAT'),
      500,
    );
  });

  it('POSITIVO: listarPropiedades normaliza el detalle de cada registro', async () => {
    const { supabaseService } = crearSupabaseFalso(() => ({
      data: [{ id_propiedad: 'p', detallepropiedad: [{ num_banos: 2 }] }],
      count: 1,
    }));

    const resultado = await new PropiedadesRepository(
      supabaseService,
    ).listarPropiedades({});

    expect(resultado.registros[0].detallepropiedad).toEqual({ num_banos: 2 });
  });
});

describe('DetallePropiedadRepository - duplicidad por codigo catastral, piso y unidad (HU-11)', () => {
  it('POSITIVO: sin propiedades con ese catastral no consulta detalles y devuelve null', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));

    expect(
      await new DetallePropiedadRepository(
        supabaseService,
      ).buscarDuplicadoPorCatastralUbicacion('CAT', '1', 'A'),
    ).toBeNull();
    expect(consultas).toHaveLength(1);
  });

  it('POSITIVO: con piso y unidad nulos consulta con is null y devuelve la propiedad duplicada encontrada', async () => {
    const respuestas = [
      {
        data: [
          { id_propiedad: 'p1', codigo_publico_propiedad: 'VENTA-1' },
          { id_propiedad: 'p2', codigo_publico_propiedad: 'VENTA-2' },
        ],
      },
      { data: [{ id_propiedad: 'p2' }] },
    ];
    const { supabaseService, consultas } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );

    const duplicado = await new DetallePropiedadRepository(
      supabaseService,
    ).buscarDuplicadoPorCatastralUbicacion('CAT', null, null);

    expect(duplicado).toMatchObject({
      id_propiedad: 'p2',
      codigo_publico_propiedad: 'VENTA-2',
    });
    expect(operaciones(consultas[1])).toEqual(
      expect.arrayContaining([
        ['is', 'piso_propiedad', null],
        ['is', 'numero_unidad_propiedad', null],
      ]),
    );
    expect(tieneOperacion(consultas[1], 'neq')).toBe(false);
  });

  it('POSITIVO: devuelve null cuando no hay detalle coincidente o la coincidencia no esta en la lista', async () => {
    const respuestas = [
      { data: [{ id_propiedad: 'p1' }] },
      { data: null },
      { data: [{ id_propiedad: 'p1' }] },
      { data: [{ id_propiedad: 'p9' }] },
    ];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );
    const repositorio = new DetallePropiedadRepository(supabaseService);

    expect(
      await repositorio.buscarDuplicadoPorCatastralUbicacion(
        'CAT',
        '1',
        'A',
        'p0',
      ),
    ).toBeNull();
    expect(
      await repositorio.buscarDuplicadoPorCatastralUbicacion('CAT', '1', 'A'),
    ).toBeNull();
  });
});

describe('ContratosRepository - busquedas y resumenes de contratos (HU-14, HU-15)', () => {
  const propiedades = [
    {
      id_propiedad: 'p1',
      codigo_publico_propiedad: 'VENTA-1',
      codigo_catastral_propiedad: 'CAT-1',
      titulo_propiedad: 'Casa Norte',
      propietario: [
        {
          ci_propietario: '111',
          nombres_completo_propietario: 'ANA',
          apellidos_completo_propietario: 'PAZ',
        },
      ],
    },
    {
      id_propiedad: 'p2',
      codigo_publico_propiedad: 'ALQUILER-1',
      codigo_catastral_propiedad: null,
      titulo_propiedad: 'Depto Sur',
      propietario: {
        ci_propietario: '222',
        nombres_completo_propietario: 'LUIS',
        apellidos_completo_propietario: 'SOL',
      },
    },
    {
      id_propiedad: 'p3',
      codigo_publico_propiedad: 'VENTA-3',
      codigo_catastral_propiedad: null,
      titulo_propiedad: 'Lote',
      propietario: null,
    },
  ];

  it.each([
    ['codigo_publico', 'venta', ['p1', 'p3']],
    ['codigo_catastral', 'cat-1', ['p1']],
    ['titulo', 'depto', ['p2']],
    ['propietario', 'luis', ['p2']],
    [undefined, 'alquiler', ['p2']],
  ])(
    'POSITIVO: listarContratos filtra por %s y limita la consulta a las propiedades coincidentes',
    async (campo, termino, idsEsperados) => {
      const respuestas = [
        { data: propiedades },
        {
          data: [
            {
              id_contrato_operacion: 'c1',
              propiedad: [{}],
              cliente: [],
              colocador: null,
            },
          ],
          count: 1,
        },
      ];
      const { supabaseService, consultas } = crearSupabaseFalso(
        () => respuestas.shift() ?? {},
      );

      const resultado = await new ContratosRepository(
        supabaseService,
      ).listarContratos({ busqueda: termino, campoBusqueda: campo } as never);

      expect(tieneOperacion(consultas[0], 'in', 'id_propiedad')).toBe(true);
      expect(
        consultas[0].operaciones.find((op) => op.metodo === 'in')
          ?.argumentos[1],
      ).toEqual(idsEsperados);
      expect(resultado.registros[0]).toMatchObject({
        propiedad: {},
        cliente: null,
        colocador: null,
      });
    },
  );

  it('NEGATIVO: listarContratos devuelve lista vacia sin consultar contratos si ninguna propiedad coincide', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));

    const resultado = await new ContratosRepository(
      supabaseService,
    ).listarContratos({ busqueda: 'inexistente' });

    expect(resultado.registros).toEqual([]);
    expect(tieneOperacion(consultas[0], 'range')).toBe(false);
  });

  it('POSITIVO: listarContratos sin busqueda y con datos nulos responde paginacion vacia', async () => {
    const { supabaseService } = crearSupabaseFalso(() => ({
      data: null,
      count: null,
    }));

    const resultado = await new ContratosRepository(
      supabaseService,
    ).listarContratos({});

    expect(resultado.paginacion.total).toBe(0);
  });

  it('POSITIVO: obtenerContratoPorPropiedad devuelve null si no existe y el contrato normalizado si existe', async () => {
    const respuestas = [
      { data: null },
      {
        data: {
          id_contrato_operacion: 'c1',
          propiedad: { id: 1 },
          cliente: { id: 2 },
          colocador: [{ id: 3 }],
        },
      },
    ];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );
    const repositorio = new ContratosRepository(supabaseService);

    expect(await repositorio.obtenerContratoPorPropiedad('p')).toBeNull();
    expect(await repositorio.obtenerContratoPorPropiedad('p')).toMatchObject({
      colocador: { id: 3 },
      cliente: { id: 2 },
    });
  });

  it('POSITIVO: resumen de pagos con lista vacia no consulta y con datos nulos devuelve vacio; existeContrato sin exclusion', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));
    const repositorio = new ContratosRepository(supabaseService);

    expect(await repositorio.listarResumenPagosPorContratos([])).toEqual([]);
    expect(consultas).toHaveLength(0);
    expect(await repositorio.listarResumenPagosPorContratos(['c1'])).toEqual(
      [],
    );
    expect(await repositorio.existeContratoPorPropiedad('p')).toBe(false);
    expect(tieneOperacion(consultas[1], 'neq')).toBe(false);
  });

  it.each([
    [{}, ['p2', 'p3']],
    [{ busqueda: 'venta', campoBusqueda: 'codigo_publico' }, ['p3']],
    [{ busqueda: 'cat', campoBusqueda: 'codigo_catastral' }, []],
    [{ busqueda: 'lote', campoBusqueda: 'titulo' }, ['p3']],
    [{ busqueda: '222', campoBusqueda: 'propietario' }, ['p2']],
    [{ busqueda: 'x', campoBusqueda: 'propietario' }, []],
  ])(
    'POSITIVO: buscarPropiedadesDisponibles excluye las ya contratadas y filtra %j',
    async (consulta, idsEsperados) => {
      const respuestas = [
        {
          data: propiedades.map((p, i) =>
            i === 1 ? { ...p, propietario: p.propietario } : p,
          ),
        },
        { data: [{ id_propiedad: 'p1' }] },
      ];
      const { supabaseService } = crearSupabaseFalso(
        () => respuestas.shift() ?? {},
      );

      const resultado = await new ContratosRepository(
        supabaseService,
      ).buscarPropiedadesDisponibles(consulta as never);

      expect(resultado.registros.map((p) => p.id_propiedad)).toEqual(
        idsEsperados,
      );
    },
  );

  it('POSITIVO: buscarPropiedadesDisponibles tolera datos nulos', async () => {
    const { supabaseService } = crearSupabaseFalso(() => ({ data: null }));

    expect(
      (
        await new ContratosRepository(
          supabaseService,
        ).buscarPropiedadesDisponibles({})
      ).registros,
    ).toEqual([]);
  });

  it('POSITIVO: PagosRepository devuelve lista vacia o null cuando no hay pagos', async () => {
    const { supabaseService } = crearSupabaseFalso(() => ({ data: null }));
    const repositorio = new PagosRepository(supabaseService);

    expect(await repositorio.listarPorContrato('c')).toEqual([]);
    expect(await repositorio.obtenerPorContratoYCuota('c', 1)).toBeNull();
  });
});

describe('Imagenes y documentos - busqueda por campo y peso (HU-12, HU-13, HU-20)', () => {
  it.each([
    ['descripcion', 'fachada', [['ilike', 'descripcion_imagen', '%fachada%']]],
    [
      'peso',
      '2',
      [
        ['gte', 'tamano_bytes_imagen', 2048],
        ['lte', 'tamano_bytes_imagen', 3071],
      ],
    ],
    [undefined, 'frente', [['ilike', 'descripcion_imagen', '%frente%']]],
    ['otro', 'x', []],
  ])(
    'POSITIVO: imagenes con campo %s y termino %s',
    async (campo, termino, filtros) => {
      const { supabaseService, consultas } = crearSupabaseFalso(() => ({
        data: null,
        count: null,
      }));

      const resultado = await new ImagenesPropiedadRepository(
        supabaseService,
      ).listarPorPropiedad('p', {
        busqueda: termino,
        campoBusqueda: campo,
      } as never);

      expect(resultado.registros).toEqual([]);
      expect(
        operaciones(consultas[0]).filter((op) =>
          ['ilike', 'gte', 'lte'].includes(op[0] as string),
        ),
      ).toEqual(filtros);
    },
  );

  it.each([['-1'], ['abc']])(
    'NEGATIVO: imagenes por peso invalido %s responde vacio sin consultar',
    async (peso) => {
      const { supabaseService, consultas } = crearSupabaseFalso();

      const resultado = await new ImagenesPropiedadRepository(
        supabaseService,
      ).listarPorPropiedad('p', {
        busqueda: peso,
        campoBusqueda: 'peso',
      } as never);

      expect(resultado.paginacion.total).toBe(0);
      expect(tieneOperacion(consultas[0], 'range')).toBe(false);
    },
  );

  it.each([
    ['nombre', 'titulo', [['ilike', 'nombre_archivo_original', '%titulo%']]],
    ['tipo', 'plano', [['ilike', 'tipo_documento', '%plano%']]],
    [
      'observaciones',
      'firmado',
      [['ilike', 'observaciones_documento', '%firmado%']],
    ],
    [
      'peso',
      '0',
      [
        ['gte', 'tamano_bytes_documento', 0],
        ['lte', 'tamano_bytes_documento', 1023],
      ],
    ],
    [
      undefined,
      'contrato',
      [['ilike', 'nombre_archivo_original', '%contrato%']],
    ],
  ])(
    'POSITIVO: documentos con campo %s y termino %s',
    async (campo, termino, filtros) => {
      const { supabaseService, consultas } = crearSupabaseFalso(() => ({
        data: [{ id_documento: 'd' }],
        count: 1,
      }));

      const resultado = await new DocumentosPropiedadRepository(
        supabaseService,
      ).listarPorPropiedad('p', {
        busqueda: termino,
        campoBusqueda: campo,
      } as never);

      expect(resultado.registros).toHaveLength(1);
      expect(
        operaciones(consultas[0]).filter((op) =>
          ['ilike', 'gte', 'lte'].includes(op[0] as string),
        ),
      ).toEqual(filtros);
    },
  );

  it('NEGATIVO: documentos por peso negativo responde vacio y sin termino no aplica filtros', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));
    const repositorio = new DocumentosPropiedadRepository(supabaseService);

    expect(
      (
        await repositorio.listarPorPropiedad('p', {
          busqueda: '-5',
          campoBusqueda: 'peso',
        } as never)
      ).registros,
    ).toEqual([]);
    expect((await repositorio.listarPorPropiedad('p', {})).registros).toEqual(
      [],
    );
    expect(tieneOperacion(consultas[1], 'ilike')).toBe(false);
  });

  it('POSITIVO: imagenes sin termino, listado completo vacio y actualizacion secuencial de ordenes', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));
    const repositorio = new ImagenesPropiedadRepository(supabaseService);

    await repositorio.listarPorPropiedad('p', {});
    expect(await repositorio.listarTodasPorPropiedad('p')).toEqual([]);
    await repositorio.actualizarOrdenes([
      { id_imagen: 'a', es_portada_imagen: true, orden_imagen: 0 },
      { id_imagen: 'b', es_portada_imagen: false, orden_imagen: 1 },
    ]);

    expect(
      consultas.filter((consulta) => tieneOperacion(consulta, 'update')),
    ).toHaveLength(2);
  });
});

describe('DireccionesRepository - similitud textual y referencias de mapa (HU-09)', () => {
  it('POSITIVO: buscarDireccionSimilar compara zona con eq y sin exclusion; referencias sin exclusion devuelve lista vacia', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));
    const repositorio = new DireccionesRepository(supabaseService);

    await repositorio.buscarDireccionSimilar(
      'LA PAZ',
      'La Paz',
      'Centro',
      'Calle 1',
    );
    await repositorio.buscarPorCoordenadas(-16, -68);
    const referencias = await repositorio.listarReferenciasMapa();

    expect(tieneOperacion(consultas[0], 'eq', 'zona_direccion')).toBe(true);
    expect(tieneOperacion(consultas[0], 'neq')).toBe(false);
    expect(tieneOperacion(consultas[1], 'neq')).toBe(false);
    expect(referencias).toEqual([]);
  });
});

describe('PublicoRepository - normalizacion del catalogo publico y seleccion de portada (HU-23, HU-26)', () => {
  it('POSITIVO: normaliza colocador, rol, empleado y detalle; elige como portada la marcada aunque no sea la primera', async () => {
    const respuestas = [
      {
        data: [
          {
            id_propiedad: 'p1',
            detallepropiedad: [{ num_banos: 1 }],
            colocador: [
              {
                nombre_usuario: 'A',
                rol: [{ nombre_rol: 'ASESOR' }],
                empleado: [{ ci: 1 }],
              },
            ],
          },
          {
            id_propiedad: 'p2',
            detallepropiedad: null,
            colocador: {
              nombre_usuario: 'B',
              rol: { nombre_rol: 'ASESOR' },
              empleado: null,
            },
          },
          { id_propiedad: 'p3', detallepropiedad: [], colocador: [] },
        ],
      },
      {
        data: [
          {
            id_propiedad: 'p1',
            url_imagen: 'u1',
            es_portada_imagen: false,
            orden_imagen: 1,
          },
          {
            id_propiedad: 'p1',
            url_imagen: 'u2',
            es_portada_imagen: true,
            orden_imagen: 2,
          },
          {
            id_propiedad: 'p1',
            url_imagen: 'u3',
            es_portada_imagen: false,
            orden_imagen: 3,
          },
          {
            id_propiedad: 'p2',
            url_imagen: 'v1',
            es_portada_imagen: false,
            orden_imagen: 1,
          },
        ],
      },
    ];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );

    const propiedades = await new PublicoRepository(
      supabaseService,
    ).listarPropiedadesPublicas();

    expect(propiedades[0]).toMatchObject({
      detallepropiedad: { num_banos: 1 },
      colocador: { rol: { nombre_rol: 'ASESOR' }, empleado: { ci: 1 } },
      portada: { url_imagen: 'u2' },
    });
    expect(propiedades[1]).toMatchObject({
      colocador: { rol: { nombre_rol: 'ASESOR' }, empleado: null },
      portada: { url_imagen: 'v1' },
    });
    expect(propiedades[2]).toMatchObject({
      colocador: null,
      detallepropiedad: null,
      portada: null,
    });
  });

  it('POSITIVO: catalogo vacio no consulta portadas; equipo y galeria con datos nulos devuelven vacio', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));
    const repositorio = new PublicoRepository(supabaseService);

    expect(await repositorio.listarPropiedadesPublicas()).toEqual([]);
    expect(consultas).toHaveLength(1);
    expect(await repositorio.listarEquipoPublico()).toEqual([]);
    expect(await repositorio.listarGaleriaPropiedad('p')).toEqual([]);
    expect(
      await repositorio.obtenerPropiedadPublicaPorCodigo('VENTA-1'),
    ).toBeNull();
  });

  it('POSITIVO: normaliza equipo publico y devuelve el detalle por codigo con su portada o null', async () => {
    const respuestas = [
      {
        data: [
          {
            nombre_usuario: 'A',
            empleado: [{ ci: 1 }],
            rol: [{ nombre_rol: 'BROKER' }],
          },
          { nombre_usuario: 'B' },
        ],
      },
      { data: { id_propiedad: 'p1', colocador: null } },
      { data: [] },
      {
        data: [
          {
            url_imagen: 'g1',
            descripcion_imagen: 'd',
            es_portada_imagen: true,
            orden_imagen: 0,
            id_propiedad: 'p1',
          },
        ],
      },
      { error: ERROR_SUPABASE_SIMULADO },
    ];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );
    const repositorio = new PublicoRepository(supabaseService);

    const equipo = await repositorio.listarEquipoPublico();
    const propiedad =
      await repositorio.obtenerPropiedadPublicaPorCodigo('VENTA-1');
    const galeria = await repositorio.listarGaleriaPropiedad('p1');

    expect(equipo).toEqual([
      {
        nombre_usuario: 'A',
        empleado: { ci: 1 },
        rol: { nombre_rol: 'BROKER' },
      },
      { nombre_usuario: 'B', empleado: null, rol: null },
    ]);
    expect(propiedad).toMatchObject({ id_propiedad: 'p1', portada: null });
    expect(galeria).toEqual([
      {
        url_imagen: 'g1',
        descripcion_imagen: 'd',
        es_portada_imagen: true,
        orden_imagen: 0,
      },
    ]);
    await esperarFalloApi(repositorio.listarPropiedadesPublicas(), 500);
  });

  it('NEGATIVO: un error al consultar portadas se propaga como error de persistencia', async () => {
    const respuestas = [
      { data: [{ id_propiedad: 'p1' }] },
      { error: ERROR_SUPABASE_SIMULADO },
    ];
    const { supabaseService } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );

    await esperarFalloApi(
      new PublicoRepository(supabaseService).listarPropiedadesPublicas(),
      500,
    );
  });

  it('POSITIVO: ReportesRepository devuelve lista vacia con datos nulos', async () => {
    const { supabaseService } = crearSupabaseFalso(() => ({ data: null }));

    expect(
      await new ReportesRepository(
        supabaseService,
      ).listarPagosPagadosParaVentas(),
    ).toEqual([]);
  });
});

describe('VisitasRepository - filtros de agenda y busquedas auxiliares (HU-16 a HU-20, HU-38 a HU-43)', () => {
  it('POSITIVO: listarVisitas aplica todos los filtros recibidos y estado activo por defecto', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
      count: null,
    }));

    const resultado = await new VisitasRepository(
      supabaseService,
    ).listarVisitas(
      {},
      {
        idsPropiedad: ['p'],
        idsCliente: ['c'],
        idsUsuarioAsesor: ['a'],
        fechaInicioDesde: 'd',
        fechaInicioHasta: 'h',
      },
    );

    expect(resultado.registros).toEqual([]);
    expect(operaciones(consultas[0])).toEqual(
      expect.arrayContaining([
        ['eq', 'es_activo_cita', true],
        ['in', 'id_propiedad', ['p']],
        ['in', 'id_cliente', ['c']],
        ['in', 'id_usuario_asesor', ['a']],
        ['gte', 'fecha_inicio_cita', 'd'],
        ['lte', 'fecha_inicio_cita', 'h'],
      ]),
    );
  });

  it.each([
    [{ estadoRegistro: 'archivados' }, [['eq', 'es_activo_cita', false]]],
    [{ estadoRegistro: 'todos' }, []],
    [{ soloActivos: false }, []],
  ])('LIMITE: listarVisitas con %j', async (paginacion, filtros) => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: [],
      count: 0,
    }));

    await new VisitasRepository(supabaseService).listarVisitas(
      paginacion as never,
    );

    expect(operaciones(consultas[0]).filter((op) => op[0] === 'eq')).toEqual(
      filtros,
    );
  });

  it('POSITIVO: listados de agenda devuelven vacio con datos nulos y aplican filtros moviles', async () => {
    const { supabaseService, consultas } = crearSupabaseFalso(() => ({
      data: null,
    }));
    const repositorio = new VisitasRepository(supabaseService);

    expect(await repositorio.listarVisitasDashboardDia('a', 'b')).toEqual([]);
    expect(
      await repositorio.listarVisitasHoyAsesorColocador('u', 'a', 'b'),
    ).toEqual([]);
    expect(
      await repositorio.listarConfirmadasVencidasAsesorColocadorAntesDe(
        'u',
        'a',
      ),
    ).toEqual([]);
    expect(await repositorio.listarVisitasAsesorColocador('u')).toEqual([]);
    expect(
      await repositorio.listarVisitasAsesorColocador('u', {
        fechaInicioDesde: 'd',
        fechaInicioHasta: 'h',
        estadoCita: 'pendiente',
      }),
    ).toEqual([]);
    expect(await repositorio.listarConfirmadasVencidasAntesDe('a')).toEqual([]);
    expect(
      await repositorio.buscarDisponibilidadDia(undefined, 'u', 'a', 'b'),
    ).toEqual([]);
    expect(await repositorio.buscarCrucesActivos('p', 'u', 'a', 'b')).toEqual(
      [],
    );
    expect(
      await repositorio.marcarNoAsistioAsesorMasivo(['c1'], 'f', 'o'),
    ).toEqual([]);
    expect(await repositorio.marcarNoAsistioAsesorMasivo([], 'f', 'o')).toEqual(
      [],
    );

    expect(tieneOperacion(consultas[4], 'eq', 'estado_cita')).toBe(true);
    expect(tieneOperacion(consultas[6], 'eq', 'id_usuario_asesor')).toBe(true);
    expect(tieneOperacion(consultas[6], 'neq')).toBe(false);
    expect(tieneOperacion(consultas[7], 'neq')).toBe(false);
    expect(consultas).toHaveLength(9);
  });

  it('POSITIVO: marcarNoAsistioAsesorMasivo devuelve los ids actualizados', async () => {
    const { supabaseService } = crearSupabaseFalso(() => ({
      data: [{ id_cita: 'c1' }, { id_cita: 'c2' }],
    }));

    expect(
      await new VisitasRepository(supabaseService).marcarNoAsistioAsesorMasivo(
        ['c1', 'c2'],
        'f',
        'o',
      ),
    ).toEqual(['c1', 'c2']);
  });

  const usuarios = [
    {
      id_usuario: 'a1',
      nombre_usuario: 'ANAP',
      es_activo_usuario: true,
      deleted_at: null,
      empleado: [
        {
          ci_empleado: '555',
          nombres_completo_empleado: 'ANA',
          apellidos_completo_empleado: 'PAZ',
        },
      ],
      rol: [{ nombre_rol: 'ASESOR' }],
    },
    {
      id_usuario: 'a2',
      nombre_usuario: null,
      es_activo_usuario: true,
      deleted_at: null,
      empleado: null,
      rol: { nombre_rol: 'ASESOR' },
    },
    {
      id_usuario: 'a3',
      nombre_usuario: 'INACT',
      es_activo_usuario: false,
      deleted_at: null,
      empleado: [],
      rol: [],
    },
    {
      id_usuario: 'a4',
      nombre_usuario: 'SEC',
      es_activo_usuario: true,
      deleted_at: null,
      rol: { nombre_rol: 'SECRETARIA' },
    },
  ];

  it.each([
    [{}, ['a1', 'a2']],
    [{ busqueda: 'ana', campoBusqueda: 'nombre' }, ['a1']],
    [{ busqueda: '55', campoBusqueda: 'ci' }, ['a1']],
    [{ busqueda: '9', campoBusqueda: 'ci' }, []],
  ])(
    'POSITIVO: buscarAsesores con %j solo devuelve asesores activos coincidentes',
    async (consulta, ids) => {
      const { supabaseService } = crearSupabaseFalso(() => ({
        data: usuarios,
      }));

      const resultado = await new VisitasRepository(
        supabaseService,
      ).buscarAsesores(consulta as never);

      expect(resultado.registros.map((u) => u.id_usuario)).toEqual(ids);
    },
  );

  it('POSITIVO: buscarIdsAsesores, obtenerAsesorPorId y busquedas de ids de clientes y propiedades', async () => {
    const respuestas = [
      { data: usuarios },
      { data: usuarios[1] },
      { data: [{ id_cliente: 'c1' }] },
      { data: null },
      { data: [{ id_propiedad: 'p1' }] },
      { data: null },
    ];
    const { supabaseService, consultas } = crearSupabaseFalso(
      () => respuestas.shift() ?? {},
    );
    const repositorio = new VisitasRepository(supabaseService);

    expect(await repositorio.buscarIdsAsesores('ana', 'nombre')).toEqual([
      'a1',
    ]);
    expect(await repositorio.obtenerAsesorPorId('a2')).toMatchObject({
      empleado: null,
      rol: { nombre_rol: 'ASESOR' },
    });
    expect(await repositorio.buscarIdsClientes('ana', 'nombre')).toEqual([
      'c1',
    ]);
    expect(await repositorio.buscarIdsClientes('123', 'ci')).toEqual([]);
    expect(await repositorio.buscarIdsPropiedades('VENTA', 'codigo')).toEqual([
      'p1',
    ]);
    expect(await repositorio.buscarIdsPropiedades('Casa', 'titulo')).toEqual(
      [],
    );
    expect(tieneOperacion(consultas[2], 'or')).toBe(true);
    expect(tieneOperacion(consultas[3], 'ilike', 'ci_cliente')).toBe(true);
    expect(tieneOperacion(consultas[4], 'or')).toBe(true);
    expect(tieneOperacion(consultas[5], 'ilike', 'titulo_propiedad')).toBe(
      true,
    );
  });

  it.each([
    [{}, false, false],
    [{ busqueda: '123', campoBusqueda: 'ci' }, true, false],
    [{ busqueda: 'ana' }, false, true],
  ])(
    'POSITIVO: buscarClientes con %j aplica el filtro correspondiente',
    async (consulta, porCi, porNombre) => {
      const { supabaseService, consultas } = crearSupabaseFalso(() => ({
        data: null,
        count: null,
      }));

      const resultado = await new VisitasRepository(
        supabaseService,
      ).buscarClientes(consulta as never);

      expect(resultado.registros).toEqual([]);
      expect(tieneOperacion(consultas[0], 'ilike', 'ci_cliente')).toBe(porCi);
      expect(tieneOperacion(consultas[0], 'or')).toBe(porNombre);
    },
  );

  const propiedadesAsesor = [
    {
      id_propiedad: 'p1',
      titulo_propiedad: 'Casa Azul',
      codigo_publico_propiedad: 'VENTA-1',
      codigo_catastral_propiedad: 'CAT-9',
      direccion: [{ id: 1 }],
      propietario: [{ id: 2 }],
    },
    {
      id_propiedad: 'p2',
      titulo_propiedad: 'Depto',
      codigo_publico_propiedad: 'ALQUILER-1',
      codigo_catastral_propiedad: null,
      direccion: [],
      propietario: null,
    },
  ];

  it.each([
    [{ id_usuario_asesor: 'a' }, ['p1', 'p2']],
    [{ id_usuario_asesor: 'a', busqueda: 'azul' }, ['p1']],
    [
      { id_usuario_asesor: 'a', busqueda: 'alquiler', campoBusqueda: 'codigo' },
      ['p2'],
    ],
    [
      { id_usuario_asesor: 'a', busqueda: 'cat-9', campoBusqueda: 'codigo' },
      ['p1'],
    ],
  ])(
    'POSITIVO: buscarPropiedadesAsesor y colocador movil filtran %j',
    async (consulta, ids) => {
      const { supabaseService } = crearSupabaseFalso(() => ({
        data: propiedadesAsesor,
      }));
      const repositorio = new VisitasRepository(supabaseService);

      const web = await repositorio.buscarPropiedadesAsesor(consulta as never);
      const movil = await repositorio.buscarPropiedadesColocadorMovil(
        'a',
        consulta as never,
      );

      expect(web.registros.map((p) => p.id_propiedad)).toEqual(ids);
      expect(movil.registros.map((p) => p.id_propiedad)).toEqual(ids);
      expect(web.registros[0]).toHaveProperty('direccion');
    },
  );

  it('POSITIVO: busquedas de propiedades con datos nulos devuelven paginacion vacia y normalizan relaciones vacias', async () => {
    const { supabaseService } = crearSupabaseFalso(() => ({ data: null }));
    const repositorio = new VisitasRepository(supabaseService);

    expect(
      (
        await repositorio.buscarPropiedadesAsesor({
          id_usuario_asesor: 'a',
        } as never)
      ).registros,
    ).toEqual([]);
    expect(
      (await repositorio.buscarPropiedadesColocadorMovil('a', {} as never))
        .registros,
    ).toEqual([]);
    expect((await repositorio.buscarAsesores({} as never)).registros).toEqual(
      [],
    );
  });
});

describe('ConfiguracionesRepository - tipo de cambio persistido en Storage (HU-19, HU-29)', () => {
  const crearRepositorio = (
    storage: Parameters<typeof crearSupabaseFalso>[1],
    bucket: string | undefined = 'qa-config',
  ) => {
    const falso = crearSupabaseFalso(undefined, storage);
    const repositorio = new ConfiguracionesRepository(
      falso.supabaseService,
      crearConfigServicePrueba({
        'entorno.supabase.bucketConfiguraciones': bucket,
      }),
    );
    return { repositorio, ...falso };
  };

  it.each([
    ['Object not found'],
    ['The resource does not exist'],
    ['no such key'],
    [''],
  ])(
    'POSITIVO: si el archivo no existe (%s) crea la configuracion por defecto con tipo de cambio 7',
    async (mensaje) => {
      const { repositorio, almacenamiento } = crearRepositorio({
        download: async () => ({ data: null, error: { message: mensaje } }),
      });

      const configuracion = await repositorio.obtenerConfiguracionSistema();

      expect(configuracion.tipo_cambio_usd_bob).toBe(7);
      expect(almacenamiento.upload).toHaveBeenCalledWith(
        'configuraciones/sistema.json',
        expect.any(Buffer),
        {
          contentType: 'application/json',
          upsert: true,
        },
      );
    },
  );

  it('POSITIVO: si la descarga no devuelve contenido ni error tambien crea la configuracion por defecto', async () => {
    const { repositorio } = crearRepositorio({
      download: async () => ({ data: null, error: null }),
    });

    expect(
      (await repositorio.obtenerConfiguracionSistema()).tipo_cambio_usd_bob,
    ).toBe(7);
  });

  it('NEGATIVO: un error de Storage distinto de archivo inexistente se informa sin crear configuracion', async () => {
    const { repositorio, almacenamiento } = crearRepositorio({
      download: async () => ({
        data: null,
        error: { message: 'Permission denied' },
      }),
    });

    await esperarFalloApi(
      repositorio.obtenerConfiguracionSistema(),
      400,
      'No se pudo leer la configuracion del sistema',
    );
    expect(almacenamiento.upload).not.toHaveBeenCalled();
  });

  it('POSITIVO: lee un JSON valido y completa updated_at si falta', async () => {
    const { repositorio } = crearRepositorio({
      download: async () => ({
        data: new Blob([JSON.stringify({ tipo_cambio_usd_bob: 6.96 })]),
        error: null,
      }),
    });

    const configuracion = await repositorio.obtenerConfiguracionSistema();

    expect(configuracion.tipo_cambio_usd_bob).toBe(6.96);
    expect(Number.isNaN(Date.parse(configuracion.updated_at))).toBe(false);
  });

  it.each([
    ['JSON invalido', '{no-json', 'JSON'],
    [
      'tipo de cambio textual',
      JSON.stringify({ tipo_cambio_usd_bob: '6.96' }),
      'Formato de tipo de cambio invalido',
    ],
    [
      'tipo de cambio infinito',
      '{"tipo_cambio_usd_bob": 1e999}',
      'Formato de tipo de cambio invalido',
    ],
  ])(
    'NEGATIVO: rechaza un archivo con %s',
    async (_caso, contenido, detalle) => {
      const { repositorio } = crearRepositorio({
        download: async () => ({ data: new Blob([contenido]), error: null }),
      });

      const respuesta = await esperarFalloApi(
        repositorio.obtenerConfiguracionSistema(),
        400,
        'El archivo de configuracion del sistema no tiene un formato valido',
      );
      expect(JSON.stringify(respuesta)).toContain(detalle);
    },
  );

  it('NEGATIVO: un fallo inesperado no Error durante la lectura se informa como contenido invalido', async () => {
    const { repositorio } = crearRepositorio({
      download: async () => ({
        data: { text: async () => Promise.reject('fallo') },
        error: null,
      }),
    });

    const respuesta = await esperarFalloApi(
      repositorio.obtenerConfiguracionSistema(),
      400,
    );

    expect(respuesta).toMatchObject({ errores: 'Contenido invalido' });
  });

  it('NEGATIVO: un error al guardar y la falta de bucket configurado se rechazan con 400', async () => {
    const conErrorSubida = crearRepositorio({
      upload: async () => ({ data: null, error: { message: 'quota' } }),
    });
    const sinBucket = crearRepositorio({}, '');

    await esperarFalloApi(
      conErrorSubida.repositorio.guardarConfiguracionSistema({
        tipo_cambio_usd_bob: 7,
        updated_at: 'x',
      }),
      400,
      'No se pudo guardar la configuracion del sistema',
    );
    await esperarFalloApi(
      sinBucket.repositorio.obtenerConfiguracionSistema(),
      400,
      'No se encontro configurado el bucket de configuraciones',
    );
  });
});
