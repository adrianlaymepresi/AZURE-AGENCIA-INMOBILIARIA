import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { DireccionesService } from '../../../src/modules/direcciones/direcciones.service';
import { crearPropiedadesServiceUnitario } from '../../soporte/unitarias-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

const CARACTERISTICAS = [
  'tiene_jardin',
  'tiene_piscina',
  'tiene_garaje',
  'tiene_garaje_techado',
  'tiene_ascensor',
  'tiene_balcon',
  'tiene_terraza',
  'tiene_sala_estar',
  'tiene_cocina_equipada',
  'tiene_lavanderia',
  'tiene_deposito',
  'tiene_escritorio',
  'tiene_parrillero',
  'tiene_gas_domiciliario',
  'tiene_agua_domiciliaria',
  'tiene_electricidad_domiciliaria',
  'tiene_internet',
  'tiene_amoblado',
  'acepta_mascotas',
];

const propiedadActual = {
  id_propiedad: 'p1',
  codigo_publico_propiedad: 'VENTA-1',
  codigo_catastral_propiedad: 'CAT-1',
  tipo_operacion_propiedad: 'venta',
  id_usuario_captador: 'a1',
  id_usuario_colocador: 'a2',
  fecha_captacion_propiedad: '2026-01-01',
  fecha_publicacion_propiedad: '2026-01-05',
  porcentaje_captacion_propiedad: 5,
  porcentaje_colocacion_propiedad: 5,
  porcentaje_ganancia_empresa_propiedad: 20,
  detallepropiedad: { piso_propiedad: '1', numero_unidad_propiedad: 'A' },
};

