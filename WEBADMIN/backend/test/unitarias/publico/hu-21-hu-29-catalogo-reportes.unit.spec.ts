import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PublicoService } from '../../../src/modules/publico/publico.service';
import { ReportesService } from '../../../src/modules/reportes/reportes.service';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

type Mock = jest.Mock<(...argumentos: any[]) => any>;

const colocador = (nombre: string, cambios: Record<string, unknown> = {}) => ({
  nombre_usuario: nombre,
  url_foto_usuario: null,
  es_activo_usuario: true,
  deleted_at: null,
  rol: { nombre_rol: 'ASESOR' },
  empleado: {
    nombres_completo_empleado: 'ANA',
    apellidos_completo_empleado: 'PAZ',
    es_activo_empleado: true,
    deleted_at: null,
    telefono_empleado: '+59170000000',
    correo_electronico_empleado: 'a@q.t',
    sexo_empleado: '1',
  },
  ...cambios,
});

const propiedad = (codigo: string, cambios: Record<string, unknown> = {}) => ({
  id_propiedad: codigo,
  codigo_publico_propiedad: codigo,
  titulo_propiedad: codigo,
  precio_publicado_propiedad: 100,
  tipo_operacion_propiedad: 'venta',
  estado_propiedad: 'disponible',
  superficie_propiedad: 100,
  descripcion_propiedad: 'd',
  fecha_publicacion_propiedad: '2026-01-01',
  direccion: {
    departamento_direccion: 'LA PAZ',
    ciudad_direccion: 'La Paz',
    zona_direccion: 'Sur',
    calle_direccion: 'Calle',
    latitud_direccion: -16.5,
    longitud_direccion: -68.1,
  },
  detallepropiedad: {
    num_dormitorios: 3,
    num_banos: 2,
    num_ambientes: 5,
    tiene_piscina: true,
    tiene_garaje: true,
    tiene_jardin: true,
    tiene_terraza: true,
    tiene_amoblado: true,
    acepta_mascotas: true,
  },
  colocador: colocador('ASESOR1'),
  portada: { url_imagen: 'u', descripcion_imagen: 'p' },
  ...cambios,
});

