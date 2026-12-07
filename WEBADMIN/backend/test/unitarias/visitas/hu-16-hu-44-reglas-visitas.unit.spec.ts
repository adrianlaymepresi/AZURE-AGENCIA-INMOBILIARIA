import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { crearVisitasServiceUnitario } from '../../soporte/unitarias-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

const AHORA = new Date('2027-03-10T14:00:00.000Z');
const MINUTO = 60 * 1000;
const ASESOR = {
  sub: 'asesor-1',
  id_usuario: 'asesor-1',
  nombre_rol: 'ASESOR',
} as never;

const asesorActivo = {
  id_usuario: 'asesor-1',
  es_activo_usuario: true,
  deleted_at: null,
  rol: { nombre_rol: 'ASESOR' },
};
const propiedadDisponible = {
  id_propiedad: 'prop-1',
  es_activo_propiedad: true,
  estado_propiedad: 'disponible',
  id_usuario_captador: 'asesor-1',
  id_usuario_colocador: 'asesor-1',
};

function visita(sobrescritura: Record<string, unknown> = {}) {
  const inicio = new Date(AHORA.getTime() + 2 * 24 * 60 * MINUTO);
  return {
    id_cita: 'cita-1',
    id_propiedad: 'prop-1',
    id_cliente: 'cliente-1',
    id_usuario_asesor: 'asesor-1',
    fecha_inicio_cita: inicio.toISOString(),
    fecha_fin_cita: new Date(inicio.getTime() + 60 * MINUTO).toISOString(),
    duracion_minutos_cita: 60,
    estado_cita: 'pendiente',
    es_activo_cita: true,
    lugar_encuentro_cita: 'Lugar original',
    nota_cita: 'Nota original',
    recordatorio_minutos_cita: 30,
    propiedad: {
      id_usuario_colocador: 'asesor-1',
      direccion: { latitud_direccion: -16.5, longitud_direccion: -68.13 },
    },
    ...sobrescritura,
  };
}

function visitaQueIniciaEn(
  minutos: number,
  duracion = 60,
  sobrescritura: Record<string, unknown> = {},
) {
  const inicio = AHORA.getTime() + minutos * MINUTO;
  return visita({
    fecha_inicio_cita: new Date(inicio).toISOString(),
    fecha_fin_cita: new Date(inicio + duracion * MINUTO).toISOString(),
    duracion_minutos_cita: duracion,
    estado_cita: 'confirmada',
    ...sobrescritura,
  });
}