describe('PropiedadesService - reglas de alta, edicion y detalle (HU-10, HU-11)', () => {
  let contexto: ReturnType<typeof crearPropiedadesServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2026-11-24T15:00:00.000Z'),
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'],
    });
    contexto = crearPropiedadesServiceUnitario();
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadActual,
    );
    contexto.propiedadesRepository.generarCodigoPublico.mockResolvedValue(
      'ALQUILER-3',
    );
    contexto.propiedadesRepository.crear.mockResolvedValue({
      id_propiedad: 'nueva',
    });
    contexto.detallePropiedadRepository.obtenerPorIdPropiedad.mockResolvedValue(
      null,
    );
    contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion.mockResolvedValue(
      null,
    );
    contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId.mockResolvedValue(
      {
        es_activo_usuario: true,
        deleted_at: null,
        rol: { nombre_rol: 'ASESOR' },
      },
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('POSITIVO: crea con porcentajes por defecto (5/5/20), fecha de publicacion La Paz y opcionales nulos', async () => {
    await contexto.propiedadesService.crear({
      id_direccion: 'd',
      id_propietario: 'o',
      titulo_propiedad: '  Casa   Sur ',
      precio_publicado_propiedad: 1000,
      tipo_operacion_propiedad: 'alquiler',
      codigo_catastral_propiedad: '   ',
    });

    expect(contexto.propiedadesRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        codigo_publico_propiedad: 'ALQUILER-3',
        codigo_catastral_propiedad: null,
        titulo_propiedad: 'Casa Sur',
        descripcion_propiedad: null,
        superficie_propiedad: null,
        id_usuario_captador: null,
        id_usuario_colocador: null,
        fecha_captacion_propiedad: null,
        fecha_publicacion_propiedad: '2026-11-24',
        porcentaje_captacion_propiedad: 5,
        porcentaje_colocacion_propiedad: 5,
        porcentaje_ganancia_empresa_propiedad: 20,
      }),
    );
    expect(
      contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId,
    ).not.toHaveBeenCalled();
  });

  it('NEGATIVO: rechaza una fecha de captacion posterior a la publicacion de hoy', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.crear({
        id_direccion: 'd',
        id_propietario: 'o',
        titulo_propiedad: 'Casa',
        precio_publicado_propiedad: 1,
        tipo_operacion_propiedad: 'venta',
        fecha_captacion_propiedad: '2026-11-25',
      }),
      400,
      'La fecha de publicacion no puede ser anterior a la fecha de captacion',
    );
  });

  it.each([
    [
      {
        es_activo_usuario: false,
        deleted_at: null,
        rol: { nombre_rol: 'ASESOR' },
      },
      'El usuario responsable seleccionado no se encuentra activo',
    ],
    [
      {
        es_activo_usuario: true,
        deleted_at: '2026-01-01',
        rol: { nombre_rol: 'ASESOR' },
      },
      'El usuario responsable seleccionado no se encuentra activo',
    ],
    [
      { es_activo_usuario: true, deleted_at: null, rol: null },
      'Solo se pueden asignar usuarios con rol asesor en la propiedad',
    ],
  ])(
    'NEGATIVO: rechaza un responsable no valido %#',
    async (usuario, mensaje) => {
      contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId.mockResolvedValue(
        usuario,
      );

      await esperarFalloApi(
        contexto.propiedadesService.crear({
          id_direccion: 'd',
          id_propietario: 'o',
          titulo_propiedad: 'Casa',
          precio_publicado_propiedad: 1,
          tipo_operacion_propiedad: 'venta',
          id_usuario_colocador: 'x',
        }),
        400,
        mensaje,
      );
    },
  );

  it('POSITIVO: edita todos los campos, valida solo responsables cambiados, regenera codigo y valida unidad del detalle', async () => {
    await contexto.propiedadesService.actualizar('p1', {
      id_direccion: 'd2',
      id_propietario: 'o2',
      codigo_catastral_propiedad: ' cat-2 ',
      titulo_propiedad: ' Nuevo ',
      descripcion_propiedad: '',
      precio_publicado_propiedad: 2000,
      superficie_propiedad: 80,
      tipo_operacion_propiedad: 'alquiler',
      id_usuario_captador: 'a1',
      id_usuario_colocador: 'a9',
      fecha_captacion_propiedad: '2026-01-02',
      porcentaje_captacion_propiedad: 4,
      porcentaje_colocacion_propiedad: 4,
      porcentaje_ganancia_empresa_propiedad: 10,
    });

    expect(
      contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId,
    ).toHaveBeenCalledTimes(1);
    expect(
      contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId,
    ).toHaveBeenCalledWith('a9');
    expect(
      contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion,
    ).toHaveBeenCalledWith('CAT-2', '1', 'A', 'p1');
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        codigo_publico_propiedad: 'ALQUILER-3',
        codigo_catastral_propiedad: 'CAT-2',
        descripcion_propiedad: null,
        titulo_propiedad: 'Nuevo',
      }),
    );
  });

  it('POSITIVO: edita sin cambiar el tipo conservando codigo y sin detalle no valida unidad; responsables nulos permitidos', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
      ...propiedadActual,
      fecha_captacion_propiedad: null,
      fecha_publicacion_propiedad: null,
      detallepropiedad: null,
    });

    await contexto.propiedadesService.actualizar('p1', {
      tipo_operacion_propiedad: 'venta',
      id_usuario_captador: null as never,
      id_usuario_colocador: null as never,
      superficie_propiedad: undefined,
    });

    expect(
      contexto.propiedadesRepository.generarCodigoPublico,
    ).not.toHaveBeenCalled();
    expect(
      contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion,
    ).not.toHaveBeenCalled();
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenCalledWith(
      'p1',
      expect.objectContaining({
        codigo_publico_propiedad: 'VENTA-1',
        id_usuario_captador: null,
        id_usuario_colocador: null,
      }),
    );
  });

  it('NEGATIVO: rechaza al editar porcentajes que, combinados con los actuales, igualan empresa y asesores', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.actualizar('p1', {
        porcentaje_ganancia_empresa_propiedad: 10,
      }),
      400,
      'El porcentaje de la empresa debe ser mayor a la suma de captacion y colocacion',
    );
  });

  it('NEGATIVO: rechaza al editar una unidad interna duplicada informando el codigo publico existente', async () => {
    contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion.mockResolvedValue(
      { codigo_publico_propiedad: 'VENTA-77' },
    );

    const respuesta = await esperarFalloApi(
      contexto.propiedadesService.actualizar('p1', {}),
      409,
    );

    expect(JSON.stringify(respuesta)).toContain(
      'Ya existe la propiedad VENTA-77 con esa ubicacion interna',
    );
  });

  it('POSITIVO: crea detalle con todas las caracteristicas en false por defecto y sin catastral no valida unidad', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
      ...propiedadActual,
      codigo_catastral_propiedad: null,
    });

    await contexto.propiedadesService.crearDetalle('p1', {
      num_dormitorios: 1,
      num_banos: 1,
      num_ambientes: 1,
      capacidad_estacionamiento: 0,
      piso_propiedad: '2',
    });

    const datos = contexto.detallePropiedadRepository.crear.mock
      .calls[0][0] as Record<string, unknown>;
    expect(CARACTERISTICAS.every((campo) => datos[campo] === false)).toBe(true);
    expect(datos).toMatchObject({
      num_pisos: null,
      superficie_construida: null,
      antiguedad_anios: null,
      estado_construccion: null,
      numero_unidad_propiedad: null,
      piso_propiedad: '2',
    });
    expect(
      contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion,
    ).not.toHaveBeenCalled();
  });

  it('POSITIVO: crea detalle con todas las caracteristicas verdaderas y sin piso ni unidad no valida duplicidad', async () => {
    const caracteristicas = Object.fromEntries(
      CARACTERISTICAS.map((campo) => [campo, true]),
    );

    await contexto.propiedadesService.crearDetalle('p1', {
      num_dormitorios: 2,
      num_banos: 1,
      num_ambientes: 4,
      capacidad_estacionamiento: 1,
      num_pisos: 2,
      superficie_construida: 90,
      antiguedad_anios: 3,
      estado_construccion: 'nuevo',
      ...caracteristicas,
    });

    const datos = contexto.detallePropiedadRepository.crear.mock
      .calls[0][0] as Record<string, unknown>;
    expect(CARACTERISTICAS.every((campo) => datos[campo] === true)).toBe(true);
    expect(
      contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion,
    ).not.toHaveBeenCalled();
  });

  it('POSITIVO: actualiza cada campo del detalle enviado, incluso valores nulos, y valida dormitorios con valores actuales', async () => {
    contexto.detallePropiedadRepository.obtenerPorIdPropiedad.mockResolvedValue(
      {
        num_dormitorios: 2,
        num_ambientes: 3,
        piso_propiedad: '1',
        numero_unidad_propiedad: 'A',
      },
    );
    const caracteristicas = Object.fromEntries(
      CARACTERISTICAS.map((campo) => [campo, true]),
    );

    await contexto.propiedadesService.actualizarDetalle('p1', {
      num_dormitorios: 3,
      num_banos: 2,
      num_ambientes: 3,
      num_pisos: undefined,
      piso_propiedad: '',
      numero_unidad_propiedad: ' b ',
      capacidad_estacionamiento: 2,
      superficie_construida: undefined,
      antiguedad_anios: undefined,
      estado_construccion: undefined,
      ...caracteristicas,
    } as never);
    await contexto.propiedadesService.actualizarDetalle('p1', {});

    const primera = contexto.detallePropiedadRepository.actualizarPorIdPropiedad
      .mock.calls[0][1] as Record<string, unknown>;
    expect(primera).toMatchObject({
      num_dormitorios: 3,
      piso_propiedad: null,
      numero_unidad_propiedad: 'B',
      capacidad_estacionamiento: 2,
      tiene_piscina: true,
      acepta_mascotas: true,
    });
    expect(
      Object.keys(
        contexto.detallePropiedadRepository.actualizarPorIdPropiedad.mock
          .calls[1][1] as object,
      ),
    ).toEqual(['updated_at']);
  });

  it('NEGATIVO: no actualiza un detalle inexistente ni deja dormitorios mayores a ambientes actuales', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.actualizarDetalle('p1', {}),
      404,
      'No se encontro el detalle de la propiedad solicitada',
    );

    contexto.detallePropiedadRepository.obtenerPorIdPropiedad.mockResolvedValue(
      { num_dormitorios: 2, num_ambientes: 3 },
    );
    await esperarFalloApi(
      contexto.propiedadesService.actualizarDetalle('p1', {
        num_dormitorios: 4,
      }),
      400,
    );
  });

  it('POSITIVO: lista web, lista movil del asesor, busca copias con texto normalizado y obtiene por id', async () => {
    contexto.propiedadesRepository.listarPropiedades.mockResolvedValue({
      registros: [],
    });
    contexto.propiedadesRepository.listarPropiedadesMovil.mockResolvedValue({
      registros: [],
    });
    contexto.propiedadesRepository.buscarParaCopiar.mockResolvedValue([]);

    await contexto.propiedadesService.listar({});
    await contexto.propiedadesService.listarMovil({ sub: 'a1' } as never, {});
    await contexto.propiedadesService.buscarParaCopiar({
      codigo: '  VENTA   1 ',
    });
    await contexto.propiedadesService.obtenerPorId('p1');

    expect(
      contexto.propiedadesRepository.listarPropiedadesMovil,
    ).toHaveBeenCalledWith('a1', {});
    expect(
      contexto.propiedadesRepository.buscarParaCopiar,
    ).toHaveBeenCalledWith('VENTA 1');
  });
});