describe('PublicoService - catalogo, filtros, mapa, perfiles y equipo (HU-21 a HU-29)', () => {
  let repositorio: Record<string, Mock>;
  let configuraciones: Record<string, Mock>;
  let servicio: PublicoService;

  beforeEach(() => {
    repositorio = Object.fromEntries(
      [
        'listarEquipoPublico',
        'listarPropiedadesPublicas',
        'obtenerPropiedadPublicaPorCodigo',
        'listarGaleriaPropiedad',
      ].map((m) => [m, jest.fn<(...a: any[]) => any>()]),
    ) as Record<string, Mock>;
    configuraciones = {
      obtenerConfiguracionSistema: jest.fn<(...a: any[]) => any>(),
    };
    configuraciones.obtenerConfiguracionSistema.mockResolvedValue({
      tipo_cambio_usd_bob: 6.96,
      updated_at: 'x',
    });
    servicio = new PublicoService(
      repositorio as never,
      configuraciones as never,
    );
  });

  it.each([
    [{ tipoOperacion: 'alquiler' }, []],
    [{ precioMin: 101 }, []],
    [{ precioMax: 99 }, []],
    [{ dormitoriosMin: 4 }, []],
    [{ banosMin: 3 }, []],
    [{ ambientesMin: 6 }, []],
    [{ superficieMin: 101 }, []],
    [{ departamento: 'oruro' }, []],
    [{ ciudad: 'cochabamba' }, []],
    [{ busqueda: 'no-coincide' }, []],
    [
      {
        tipoOperacion: 'venta',
        precioMin: 100,
        precioMax: 100,
        dormitoriosMin: 3,
        banosMin: 2,
        ambientesMin: 5,
        superficieMin: 100,
        departamento: ' la paz ',
        ciudad: 'paz',
        busqueda: ' sur ',
        tienePiscina: true,
        tieneGaraje: true,
        tieneJardin: true,
        tieneTerraza: true,
        tieneAmoblado: true,
        aceptaMascotas: true,
        soloConCoordenadas: true,
      },
      ['A'],
    ],
  ])(
    'LIMITE: el filtro %j produce %j sobre una propiedad en el borde de todos los criterios',
    async (consulta, esperado) => {
      repositorio.listarPropiedadesPublicas.mockResolvedValue([propiedad('A')]);

      const resultado = await servicio.listarPropiedades(consulta as never);

      expect(
        resultado.registros.map((r) => r.codigo_publico_propiedad),
      ).toEqual(esperado);
    },
  );

  it.each([
    ['tienePiscina'],
    ['tieneGaraje'],
    ['tieneJardin'],
    ['tieneTerraza'],
    ['tieneAmoblado'],
    ['aceptaMascotas'],
  ])(
    'NEGATIVO: el filtro %s excluye propiedades sin esa caracteristica o sin detalle',
    async (filtro) => {
      repositorio.listarPropiedadesPublicas.mockResolvedValue([
        propiedad('SIN', { detallepropiedad: null }),
      ]);

      expect(
        (await servicio.listarPropiedades({ [filtro]: true } as never))
          .registros,
      ).toEqual([]);
    },
  );

  it('POSITIVO: sin detalle ni direccion ni portada ni colocador valido la propiedad se excluye o se completa con nulos', async () => {
    repositorio.listarPropiedadesPublicas.mockResolvedValue([
      propiedad('B', {
        detallepropiedad: null,
        direccion: null,
        portada: null,
        superficie_propiedad: null,
      }),
      propiedad('C', { colocador: null }),
      propiedad('D', {
        colocador: colocador('X', { rol: { nombre_rol: 'BROKER' } }),
      }),
      propiedad('E', {
        colocador: colocador('X', { es_activo_usuario: false }),
      }),
      propiedad('F', { colocador: colocador('X', { deleted_at: 'x' }) }),
      propiedad('G', {
        colocador: colocador('X', { empleado: { es_activo_empleado: false } }),
      }),
      propiedad('H', {
        colocador: colocador('X', {
          empleado: { es_activo_empleado: true, deleted_at: 'x' },
        }),
      }),
      propiedad('I', { estado_propiedad: 'vendida' }),
    ]);

    const resultado = await servicio.listarPropiedades({
      dormitoriosMin: 0,
      banosMin: 0,
      ambientesMin: 0,
      superficieMin: 0,
    } as never);
    const sinBusqueda = await servicio.listarPropiedades({
      departamento: 'LA PAZ',
    } as never);

    expect(resultado.registros).toEqual([
      expect.objectContaining({
        codigo_publico_propiedad: 'B',
        departamento_direccion: null,
        ciudad_direccion: null,
        num_dormitorios: null,
        url_portada: null,
      }),
    ]);
    expect(sinBusqueda.registros).toEqual([]);
  });

  it('POSITIVO: el mapa limita a 200 resultados con coordenadas y usa cero si faltan datos de direccion', async () => {
    repositorio.listarPropiedadesPublicas.mockResolvedValue([
      propiedad('M1', {
        portada: null,
        direccion: {
          ...propiedad('x').direccion,
          zona_direccion: null,
          departamento_direccion: null,
        },
      }),
      propiedad('M2', {
        direccion: { ...propiedad('x').direccion, latitud_direccion: null },
      }),
    ]);

    const mapa = await servicio.listarPropiedadesMapa({} as never);

    expect(mapa.propiedades).toEqual([
      expect.objectContaining({
        codigo_publico_propiedad: 'M1',
        latitud_direccion: -16.5,
        url_portada: null,
        zona_direccion: null,
        departamento_direccion: null,
      }),
    ]);
    expect(mapa.tipo_cambio.valor).toBe(6.96);
  });

  it('POSITIVO: el detalle publico incluye galeria y datos de contacto; NEGATIVO: 404 si no es valida', async () => {
    repositorio.obtenerPropiedadPublicaPorCodigo.mockResolvedValueOnce(
      propiedad('VENTA-1'),
    );
    repositorio.listarGaleriaPropiedad.mockResolvedValue([{ url_imagen: 'g' }]);

    const detalle = await servicio.obtenerPropiedad('venta-1');
    repositorio.obtenerPropiedadPublicaPorCodigo.mockResolvedValueOnce(null);
    await esperarFalloApi(
      servicio.obtenerPropiedad('x'),
      404,
      'No se encontro la propiedad publica solicitada',
    );
    repositorio.obtenerPropiedadPublicaPorCodigo.mockResolvedValueOnce(
      propiedad('V', { estado_propiedad: 'reservada' }),
    );
    await esperarFalloApi(servicio.obtenerPropiedad('v'), 404);

    expect(
      repositorio.obtenerPropiedadPublicaPorCodigo,
    ).toHaveBeenNthCalledWith(1, 'VENTA-1');
    expect(detalle.propiedad).toMatchObject({
      galeria: [{ url_imagen: 'g' }],
      asesor_responsable: { telefono: '+59170000000', sexo_empleado: '1' },
    });
  });

  it('POSITIVO: el colocador sin empleado se presenta con valores por defecto', async () => {
    repositorio.listarPropiedadesPublicas.mockResolvedValue([]);
    repositorio.obtenerPropiedadPublicaPorCodigo.mockResolvedValue(
      propiedad('VENTA-2', {
        colocador: {
          ...colocador('Z'),
          empleado: { es_activo_empleado: true },
        },
      }),
    );
    repositorio.listarGaleriaPropiedad.mockResolvedValue([]);

    const detalle = await servicio.obtenerPropiedad('VENTA-2');

    expect(detalle.propiedad.asesor_responsable).toEqual({
      nombre_usuario: 'Z',
      nombre_completo: '',
      url_foto_usuario: null,
      correo_electronico: null,
      telefono: null,
      sexo_empleado: '0',
    });
  });

  it('POSITIVO: el perfil de asesor cuenta solo sus propiedades publicas; NEGATIVO: 404 para no asesores', async () => {
    const usuarios = [
      { ...colocador('ASESOR1'), empleado: { ...colocador('a').empleado } },
      { ...colocador('BROKER1'), rol: { nombre_rol: 'BROKER' } },
    ];
    repositorio.listarEquipoPublico.mockResolvedValue(usuarios);
    repositorio.listarPropiedadesPublicas.mockResolvedValue([
      propiedad('A'),
      propiedad('B', { colocador: colocador('OTRO') }),
      propiedad('C', { colocador: null }),
    ]);

    const perfil = await servicio.obtenerAsesor('asesor1');
    await esperarFalloApi(
      servicio.obtenerAsesor('BROKER1'),
      404,
      'No se encontro el asesor solicitado',
    );

    expect(perfil).toMatchObject({
      nombre_usuario: 'ASESOR1',
      total_propiedades_publicas: 1,
      ciudad_referencia: 'La Paz',
      telefono: '+59170000000',
    });
  });

  it('POSITIVO: un asesor sin propiedades ni datos de empleado muestra valores por defecto', async () => {
    repositorio.listarEquipoPublico.mockResolvedValue([
      {
        ...colocador('SOLO'),
        empleado: { es_activo_empleado: true, deleted_at: null },
      },
    ]);
    repositorio.listarPropiedadesPublicas.mockResolvedValue([]);

    const perfil = await servicio.obtenerAsesor('SOLO');

    expect(perfil).toMatchObject({
      correo_electronico: '',
      telefono: null,
      sexo_empleado: '0',
      ciudad_referencia: null,
      total_propiedades_publicas: 0,
      nombre_completo: '',
    });
  });

  it('POSITIVO: el inicio ordena gerencia BROKER antes de SECRETARIA, asesores alfabeticamente y excluye roles no publicos y empleados inactivos', async () => {
    repositorio.listarEquipoPublico.mockResolvedValue([
      { ...colocador('SEC'), rol: { nombre_rol: 'SECRETARIA' } },
      {
        ...colocador('ZOE'),
        empleado: {
          ...colocador('x').empleado,
          nombres_completo_empleado: 'ZOE',
        },
      },
      {
        ...colocador('BRO'),
        rol: { nombre_rol: 'BROKER' },
        empleado: undefined,
      },
      { ...colocador('ADM'), rol: { nombre_rol: 'ADMINISTRADOR' } },
      { ...colocador('SINROL'), rol: null },
      {
        ...colocador('ALF'),
        empleado: {
          ...colocador('x').empleado,
          nombres_completo_empleado: 'ALFA',
        },
      },
    ]);
    repositorio.listarPropiedadesPublicas.mockResolvedValue([
      propiedad('P1', { colocador: colocador('ALF') }),
      propiedad('P2', { colocador: colocador('ALF') }),
      propiedad('P3', { colocador: null }),
    ]);

    const inicio = await servicio.obtenerInicio();

    expect(inicio.gerencia.map((m) => m.nombre_usuario)).toEqual(['SEC']);
    expect(inicio.asesores.map((m) => m.nombre_usuario)).toEqual([
      'ALF',
      'ZOE',
    ]);
    expect(inicio.asesores[0]).toMatchObject({
      total_propiedades_publicas: 2,
      ciudad_referencia: 'La Paz',
    });
    expect(inicio.asesores[1]).toMatchObject({
      total_propiedades_publicas: 0,
      ciudad_referencia: null,
    });
  });

  it('POSITIVO: la gerencia con empleados activos queda ordenada BROKER, SECRETARIA', async () => {
    repositorio.listarEquipoPublico.mockResolvedValue([
      { ...colocador('SEC'), rol: { nombre_rol: 'SECRETARIA' } },
      { ...colocador('BRO'), rol: { nombre_rol: 'BROKER' } },
      {
        ...colocador('SEC2'),
        rol: { nombre_rol: 'SECRETARIA' },
        empleado: {
          ...colocador('x').empleado,
          sexo_empleado: undefined,
          telefono_empleado: undefined,
          correo_electronico_empleado: undefined,
        },
      },
    ]);
    repositorio.listarPropiedadesPublicas.mockResolvedValue([]);

    const inicio = await servicio.obtenerInicio();

    expect(inicio.gerencia.map((m) => [m.nombre_usuario, m.rol])).toEqual([
      ['BRO', 'BROKER'],
      ['SEC', 'SECRETARIA'],
      ['SEC2', 'SECRETARIA'],
    ]);
    expect(inicio.gerencia[2]).toMatchObject({
      sexo_empleado: '0',
      telefono: null,
      correo_electronico: '',
    });
  });
});