describe('VisitasService - reglas de negocio de agenda web y movil con reloj controlado', () => {
  let contexto: ReturnType<typeof crearVisitasServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers({
      now: AHORA,
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'],
    });
    contexto = crearVisitasServiceUnitario();
    const { visitasRepository, propiedadesRepository, clientesRepository } =
      contexto;
    visitasRepository.obtenerAsesorPorId.mockResolvedValue(asesorActivo);
    visitasRepository.buscarCrucesActivos.mockResolvedValue([]);
    visitasRepository.crear.mockResolvedValue({ id_cita: 'cita-nueva' });
    visitasRepository.obtenerCompletaPorId.mockResolvedValue(visita());
    visitasRepository.listarConfirmadasVencidasAsesorColocadorAntesDe.mockResolvedValue(
      [],
    );
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponible,
    );
    clientesRepository.obtenerPorId.mockResolvedValue({
      es_activo_cliente: true,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('HU-20 listado web con busquedas', () => {
    it.each([
      ['asesor_ci', 'buscarIdsAsesores', 'ci', 'idsUsuarioAsesor'],
      ['asesor_nombre', 'buscarIdsAsesores', 'nombre', 'idsUsuarioAsesor'],
      ['cliente_ci', 'buscarIdsClientes', 'ci', 'idsCliente'],
      ['cliente_nombre', 'buscarIdsClientes', 'nombre', 'idsCliente'],
      ['propiedad_titulo', 'buscarIdsPropiedades', 'titulo', 'idsPropiedad'],
      ['propiedad_codigo', 'buscarIdsPropiedades', 'codigo', 'idsPropiedad'],
    ])(
      'POSITIVO: la busqueda por %s filtra por los ids encontrados',
      async (campo, metodo, tipo, filtro) => {
        const repo = contexto.visitasRepository as Record<string, jest.Mock>;
        repo[metodo].mockResolvedValue(['id-1']);
        repo.listarVisitas.mockResolvedValue({ registros: [] });

        await contexto.visitasService.listar({
          busqueda: '  texto  ',
          campoBusqueda: campo,
        });

        expect(repo[metodo]).toHaveBeenCalledWith('texto', tipo);
        expect(repo.listarVisitas).toHaveBeenCalledWith(expect.anything(), {
          [filtro]: ['id-1'],
        });
      },
    );

    it.each([
      ['asesor_ci'],
      ['asesor_nombre'],
      ['cliente_ci'],
      ['cliente_nombre'],
      ['propiedad_titulo'],
      ['propiedad_codigo'],
    ])(
      'NEGATIVO: sin coincidencias para %s responde paginacion vacia sin consultar visitas',
      async (campo) => {
        const repo = contexto.visitasRepository as Record<string, jest.Mock>;
        repo.buscarIdsAsesores.mockResolvedValue([]);
        repo.buscarIdsClientes.mockResolvedValue([]);
        repo.buscarIdsPropiedades.mockResolvedValue([]);

        const resultado = await contexto.visitasService.listar({
          busqueda: 'x',
          campoBusqueda: campo,
          pagina: 2,
          limite: 5,
        });

        expect(resultado).toEqual({
          registros: [],
          paginacion: {
            pagina: 2,
            limite: 5,
            total: 0,
            totalPaginas: 1,
            tieneAnterior: true,
            tieneSiguiente: false,
          },
        });
        expect(repo.listarVisitas).not.toHaveBeenCalled();
      },
    );

    it('POSITIVO: por defecto busca por fecha y convierte el dia de La Paz al rango UTC', async () => {
      contexto.visitasRepository.listarVisitas.mockResolvedValue({
        registros: [],
      });

      await contexto.visitasService.listar({ busqueda: '2027-03-15' });
      await contexto.visitasService.listar({});

      expect(contexto.visitasRepository.listarVisitas).toHaveBeenNthCalledWith(
        1,
        expect.anything(),
        {
          fechaInicioDesde: '2027-03-15T04:00:00.000Z',
          fechaInicioHasta: '2027-03-16T03:59:00.000Z',
        },
      );
      expect(contexto.visitasRepository.listarVisitas).toHaveBeenNthCalledWith(
        2,
        {},
        {},
      );
    });
  });

  describe('HU-18 dashboard y ayuda operativa', () => {
    it('POSITIVO: el resumen usa la fecha operativa de Bolivia', async () => {
      contexto.visitasRepository.listarVisitasDashboardDia.mockResolvedValue([
        { id_cita: 'a' },
      ]);
      contexto.visitasRepository.listarConfirmadasVencidasAntesDe.mockResolvedValue(
        [],
      );

      const resumen = await contexto.visitasService.obtenerResumenDashboard();

      expect(resumen).toEqual({
        fecha_operativa: '2027-03-10',
        visitas_hoy: [{ id_cita: 'a' }],
        citas_confirmadas_vencidas: [],
      });
      expect(
        contexto.visitasRepository.listarVisitasDashboardDia,
      ).toHaveBeenCalledWith(
        '2027-03-10T04:00:00.000Z',
        '2027-03-11T03:59:00.000Z',
      );
    });

    it('LIMITE: la ayuda operativa sin citas vencidas no actualiza nada', async () => {
      contexto.visitasRepository.listarConfirmadasVencidasAntesDe.mockResolvedValue(
        [],
      );

      expect(
        await contexto.visitasService.marcarConfirmadasVencidasComoNoAsistioAsesor(),
      ).toEqual({
        total_citas_actualizadas: 0,
        id_citas_actualizadas: [],
      });
      expect(
        contexto.visitasRepository.marcarNoAsistioAsesorMasivo,
      ).not.toHaveBeenCalled();
    });

    it('POSITIVO: la ayuda operativa marca las confirmadas vencidas y devuelve los ids actualizados', async () => {
      contexto.visitasRepository.listarConfirmadasVencidasAntesDe.mockResolvedValue(
        [{ id_cita: 'v1' }, { id_cita: 'v2' }],
      );
      contexto.visitasRepository.marcarNoAsistioAsesorMasivo.mockResolvedValue([
        'v1',
      ]);

      const resultado =
        await contexto.visitasService.marcarConfirmadasVencidasComoNoAsistioAsesor();

      expect(resultado).toEqual({
        total_citas_actualizadas: 1,
        id_citas_actualizadas: ['v1'],
      });
      expect(
        contexto.visitasRepository.marcarNoAsistioAsesorMasivo,
      ).toHaveBeenCalledWith(
        ['v1', 'v2'],
        AHORA.toISOString(),
        expect.stringContaining('ayuda operativa'),
      );
    });
  });

  describe('HU-37 HU-38 HU-39 agenda movil', () => {
    it('POSITIVO: al consultar hoy cierra automaticamente confirmadas cuya ventana vencio hace mas de 30 minutos', async () => {
      contexto.visitasRepository.listarConfirmadasVencidasAsesorColocadorAntesDe.mockResolvedValue(
        [{ id_cita: 'vencida' }],
      );
      contexto.visitasRepository.listarVisitasHoyAsesorColocador.mockResolvedValue(
        [],
      );

      await contexto.visitasService.listarVisitasHoyAsesorMovil(ASESOR);

      expect(
        contexto.visitasRepository
          .listarConfirmadasVencidasAsesorColocadorAntesDe,
      ).toHaveBeenCalledWith(
        'asesor-1',
        new Date(AHORA.getTime() - 30 * MINUTO).toISOString(),
      );
      expect(
        contexto.visitasRepository.marcarNoAsistioAsesorMasivo,
      ).toHaveBeenCalledWith(
        ['vencida'],
        AHORA.toISOString(),
        expect.stringContaining('automaticamente'),
      );
    });

    it('POSITIVO: el listado movil filtra por propiedad y cliente, trata citas sin cliente como anonimas y pagina de 5 en 5', async () => {
      contexto.visitasRepository.listarVisitasAsesorColocador.mockResolvedValue(
        [
          {
            id_cita: 'a',
            propiedad: {
              codigo_publico_propiedad: 'VENTA-1',
              titulo_propiedad: 'Casa',
            },
            cliente: {
              ci_cliente: '123',
              nombres_completo_cliente: 'ANA',
              apellidos_completo_cliente: 'PAZ',
            },
          },
          {
            id_cita: 'b',
            propiedad: {
              codigo_publico_propiedad: 'VENTA-2',
              codigo_catastral_propiedad: 'CAT',
              titulo_propiedad: 'Depto',
            },
            cliente: null,
          },
          { id_cita: 'c', propiedad: null, cliente: null },
        ],
      );

      const anonimos = await contexto.visitasService.listarVisitasMovil(
        ASESOR,
        {
          busqueda_cliente: 'anonimo',
          fecha_cita: '2027-03-12',
          estado_cita: 'pendiente',
        },
      );
      const porPropiedad = await contexto.visitasService.listarVisitasMovil(
        ASESOR,
        {
          busqueda_propiedad: 'venta-1',
          busqueda_cliente: 'ana',
          pagina: 1,
          limite: 20,
        },
      );
      const todos = await contexto.visitasService.listarVisitasMovil(
        ASESOR,
        {},
      );

      expect(
        anonimos.registros.map((v: { id_cita: string }) => v.id_cita),
      ).toEqual(['b', 'c']);
      expect(
        porPropiedad.registros.map((v: { id_cita: string }) => v.id_cita),
      ).toEqual(['a']);
      expect(todos.paginacion.limite).toBe(5);
      expect(
        contexto.visitasRepository.listarVisitasAsesorColocador,
      ).toHaveBeenNthCalledWith(1, 'asesor-1', {
        fechaInicioDesde: '2027-03-12T04:00:00.000Z',
        fechaInicioHasta: '2027-03-13T03:59:00.000Z',
        estadoCita: 'pendiente',
      });
    });

    it('POSITIVO: obtiene una visita propia y NEGATIVO: rechaza una visita de otro colocador', async () => {
      expect(
        await contexto.visitasService.obtenerVisitaMovilPorId(ASESOR, 'cita-1'),
      ).toMatchObject({ id_cita: 'cita-1' });

      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
        visita({ propiedad: { id_usuario_colocador: 'otro' } }),
      );
      await esperarFalloApi(
        contexto.visitasService.obtenerVisitaMovilPorId(ASESOR, 'cita-1'),
        400,
        'La cita seleccionada no pertenece a tu agenda movil',
      );
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
        visita({ propiedad: null }),
      );
      await esperarFalloApi(
        contexto.visitasService.obtenerVisitaMovilPorId(ASESOR, 'cita-1'),
        400,
      );
    });

    it('NEGATIVO: el calendario rechaza una fecha final anterior a la inicial', async () => {
      await esperarFalloApi(
        contexto.visitasService.listarCalendarioMovil(ASESOR, {
          fecha_desde: '2027-03-10',
          fecha_hasta: '2027-03-09',
        }),
        400,
        'El rango del calendario no es valido',
      );
    });

    it('POSITIVO: busca clientes y propiedades moviles validando primero al asesor', async () => {
      contexto.visitasRepository.buscarClientes.mockResolvedValue({
        registros: [],
      });
      contexto.visitasRepository.buscarPropiedadesColocadorMovil.mockResolvedValue(
        { registros: ['p'] },
      );

      await contexto.visitasService.buscarClientesMovil({});
      const propiedades = await contexto.visitasService.buscarPropiedadesMovil(
        ASESOR,
        {},
      );

      expect(propiedades).toEqual({ registros: ['p'] });
      expect(
        contexto.visitasRepository.obtenerAsesorPorId,
      ).toHaveBeenCalledWith('asesor-1');
    });

    it('POSITIVO: la disponibilidad movil sin propiedad consulta solo la agenda del asesor; NEGATIVO: fecha pasada', async () => {
      contexto.visitasRepository.buscarDisponibilidadDia.mockResolvedValue([
        { id_cita: 'x' },
      ]);

      const disponibilidad =
        await contexto.visitasService.consultarDisponibilidadMovil(ASESOR, {
          fecha_cita: '2027-03-10',
        });
      await esperarFalloApi(
        contexto.visitasService.consultarDisponibilidadMovil(ASESOR, {
          fecha_cita: '2027-03-09',
          id_propiedad: 'prop-1',
        }),
        400,
        'La fecha de la cita no puede estar en el pasado',
      );

      expect(disponibilidad).toEqual({
        fecha_cita: '2027-03-10',
        bloques_ocupados: [{ id_cita: 'x' }],
      });
      expect(
        contexto.visitasRepository.buscarDisponibilidadDia,
      ).toHaveBeenCalledWith(
        undefined,
        'asesor-1',
        '2027-03-10T04:00:00.000Z',
        '2027-03-11T03:59:00.000Z',
        undefined,
      );
    });
  });

  describe('HU-16 programacion web', () => {
    const base = {
      id_propiedad: 'prop-1',
      id_usuario_asesor: 'asesor-1',
      fecha_cita: '2027-03-12',
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
    } as const;

    it('POSITIVO: crea una cita pendiente con recordatorio por defecto y textos normalizados', async () => {
      await contexto.visitasService.crear({
        ...base,
        lugar_encuentro_cita: '  Puerta   2 ',
        nota_cita: '   ',
      });

      expect(contexto.visitasRepository.crear).toHaveBeenCalledWith(
        expect.objectContaining({
          id_cliente: null,
          estado_cita: 'pendiente',
          fecha_inicio_cita: '2027-03-12T14:00:00.000Z',
          fecha_fin_cita: '2027-03-12T17:00:00.000Z',
          lugar_encuentro_cita: 'Puerta 2',
          nota_cita: null,
          recordatorio_minutos_cita: 30,
        }),
      );
    });

    it.each([
      [
        { es_activo_cliente: false },
        'El cliente seleccionado no se encuentra activo',
      ],
    ])('NEGATIVO: rechaza un cliente inactivo', async (cliente, mensaje) => {
      contexto.clientesRepository.obtenerPorId.mockResolvedValue(cliente);

      await esperarFalloApi(
        contexto.visitasService.crear({ ...base, id_cliente: 'cliente-1' }),
        400,
        mensaje,
      );
      expect(contexto.visitasRepository.crear).not.toHaveBeenCalled();
    });

    it.each([
      [
        { ...asesorActivo, es_activo_usuario: false },
        'El usuario asesor seleccionado no se encuentra activo',
      ],
      [
        { ...asesorActivo, deleted_at: '2027-01-01' },
        'El usuario asesor seleccionado no se encuentra activo',
      ],
      [
        { ...asesorActivo, rol: { nombre_rol: 'SECRETARIA' } },
        'El usuario seleccionado no pertenece al rol asesor',
      ],
      [
        { ...asesorActivo, rol: null },
        'El usuario seleccionado no pertenece al rol asesor',
      ],
    ])('NEGATIVO: rechaza asesor no valido %#', async (asesor, mensaje) => {
      contexto.visitasRepository.obtenerAsesorPorId.mockResolvedValue(asesor);

      await esperarFalloApi(contexto.visitasService.crear(base), 400, mensaje);
    });

    it.each([
      [
        { ...propiedadDisponible, es_activo_propiedad: false },
        'La propiedad seleccionada no se encuentra activa',
      ],
      [
        { ...propiedadDisponible, estado_propiedad: 'reservada' },
        'La propiedad seleccionada no esta disponible para nuevas visitas',
      ],
      [
        {
          ...propiedadDisponible,
          id_usuario_captador: 'otro',
          id_usuario_colocador: 'otro',
        },
        'La propiedad seleccionada no esta vinculada al asesor elegido',
      ],
    ])(
      'NEGATIVO: rechaza propiedad no asignable %#',
      async (propiedad, mensaje) => {
        contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
          propiedad,
        );

        await esperarFalloApi(
          contexto.visitasService.crear(base),
          400,
          mensaje,
        );
      },
    );

    it('POSITIVO: acepta una propiedad donde el asesor solo es colocador', async () => {
      contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
        ...propiedadDisponible,
        id_usuario_captador: 'otro',
      });

      await contexto.visitasService.crear({
        ...base,
        estado_cita: 'confirmada',
      });

      expect(contexto.visitasRepository.crear).toHaveBeenCalledWith(
        expect.objectContaining({ estado_cita: 'confirmada' }),
      );
    });

    it.each([
      ['10:15', 180, 'La hora de inicio debe usar bloques de media hora'],
      ['05:30', 180, 'La cita debe quedar dentro del horario permitido'],
      ['19:30', 180, 'La cita debe quedar dentro del horario permitido'],
    ])(
      'LIMITE: rechaza inicio %s con duracion %d',
      async (hora, duracion, mensaje) => {
        await esperarFalloApi(
          contexto.visitasService.crear({
            ...base,
            hora_inicio_cita: hora,
            duracion_minutos_cita: duracion as 180,
          }),
          400,
          mensaje,
        );
      },
    );

    it('LIMITE: acepta inicio exacto a las 06:00', async () => {
      await contexto.visitasService.crear({
        ...base,
        hora_inicio_cita: '06:00',
      });

      expect(contexto.visitasRepository.crear).toHaveBeenCalled();
    });

    it('LIMITE: rechaza 23 horas y 59 minutos de anticipacion y acepta exactamente 24 horas', async () => {
      await esperarFalloApi(
        contexto.visitasService.crear({
          ...base,
          fecha_cita: '2027-03-11',
          hora_inicio_cita: '09:30',
        }),
        400,
        'La cita debe programarse con al menos 24 horas de anticipacion',
      );

      await contexto.visitasService.crear({
        ...base,
        fecha_cita: '2027-03-11',
        hora_inicio_cita: '10:00',
      });
      expect(contexto.visitasRepository.crear).toHaveBeenCalledTimes(1);
    });

    it('NEGATIVO: informa cruce de propiedad y de asesor por separado con horario en hora de La Paz', async () => {
      contexto.visitasRepository.buscarCrucesActivos.mockResolvedValue([
        {
          id_propiedad: 'prop-1',
          id_usuario_asesor: 'otro',
          fecha_inicio_cita: '2027-03-12T15:00:00.000Z',
          fecha_fin_cita: '2027-03-12T16:00:00.000Z',
        },
        {
          id_propiedad: 'otra',
          id_usuario_asesor: 'asesor-1',
          fecha_inicio_cita: '2027-03-12T13:00:00.000Z',
          fecha_fin_cita: '2027-03-12T15:00:00.000Z',
        },
      ]);

      const respuesta = await esperarFalloApi(
        contexto.visitasService.crear(base),
        409,
        'Ya existe una cita programada en ese horario',
      );

      expect(respuesta).toMatchObject({
        errores: [
          {
            campo: 'id_propiedad',
            mensajes: [
              'La propiedad ya tiene una cita activa en ese horario (2027-03-12 11:00 - 12:00)',
            ],
          },
          {
            campo: 'id_usuario_asesor',
            mensajes: [
              'El asesor ya tiene una cita activa en ese horario (2027-03-12 09:00 - 11:00)',
            ],
          },
        ],
      });
    });

    it('POSITIVO: consulta disponibilidad web con propiedad, opciones de asesores, clientes y propiedades', async () => {
      contexto.visitasRepository.buscarDisponibilidadDia.mockResolvedValue([]);
      contexto.visitasRepository.buscarAsesores.mockResolvedValue({
        registros: [],
      });
      contexto.visitasRepository.buscarClientes.mockResolvedValue({
        registros: [],
      });
      contexto.visitasRepository.buscarPropiedadesAsesor.mockResolvedValue({
        registros: [],
      });

      await contexto.visitasService.consultarDisponibilidad({
        id_usuario_asesor: 'asesor-1',
        id_propiedad: 'prop-1',
        fecha_cita: '2027-03-12',
        id_cita_excluir: 'c',
      });
      await contexto.visitasService.consultarDisponibilidad({
        id_usuario_asesor: 'asesor-1',
        fecha_cita: '2027-03-12',
      });
      await contexto.visitasService.buscarAsesores({});
      await contexto.visitasService.buscarClientes({});
      await contexto.visitasService.buscarPropiedadesAsesor({
        id_usuario_asesor: 'asesor-1',
      });

      expect(
        contexto.visitasRepository.buscarDisponibilidadDia,
      ).toHaveBeenNthCalledWith(
        1,
        'prop-1',
        'asesor-1',
        expect.any(String),
        expect.any(String),
        'c',
      );
      expect(
        contexto.propiedadesRepository.obtenerCompletaPorId,
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('HU-40 HU-41 HU-42 gestion movil de citas', () => {
    const base = {
      id_propiedad: 'prop-1',
      fecha_cita: '2027-03-10',
      hora_inicio_cita: '10:30',
      duracion_minutos_cita: 30,
    } as const;

    it('LIMITE: la cita movil exige mas de 5 minutos de anticipacion: 30 minutos es valido', async () => {
      const respuesta = await contexto.visitasService.crearMovil(ASESOR, {
        ...base,
        recordatorio_minutos_cita: 60,
      });

      expect(respuesta.mensaje).toBe(
        'Cita creada como pendiente. La secretaria podra confirmarla desde WEBADMIN',
      );
      expect(contexto.visitasRepository.crear).toHaveBeenCalledWith(
        expect.objectContaining({
          recordatorio_minutos_cita: 60,
          id_usuario_asesor: 'asesor-1',
        }),
      );
    });

    it('LIMITE: la cita movil a exactamente 5 minutos se rechaza (minimo 5 minutos y 1 ms)', async () => {
      jest.setSystemTime(new Date('2027-03-10T14:25:00.000Z'));

      await esperarFalloApi(
        contexto.visitasService.crearMovil(ASESOR, base),
        400,
        'La cita debe programarse con al menos 5 minutos de anticipacion',
      );
    });

    it('POSITIVO: crea confirmada con mensaje especifico; NEGATIVO: cliente inactivo y propiedad no colocada por el asesor', async () => {
      const confirmada = await contexto.visitasService.crearMovil(ASESOR, {
        ...base,
        hora_inicio_cita: '12:00',
        estado_cita: 'confirmada',
        id_cliente: 'cliente-1',
      });
      contexto.clientesRepository.obtenerPorId.mockResolvedValue({
        es_activo_cliente: false,
      });
      await esperarFalloApi(
        contexto.visitasService.crearMovil(ASESOR, {
          ...base,
          id_cliente: 'c',
        }),
        400,
        'El cliente seleccionado no se encuentra activo',
      );
      contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
        ...propiedadDisponible,
        id_usuario_colocador: 'otro',
      });
      await esperarFalloApi(
        contexto.visitasService.crearMovil(ASESOR, base),
        400,
        'La propiedad seleccionada no esta asignada a tu usuario colocador',
      );

      expect(confirmada.mensaje).toBe(
        'Cita creada como confirmada correctamente',
      );
    });

    it.each([
      [
        { ...propiedadDisponible, es_activo_propiedad: false },
        'La propiedad seleccionada no se encuentra activa',
      ],
      [
        { ...propiedadDisponible, estado_propiedad: 'vendida' },
        'La propiedad seleccionada no esta disponible para nuevas visitas',
      ],
    ])(
      'NEGATIVO: la creacion movil rechaza propiedad no disponible %#',
      async (propiedad, mensaje) => {
        contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
          propiedad,
        );

        await esperarFalloApi(
          contexto.visitasService.crearMovil(ASESOR, base),
          400,
          mensaje,
        );
      },
    );

    it('POSITIVO: edita una cita pendiente conservando datos no enviados y la puede confirmar', async () => {
      const respuesta = await contexto.visitasService.actualizarMovil(
        ASESOR,
        'cita-1',
        { estado_cita: 'confirmada' },
      );

      expect(respuesta.mensaje).toBe(
        'Cita actualizada como confirmada correctamente',
      );
      expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
        'cita-1',
        expect.objectContaining({
          id_cliente: 'cliente-1',
          lugar_encuentro_cita: 'Lugar original',
          nota_cita: 'Nota original',
          recordatorio_minutos_cita: 30,
          estado_cita: 'confirmada',
          fecha_inicio_cita: '2027-03-12T14:00:00.000Z',
        }),
      );
      expect(
        contexto.visitasRepository.buscarCrucesActivos,
      ).toHaveBeenCalledWith(
        'prop-1',
        'asesor-1',
        expect.any(String),
        expect.any(String),
        'cita-1',
      );
    });

    it('POSITIVO: edita a cliente anonimo con nuevos textos y recordatorio', async () => {
      const respuesta = await contexto.visitasService.actualizarMovil(
        ASESOR,
        'cita-1',
        {
          id_cliente: null,
          lugar_encuentro_cita: ' Nuevo ',
          nota_cita: ' Nueva ',
          recordatorio_minutos_cita: 45,
          id_propiedad: 'prop-1',
          fecha_cita: '2027-03-13',
          hora_inicio_cita: '08:00',
          duracion_minutos_cita: 90,
        },
      );

      expect(respuesta.mensaje).toBe(
        'Cita pendiente actualizada correctamente',
      );
      expect(contexto.clientesRepository.obtenerPorId).not.toHaveBeenCalled();
      expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
        'cita-1',
        expect.objectContaining({
          id_cliente: null,
          lugar_encuentro_cita: 'Nuevo',
          nota_cita: 'Nueva',
          recordatorio_minutos_cita: 45,
          duracion_minutos_cita: 90,
        }),
      );
    });

    it('NEGATIVO: no edita una cita movil confirmada, ya iniciada, ajena ni con cliente inactivo', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visita({ estado_cita: 'confirmada' }),
      );
      await esperarFalloApi(
        contexto.visitasService.actualizarMovil(ASESOR, 'c', {}),
        400,
        'Solo las citas pendientes se pueden editar desde la app movil',
      );
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visitaQueIniciaEn(-5, 60, { estado_cita: 'pendiente' }),
      );
      await esperarFalloApi(
        contexto.visitasService.actualizarMovil(ASESOR, 'c', {}),
        400,
        'La cita ya inicio y no se puede editar desde el formulario',
      );
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visita({ id_usuario_asesor: 'otro' }),
      );
      await esperarFalloApi(
        contexto.visitasService.actualizarMovil(ASESOR, 'c', {}),
        400,
        'La cita seleccionada no pertenece a tu agenda movil',
      );
      contexto.clientesRepository.obtenerPorId.mockResolvedValue({
        es_activo_cliente: false,
      });
      await esperarFalloApi(
        contexto.visitasService.actualizarMovil(ASESOR, 'c', {}),
        400,
        'El cliente seleccionado no se encuentra activo',
      );

      expect(contexto.visitasRepository.actualizar).not.toHaveBeenCalled();
    });

    it('POSITIVO: elimina una cita confirmada propia y NEGATIVO: rechaza una pendiente', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visita({ estado_cita: 'confirmada' }),
      );

      expect(
        await contexto.visitasService.eliminarMovil(ASESOR, 'cita-1'),
      ).toEqual({
        mensaje: 'Cita eliminada correctamente',
        datos: { id_cita: 'cita-1' },
      });
      await esperarFalloApi(
        contexto.visitasService.eliminarMovil(ASESOR, 'cita-1'),
        400,
        'Solo las citas confirmadas se pueden eliminar desde la app movil',
      );
      expect(contexto.visitasRepository.eliminarFisico).toHaveBeenCalledTimes(
        1,
      );
    });
  });

  describe('HU-44 asistencia geolocalizada', () => {
    const ubicacionExacta = {
      latitud_usuario: -16.5,
      longitud_usuario: -68.13,
    };
    const metrosEnLatitud = (metros: number) => ({
      latitud_usuario: -16.5 + metros / 111195,
      longitud_usuario: -68.13,
    });

    it('LIMITE: acepta exactamente 15 minutos antes del inicio y rechaza 15 minutos y 1 segundo antes', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
        visitaQueIniciaEn(15),
      );
      await contexto.visitasService.marcarAsistenciaMovil(
        ASESOR,
        'cita-1',
        ubicacionExacta,
      );

      jest.setSystemTime(new Date(AHORA.getTime() - 1000));
      await esperarFalloApi(
        contexto.visitasService.marcarAsistenciaMovil(
          ASESOR,
          'cita-1',
          ubicacionExacta,
        ),
        400,
        'La asistencia aun no se puede marcar',
      );
    });

    it('LIMITE: en cita de 30 minutos el plazo vence 10 minutos antes del fin; en cita larga a los 30 minutos del inicio', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visitaQueIniciaEn(-20, 30),
      );
      await contexto.visitasService.marcarAsistenciaMovil(
        ASESOR,
        'cita-1',
        ubicacionExacta,
      );
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visitaQueIniciaEn(-21, 30),
      );
      await esperarFalloApi(
        contexto.visitasService.marcarAsistenciaMovil(
          ASESOR,
          'cita-1',
          ubicacionExacta,
        ),
        400,
        'El plazo para marcar asistencia ha finalizado',
      );
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visitaQueIniciaEn(-30, 120),
      );
      await contexto.visitasService.marcarAsistenciaMovil(
        ASESOR,
        'cita-1',
        ubicacionExacta,
      );
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visitaQueIniciaEn(-31, 120),
      );
      await esperarFalloApi(
        contexto.visitasService.marcarAsistenciaMovil(
          ASESOR,
          'cita-1',
          ubicacionExacta,
        ),
        400,
        'El plazo para marcar asistencia ha finalizado',
      );

      expect(contexto.visitasRepository.actualizar).toHaveBeenCalledTimes(2);
    });

    it('LIMITE: acepta a 125 metros y rechaza a 126 metros informando la distancia', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
        visitaQueIniciaEn(5),
      );

      await contexto.visitasService.marcarAsistenciaMovil(
        ASESOR,
        'cita-1',
        metrosEnLatitud(124.9),
      );
      const respuesta = await esperarFalloApi(
        contexto.visitasService.marcarAsistenciaMovil(
          ASESOR,
          'cita-1',
          metrosEnLatitud(126),
        ),
        400,
        'Aun no estas dentro de la zona permitida para marcar asistencia',
      );

      expect(respuesta).toMatchObject({
        errores: [
          {
            campo: 'ubicacion',
            mensajes: [
              'Acercate a la propiedad. Distancia aproximada: 126 metros',
            ],
          },
        ],
      });
      expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
        'cita-1',
        expect.objectContaining({
          estado_cita: 'realizada',
          es_activo_cita: false,
        }),
      );
    });

    it.each([
      [
        { es_activo_cita: false },
        'Solo puedes marcar asistencia en citas activas',
      ],
      [
        { estado_cita: 'realizada' },
        'Solo puedes marcar asistencia en citas activas',
      ],
      [
        { estado_cita: 'pendiente' },
        'Solo puedes marcar asistencia en citas confirmadas',
      ],
      [
        { duracion_minutos_cita: 90 },
        'La cita no tiene un rango horario valido para marcar asistencia',
      ],
      [
        { fecha_fin_cita: 'fecha-invalida' },
        'La cita no tiene un rango horario valido para marcar asistencia',
      ],
      [
        {
          propiedad: {
            id_usuario_colocador: 'asesor-1',
            direccion: { latitud_direccion: null, longitud_direccion: 'x' },
          },
        },
        'La propiedad no tiene una ubicacion valida registrada',
      ],
    ])(
      'NEGATIVO: rechaza asistencia en estado invalido %#',
      async (cambios, mensaje) => {
        contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
          visitaQueIniciaEn(5, 60, cambios),
        );

        await esperarFalloApi(
          contexto.visitasService.marcarAsistenciaMovil(
            ASESOR,
            'cita-1',
            ubicacionExacta,
          ),
          400,
          mensaje,
        );
        expect(contexto.visitasRepository.actualizar).not.toHaveBeenCalled();
      },
    );

    it('NEGATIVO: una cita con fin anterior al inicio no tiene rango valido', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
        visitaQueIniciaEn(5, 60, {
          fecha_fin_cita: new Date(AHORA.getTime()).toISOString(),
          duracion_minutos_cita: -5,
        }),
      );

      await esperarFalloApi(
        contexto.visitasService.marcarAsistenciaMovil(
          ASESOR,
          'cita-1',
          ubicacionExacta,
        ),
        400,
        'La cita no tiene un rango horario valido para marcar asistencia',
      );
    });
  });

  describe('HU-17 transiciones de estado web', () => {
    it('POSITIVO: edita una cita web futura cambiando asesor, cliente explicito y estado; conserva textos', async () => {
      await contexto.visitasService.actualizar('cita-1', {
        id_cliente: 'cliente-2',
        id_usuario_asesor: 'asesor-1',
        estado_cita: 'confirmada',
        duracion_minutos_cita: 240,
      });
      await contexto.visitasService.actualizar('cita-1', {
        lugar_encuentro_cita: ' Otro ',
        nota_cita: '',
      });

      expect(contexto.visitasRepository.actualizar).toHaveBeenNthCalledWith(
        1,
        'cita-1',
        expect.objectContaining({
          id_cliente: 'cliente-2',
          estado_cita: 'confirmada',
          lugar_encuentro_cita: 'Lugar original',
        }),
      );
      expect(contexto.visitasRepository.actualizar).toHaveBeenNthCalledWith(
        2,
        'cita-1',
        expect.objectContaining({
          estado_cita: 'pendiente',
          lugar_encuentro_cita: 'Otro',
          nota_cita: null,
        }),
      );
    });

    it('NEGATIVO: no edita una cita web con cliente inactivo ni una cita cerrada', async () => {
      contexto.clientesRepository.obtenerPorId.mockResolvedValueOnce({
        es_activo_cliente: false,
      });
      await esperarFalloApi(
        contexto.visitasService.actualizar('cita-1', {}),
        400,
        'El cliente seleccionado no se encuentra activo',
      );
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visita({ estado_cita: 'cancelada' }),
      );
      await esperarFalloApi(
        contexto.visitasService.actualizar('cita-1', { id_cliente: null }),
        400,
        'La cita seleccionada ya fue cerrada y no se puede modificar',
      );
    });

    it.each([
      [
        'confirmar',
        visita({ es_activo_cita: false }),
        'Solo puedes confirmar citas activas',
      ],
      [
        'confirmar',
        visitaQueIniciaEn(-1, 60, { estado_cita: 'pendiente' }),
        'La cita ya inicio y ya no se puede confirmar',
      ],
      [
        'cancelar',
        visita({ estado_cita: 'no_asistio_cliente' }),
        'Solo puedes cancelar citas activas',
      ],
      [
        'cancelar',
        visitaQueIniciaEn(-1),
        'La cita ya inicio y ya no se puede cancelar',
      ],
      [
        'marcarRealizada',
        visita({ estado_cita: 'realizada' }),
        'Solo puedes cerrar citas activas',
      ],
      ['marcarNoAsistioCliente', visita(), 'La cita aun no puede cerrarse'],
      ['marcarNoAsistioAsesor', visita(), 'La cita aun no puede cerrarse'],
      [
        'reactivar',
        visita({ estado_cita: 'realizada' }),
        'Solo puedes reactivar citas canceladas o con inasistencia registrada',
      ],
      [
        'eliminar',
        visita(),
        'Solo las citas canceladas se pueden eliminar de forma permanente',
      ],
    ])(
      'NEGATIVO: %s rechaza una transicion no permitida (%#)',
      async (accion, estadoVisita, mensaje) => {
        contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
          estadoVisita,
        );

        await esperarFalloApi(
          (
            contexto.visitasService as unknown as Record<
              string,
              (id: string) => Promise<unknown>
            >
          )[accion]('cita-1'),
          400,
          mensaje,
        );
        expect(contexto.visitasRepository.actualizar).not.toHaveBeenCalled();
      },
    );

    it('POSITIVO: cancela una confirmada futura y registra inasistencia del asesor en una cita iniciada', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visita({ estado_cita: 'confirmada' }),
      );
      await contexto.visitasService.cancelar('cita-1');
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValueOnce(
        visitaQueIniciaEn(-10),
      );
      const respuesta =
        await contexto.visitasService.marcarNoAsistioAsesor('cita-1');

      expect(respuesta.mensaje).toBe(
        'Cita marcada con inasistencia del asesor',
      );
      expect(contexto.visitasRepository.actualizar).toHaveBeenNthCalledWith(
        2,
        'cita-1',
        expect.objectContaining({ estado_cita: 'no_asistio_asesor' }),
      );
    });

    it('NEGATIVO: un estado no cerrable (cancelada activa por datos inconsistentes) no admite resultado', async () => {
      contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
        visitaQueIniciaEn(-10, 60, { estado_cita: 'otro_estado' }),
      );

      await esperarFalloApi(
        contexto.visitasService.marcarRealizada('cita-1'),
        400,
        'La cita ya no admite un nuevo resultado',
      );
      await esperarFalloApi(
        contexto.visitasService.cancelar('cita-1'),
        400,
        'Solo las citas pendientes o confirmadas se pueden cancelar',
      );
    });
  });
});