describe('DireccionesService - coordenadas, duplicidad textual y mapa (HU-09)', () => {
  type Mock = jest.Mock<(...argumentos: any[]) => any>;
  let repositorio: Record<string, Mock>;
  let mapa: Record<string, Mock>;
  let servicio: DireccionesService;

  beforeEach(() => {
    repositorio = Object.fromEntries(
      [
        'listarDirecciones',
        'obtenerPorId',
        'crear',
        'actualizar',
        'buscarPorCoordenadas',
        'buscarDireccionSimilar',
        'listarReferenciasMapa',
      ].map((m) => [m, jest.fn<(...a: any[]) => any>()]),
    ) as Record<string, Mock>;
    mapa = {
      buscarPorTexto: jest.fn<(...a: any[]) => any>(),
      buscarPorCoordenadas: jest.fn<(...a: any[]) => any>(),
    };
    repositorio.obtenerPorId.mockResolvedValue({
      departamento_direccion: 'LA PAZ',
      ciudad_direccion: 'La Paz',
      zona_direccion: 'Centro',
      calle_direccion: 'Calle 1',
      latitud_direccion: -16.5,
      longitud_direccion: -68.1,
    });
    repositorio.buscarPorCoordenadas.mockResolvedValue(null);
    repositorio.buscarDireccionSimilar.mockResolvedValue(null);
    repositorio.actualizar.mockImplementation(
      async (_id: unknown, datos: unknown) => datos,
    );
    servicio = new DireccionesService(repositorio as never, mapa as never);
  });

  it('POSITIVO: al actualizar solo la latitud conserva la longitud actual, valida coordenadas excluyendo la propia direccion', async () => {
    const respuesta = await servicio.actualizar('d1', {
      latitud_direccion: -16.123456789,
    });

    expect(repositorio.buscarPorCoordenadas).toHaveBeenCalledWith(
      -16.12345679,
      -68.1,
      'd1',
    );
    expect(respuesta.datos).toMatchObject({ latitud_direccion: -16.12345679 });
    expect(respuesta.datos).not.toHaveProperty('longitud_direccion');
  });

  it('POSITIVO: actualiza textos sin coordenadas, convierte zona vacia en null y valida similitud con datos combinados', async () => {
    const respuesta = await servicio.actualizar('d1', {
      departamento_direccion: 'ORURO',
      ciudad_direccion: 'Oruro',
      zona_direccion: '  ',
      calle_direccion: 'Bolivar',
      longitud_direccion: -67,
    });
    await servicio.actualizar('d1', {});

    expect(repositorio.buscarDireccionSimilar).toHaveBeenNthCalledWith(
      1,
      'ORURO',
      'Oruro',
      null,
      'Bolivar',
      'd1',
    );
    expect(repositorio.buscarDireccionSimilar).toHaveBeenNthCalledWith(
      2,
      'LA PAZ',
      'La Paz',
      'Centro',
      'Calle 1',
      'd1',
    );
    expect(respuesta.datos).toMatchObject({
      departamento_direccion: 'ORURO',
      zona_direccion: null,
      longitud_direccion: -67,
    });
  });

  it('NEGATIVO: rechaza al actualizar una direccion textual identica a otra y no persiste', async () => {
    repositorio.buscarDireccionSimilar.mockResolvedValue({
      id_direccion: 'otra',
    });

    await esperarFalloApi(
      servicio.actualizar('d1', { calle_direccion: 'Calle 2' }),
      409,
      'Ya existe una direccion registrada con esos mismos datos',
    );
    expect(repositorio.actualizar).not.toHaveBeenCalled();
  });

  it('POSITIVO: crea sin zona y delega busquedas de mapa y referencias', async () => {
    repositorio.crear.mockImplementation(async (datos: unknown) => datos);
    mapa.buscarPorTexto.mockResolvedValue([{ calle_direccion: 'A' }]);
    mapa.buscarPorCoordenadas.mockResolvedValue({ calle_direccion: 'B' });
    repositorio.listarReferenciasMapa.mockResolvedValue([]);
    repositorio.listarDirecciones.mockResolvedValue({ registros: [] });

    const creada = await servicio.crear({
      departamento_direccion: 'BENI',
      ciudad_direccion: 'Trinidad',
      calle_direccion: 'Calle 6',
      latitud_direccion: -14.8,
      longitud_direccion: -64.9,
    });
    const texto = await servicio.buscarEnMapa({ texto: 'Trinidad' });
    const reversa = await servicio.buscarPorCoordenadas({
      latitud_direccion: 1,
      longitud_direccion: 2,
    });
    await servicio.listarReferenciasMapa({ excluirIdDireccion: 'd1' });
    await servicio.listar({});

    expect(creada.datos).toMatchObject({ zona_direccion: null });
    expect(texto).toEqual({ resultados: [{ calle_direccion: 'A' }] });
    expect(reversa).toEqual({ resultado: { calle_direccion: 'B' } });
    expect(repositorio.listarReferenciasMapa).toHaveBeenCalledWith('d1');
  });
});