describe('ReportesService - reporte de ventas, comisiones y serie mensual (funcionalidad adicional)', () => {
  const pago = (
    monto: number,
    fecha: string | null,
    contrato: Record<string, unknown>,
    programada = '2026-01-01',
  ) => ({
    monto_pago: monto,
    fecha_realizada_pago: fecha,
    fecha_programada_pago: programada,
    contratooperacion: contrato,
  });

  const contrato = (id: string, cambios: Record<string, unknown> = {}) => ({
    id_contrato_operacion: id,
    tipo_operacion_contrato: 'venta',
    modalidad_pago_contrato: 'cuotas',
    estado_contrato: 'vigente',
    precio_cierre_contrato: '1000',
    cliente: [
      {
        ci_cliente: '1',
        nombres_completo_cliente: 'ANA',
        apellidos_completo_cliente: 'PAZ',
      },
    ],
    propiedad: [
      {
        id_propiedad: `prop-${id}`,
        codigo_publico_propiedad: `VENTA-${id}`,
        titulo_propiedad: 'Casa',
        estado_propiedad: 'vendida',
        porcentaje_captacion_propiedad: '5',
        porcentaje_colocacion_propiedad: 5,
        porcentaje_ganancia_empresa_propiedad: 20,
        captador: [
          {
            nombre_usuario: 'CAP',
            empleado: {
              nombres_completo_empleado: 'CARLA',
              apellidos_completo_empleado: null,
            },
          },
        ],
        colocador: { nombre_usuario: 'COL1', empleado: null },
      },
    ],
    ...cambios,
  });

  it('POSITIVO: acumula pagos por propiedad y mes, calcula comisiones, saldo, avance y omite contratos anulados o incompletos', async () => {
    const reportesRepository = {
      listarPagosPagadosParaVentas: jest.fn(async () => [
        pago(300, '2026-01-10', contrato('1')),
        pago(200.555, null, contrato('1'), '2026-02-01'),
        pago(
          1000,
          '2026-01-15',
          contrato('2', {
            precio_cierre_contrato: 0,
            cliente: null,
            propiedad: {
              ...contrato('2').propiedad[0],
              captador: null,
              colocador: null,
              codigo_catastral_propiedad: undefined,
            },
          }),
        ),
        pago(50, null, contrato('3'), null as never),
        pago(999, '2026-01-01', contrato('4', { estado_contrato: 'anulado' })),
        pago(999, '2026-01-01', null as never),
        pago(999, '2026-01-01', contrato('5', { propiedad: [] })),
        pago(
          'abc' as never,
          '2026-03-01',
          contrato('6', { precio_cierre_contrato: 'x' }),
        ),
      ]),
    };

    const reporte = await new ReportesService(
      reportesRepository as never,
    ).obtenerReporteVentas();

    expect(reporte.resumen).toMatchObject({
      total_pagado: 1550.56,
      pagos_pagados: 5,
      contratos_en_pago: 4,
      propiedades_en_pago: 4,
      comision_captacion_total: 77.53,
      ganancia_empresa_total: 310.11,
    });
    const casa1 = reporte.propiedades.find((p) => p.id_propiedad === 'prop-1');
    const casa2 = reporte.propiedades.find((p) => p.id_propiedad === 'prop-2');
    expect(casa1).toMatchObject({
      total_pagado_propiedad: 500.56,
      saldo_pendiente_estimado: 499.44,
      porcentaje_avance_pago: 50.06,
      ultima_fecha_pago: '2026-02-01',
      cliente: '1 - ANA - PAZ',
      captador: 'CARLA',
      colocador: 'COL1',
    });
    expect(casa2).toMatchObject({
      porcentaje_avance_pago: 0,
      saldo_pendiente_estimado: 0,
      cliente: 'Cliente no registrado',
      captador: 'Sin asesor asignado',
      codigo_catastral_propiedad: null,
    });
    expect(
      reporte.serie_mensual.map((m) => [
        m.periodo,
        m.etiqueta,
        m.total_pagado_mes,
        m.total_pagado_acumulado,
      ]),
    ).toEqual([
      ['2026-01', '01/2026', 1300, 1300],
      ['2026-02', '02/2026', 200.56, 1500.56],
      ['2026-03', '03/2026', 0, 1500.56],
    ]);
    expect(reporte.propiedades.map((p) => p.total_pagado_propiedad)).toEqual(
      [...reporte.propiedades.map((p) => p.total_pagado_propiedad)].sort(
        (a, b) => b - a,
      ),
    );
  });

  it('LIMITE: sin pagos el reporte devuelve totales en cero y serie vacia', async () => {
    const reporte = await new ReportesService({
      listarPagosPagadosParaVentas: jest.fn(async () => []),
    } as never).obtenerReporteVentas();

    expect(reporte.resumen).toMatchObject({
      total_pagado: 0,
      pagos_pagados: 0,
      saldo_pendiente_estimado: 0,
    });
    expect(reporte.serie_mensual).toEqual([]);
    expect(Number.isNaN(Date.parse(reporte.generado_en))).toBe(false);
  });
});
