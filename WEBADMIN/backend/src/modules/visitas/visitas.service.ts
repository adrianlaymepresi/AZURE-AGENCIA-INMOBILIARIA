import { Injectable } from '@nestjs/common';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import {
  crearMetadatosPaginacion,
  normalizarPaginacion,
  paginarColeccion,
} from '../../common/utils/paginacion.util';
import { normalizarTextoEspacios } from '../../common/utils/textos.util';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import {
  convertirFechaHoraLaPazAUTC,
  obtenerFechaHoraLaPazDesdeUtc,
  obtenerFechaHoyLaPaz,
  obtenerRangoUtcDiaLaPaz,
  sumarMinutosAFechaIso,
} from '../../common/utils/fechas.util';
import { ClientesRepository } from '../clientes/clientes.repository';
import { PropiedadesRepository } from '../propiedades/propiedades.repository';
import { CrearVisitaDto } from './dto/crear-visita.dto';
import { ActualizarVisitaDto } from './dto/actualizar-visita.dto';
import { ActualizarVisitaMovilDto } from './dto/actualizar-visita-movil.dto';
import { BuscarAsesoresVisitaDto } from './dto/buscar-asesores-visita.dto';
import { BuscarClientesVisitaDto } from './dto/buscar-clientes-visita.dto';
import { BuscarPropiedadesAsesorVisitaDto } from './dto/buscar-propiedades-asesor-visita.dto';
import { BuscarPropiedadesVisitaMovilDto } from './dto/buscar-propiedades-visita-movil.dto';
import { CalendarioVisitasMovilDto } from './dto/calendario-visitas-movil.dto';
import { CrearVisitaMovilDto } from './dto/crear-visita-movil.dto';
import { DisponibilidadVisitaDto } from './dto/disponibilidad-visita.dto';
import { DisponibilidadVisitaMovilDto } from './dto/disponibilidad-visita-movil.dto';
import { ListarVisitasMovilDto } from './dto/listar-visitas-movil.dto';
import { MarcarAsistenciaMovilDto } from './dto/marcar-asistencia-movil.dto';
import {
  EstadoCita,
  OpcionDisponibilidadVisita,
  ResumenDashboardVisitas,
  ResultadoAyudaNoAsistioAsesorDashboard,
  VisitaRegistro,
} from './interfaces/visita.interface';
import { VisitasRepository } from './visitas.repository';

const HORA_MINIMA_MINUTOS = 6 * 60;
const HORA_MAXIMA_MINUTOS = 22 * 60;
const ANTICIPACION_MINIMA_VISITA_MILISEGUNDOS = 24 * 60 * 60 * 1000;
const ANTICIPACION_MINIMA_VISITA_MOVIL_MILISEGUNDOS = 5 * 60 * 1000 + 1;
const ANTICIPACION_ASISTENCIA_MOVIL_MILISEGUNDOS = 15 * 60 * 1000;
const LIMITE_ASISTENCIA_CITA_CORTA_MILISEGUNDOS = 10 * 60 * 1000;
const LIMITE_ASISTENCIA_CITA_LARGA_MILISEGUNDOS = 30 * 60 * 1000;
const LIMITE_MAXIMO_ASISTENCIA_MOVIL_MILISEGUNDOS = 30 * 60 * 1000;
const RADIO_ASISTENCIA_MOVIL_METROS = 125;
const DIAS_MAXIMOS_CALENDARIO_MOVIL = 62;
const ESTADOS_FINALES = new Set<EstadoCita>([
  'realizada',
  'cancelada',
  'no_asistio_cliente',
  'no_asistio_asesor',
]);

@Injectable()
export class VisitasService {
  constructor(
    private readonly visitasRepository: VisitasRepository,
    private readonly propiedadesRepository: PropiedadesRepository,
    private readonly clientesRepository: ClientesRepository,
  ) {}

  async listar(paginacion: PaginacionQueryDto) {
    const filtros: {
      idsPropiedad?: string[];
      idsCliente?: string[];
      idsUsuarioAsesor?: string[];
      fechaInicioDesde?: string;
      fechaInicioHasta?: string;
    } = {};
    const termino = normalizarTextoEspacios(paginacion.busqueda ?? '');

    if (termino) {
      const campoBusqueda = paginacion.campoBusqueda ?? 'fecha';

      if (campoBusqueda === 'asesor_ci') {
        const ids = await this.visitasRepository.buscarIdsAsesores(
          termino,
          'ci',
        );
        if (ids.length === 0) {
          return this.respuestaVaciaPaginada(paginacion);
        }
        filtros.idsUsuarioAsesor = ids;
      }

      if (campoBusqueda === 'asesor_nombre') {
        const ids = await this.visitasRepository.buscarIdsAsesores(
          termino,
          'nombre',
        );
        if (ids.length === 0) {
          return this.respuestaVaciaPaginada(paginacion);
        }
        filtros.idsUsuarioAsesor = ids;
      }

      if (campoBusqueda === 'cliente_ci') {
        const ids = await this.visitasRepository.buscarIdsClientes(
          termino,
          'ci',
        );
        if (ids.length === 0) {
          return this.respuestaVaciaPaginada(paginacion);
        }
        filtros.idsCliente = ids;
      }

      if (campoBusqueda === 'cliente_nombre') {
        const ids = await this.visitasRepository.buscarIdsClientes(
          termino,
          'nombre',
        );
        if (ids.length === 0) {
          return this.respuestaVaciaPaginada(paginacion);
        }
        filtros.idsCliente = ids;
      }

      if (campoBusqueda === 'propiedad_titulo') {
        const ids = await this.visitasRepository.buscarIdsPropiedades(
          termino,
          'titulo',
        );
        if (ids.length === 0) {
          return this.respuestaVaciaPaginada(paginacion);
        }
        filtros.idsPropiedad = ids;
      }

      if (campoBusqueda === 'propiedad_codigo') {
        const ids = await this.visitasRepository.buscarIdsPropiedades(
          termino,
          'codigo',
        );
        if (ids.length === 0) {
          return this.respuestaVaciaPaginada(paginacion);
        }
        filtros.idsPropiedad = ids;
      }

      if (campoBusqueda === 'fecha') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(termino)) {
          throw ApiException.solicitudInvalida(
            'La fecha de busqueda no tiene un formato valido',
            crearErrorCampo(
              'fecha_cita',
              'Selecciona una fecha valida en formato AAAA-MM-DD',
            ),
          );
        }
        const rangoFecha = obtenerRangoUtcDiaLaPaz(termino);
        filtros.fechaInicioDesde = rangoFecha.inicio;
        filtros.fechaInicioHasta = rangoFecha.fin;
      }
    }

    return this.visitasRepository.listarVisitas(paginacion, filtros);
  }

  obtenerPorId(idCita: string) {
    return this.visitasRepository.obtenerCompletaPorId(idCita);
  }

  async obtenerResumenDashboard(): Promise<ResumenDashboardVisitas> {
    const fechaOperativa = obtenerFechaHoyLaPaz();
    const rangoHoy = obtenerRangoUtcDiaLaPaz(fechaOperativa);

    const [visitasHoy, citasConfirmadasVencidas] = await Promise.all([
      this.visitasRepository.listarVisitasDashboardDia(
        rangoHoy.inicio,
        rangoHoy.fin,
      ),
      this.visitasRepository.listarConfirmadasVencidasAntesDe(rangoHoy.inicio),
    ]);

    return {
      fecha_operativa: fechaOperativa,
      visitas_hoy: visitasHoy,
      citas_confirmadas_vencidas: citasConfirmadasVencidas,
    };
  }

  async listarVisitasHoyAsesorMovil(usuario: UsuarioJwt) {
    await this.cerrarConfirmadasVencidasMovil(usuario.sub);

    const fechaOperativa = obtenerFechaHoyLaPaz();
    const rangoHoy = obtenerRangoUtcDiaLaPaz(fechaOperativa);

    return this.visitasRepository.listarVisitasHoyAsesorColocador(
      usuario.sub,
      rangoHoy.inicio,
      rangoHoy.fin,
    );
  }

  async listarVisitasMovil(
    usuario: UsuarioJwt,
    consulta: ListarVisitasMovilDto,
  ) {
    await this.cerrarConfirmadasVencidasMovil(usuario.sub);

    const filtros: {
      fechaInicioDesde?: string;
      fechaInicioHasta?: string;
      estadoCita?: EstadoCita;
    } = {};

    if (consulta.fecha_cita) {
      const rangoFecha = obtenerRangoUtcDiaLaPaz(consulta.fecha_cita);
      filtros.fechaInicioDesde = rangoFecha.inicio;
      filtros.fechaInicioHasta = rangoFecha.fin;
    }

    if (consulta.estado_cita) {
      filtros.estadoCita = consulta.estado_cita as EstadoCita;
    }

    const visitas = await this.visitasRepository.listarVisitasAsesorColocador(
      usuario.sub,
      filtros,
    );
    const visitasFiltradas = this.filtrarVisitasMovil(visitas, consulta);

    return paginarColeccion(visitasFiltradas, {
      pagina: consulta.pagina ?? 1,
      limite: consulta.limite ?? 5,
    });
  }

  async obtenerVisitaMovilPorId(usuario: UsuarioJwt, idCita: string) {
    await this.cerrarConfirmadasVencidasMovil(usuario.sub);

    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarVisitaMovilPerteneceAsesor(usuario, visitaActual);

    return visitaActual;
  }

  async listarCalendarioMovil(
    usuario: UsuarioJwt,
    consulta: CalendarioVisitasMovilDto,
  ) {
    await this.cerrarConfirmadasVencidasMovil(usuario.sub);
    this.validarRangoCalendarioMovil(consulta);

    const rangoDesde = obtenerRangoUtcDiaLaPaz(consulta.fecha_desde);
    const rangoHasta = obtenerRangoUtcDiaLaPaz(consulta.fecha_hasta);

    return this.visitasRepository.listarVisitasAsesorColocador(usuario.sub, {
      fechaInicioDesde: rangoDesde.inicio,
      fechaInicioHasta: rangoHasta.fin,
    });
  }

  buscarClientesMovil(consulta: BuscarClientesVisitaDto) {
    return this.visitasRepository.buscarClientes(consulta);
  }

  async buscarPropiedadesMovil(
    usuario: UsuarioJwt,
    consulta: BuscarPropiedadesVisitaMovilDto,
  ) {
    await this.validarAsesorDisponible(usuario.sub);
    return this.visitasRepository.buscarPropiedadesColocadorMovil(
      usuario.sub,
      consulta,
    );
  }

  async consultarDisponibilidadMovil(
    usuario: UsuarioJwt,
    consulta: DisponibilidadVisitaMovilDto,
  ) {
    await this.validarAsesorDisponible(usuario.sub);
    if (consulta.id_propiedad) {
      await this.validarPropiedadAsignableMovil(
        consulta.id_propiedad,
        usuario.sub,
      );
    }
    this.validarFechaNoPasada(consulta.fecha_cita);

    const rangoFecha = obtenerRangoUtcDiaLaPaz(consulta.fecha_cita);
    const visitas = await this.visitasRepository.buscarDisponibilidadDia(
      consulta.id_propiedad,
      usuario.sub,
      rangoFecha.inicio,
      rangoFecha.fin,
      consulta.id_cita_excluir,
    );

    return {
      fecha_cita: consulta.fecha_cita,
      bloques_ocupados: visitas,
    };
  }

  async marcarConfirmadasVencidasComoNoAsistioAsesor(): Promise<ResultadoAyudaNoAsistioAsesorDashboard> {
    const fechaOperativa = obtenerFechaHoyLaPaz();
    const rangoHoy = obtenerRangoUtcDiaLaPaz(fechaOperativa);
    const citasConfirmadasVencidas =
      await this.visitasRepository.listarConfirmadasVencidasAntesDe(
        rangoHoy.inicio,
      );

    if (citasConfirmadasVencidas.length === 0) {
      return {
        total_citas_actualizadas: 0,
        id_citas_actualizadas: [],
      };
    }

    const idsCita = citasConfirmadasVencidas.map((cita) => cita.id_cita);
    const idsActualizados =
      await this.visitasRepository.marcarNoAsistioAsesorMasivo(
        idsCita,
        this.obtenerFechaHoraActualUtc(),
        'Se registro la inasistencia del asesor desde la ayuda operativa del dashboard',
      );

    return {
      total_citas_actualizadas: idsActualizados.length,
      id_citas_actualizadas: idsActualizados,
    };
  }

  buscarAsesores(consulta: BuscarAsesoresVisitaDto) {
    return this.visitasRepository.buscarAsesores(consulta);
  }

  buscarClientes(consulta: BuscarClientesVisitaDto) {
    return this.visitasRepository.buscarClientes(consulta);
  }

  async buscarPropiedadesAsesor(consulta: BuscarPropiedadesAsesorVisitaDto) {
    await this.validarAsesorDisponible(consulta.id_usuario_asesor);
    return this.visitasRepository.buscarPropiedadesAsesor(consulta);
  }

  async consultarDisponibilidad(consulta: DisponibilidadVisitaDto) {
    await this.validarAsesorDisponible(consulta.id_usuario_asesor);
    if (consulta.id_propiedad) {
      await this.validarPropiedadAsignable(
        consulta.id_propiedad,
        consulta.id_usuario_asesor,
      );
    }
    this.validarFechaNoPasada(consulta.fecha_cita);

    const rangoFecha = obtenerRangoUtcDiaLaPaz(consulta.fecha_cita);
    const visitas = await this.visitasRepository.buscarDisponibilidadDia(
      consulta.id_propiedad,
      consulta.id_usuario_asesor,
      rangoFecha.inicio,
      rangoFecha.fin,
      consulta.id_cita_excluir,
    );

    return {
      fecha_cita: consulta.fecha_cita,
      bloques_ocupados: visitas,
    };
  }

  async crear(crearVisitaDto: CrearVisitaDto) {
    if (crearVisitaDto.id_cliente) {
      const cliente = await this.clientesRepository.obtenerPorId(
        crearVisitaDto.id_cliente,
      );
      if (!cliente.es_activo_cliente) {
        throw ApiException.solicitudInvalida(
          'El cliente seleccionado no se encuentra activo',
          crearErrorCampo(
            'id_cliente',
            'El cliente seleccionado no se encuentra activo',
          ),
        );
      }
    }

    await this.validarAsesorDisponible(crearVisitaDto.id_usuario_asesor);
    await this.validarPropiedadAsignable(
      crearVisitaDto.id_propiedad,
      crearVisitaDto.id_usuario_asesor,
    );

    const { fechaInicioUtc, fechaFinUtc } = this.construirRangoCita(
      crearVisitaDto.fecha_cita,
      crearVisitaDto.hora_inicio_cita,
      crearVisitaDto.duracion_minutos_cita,
    );

    await this.validarCrucesAgenda(
      crearVisitaDto.id_propiedad,
      crearVisitaDto.id_usuario_asesor,
      fechaInicioUtc,
      fechaFinUtc,
    );

    const estadoCita = crearVisitaDto.estado_cita ?? 'pendiente';

    const visita = await this.visitasRepository.crear({
      id_propiedad: crearVisitaDto.id_propiedad,
      id_cliente: crearVisitaDto.id_cliente ?? null,
      id_usuario_asesor: crearVisitaDto.id_usuario_asesor,
      fecha_inicio_cita: fechaInicioUtc,
      fecha_fin_cita: fechaFinUtc,
      duracion_minutos_cita: crearVisitaDto.duracion_minutos_cita,
      lugar_encuentro_cita: this.normalizarTextoOpcional(
        crearVisitaDto.lugar_encuentro_cita,
      ),
      estado_cita: estadoCita,
      nota_cita: this.normalizarTextoOpcional(crearVisitaDto.nota_cita),
      motivo_cancelacion_cita: null,
      observacion_resultado_cita: null,
      recordatorio_minutos_cita: 30,
      es_activo_cita: true,
    });

    return {
      mensaje: 'Cita creada correctamente',
      datos: await this.visitasRepository.obtenerCompletaPorId(visita.id_cita),
    };
  }

  async crearMovil(usuario: UsuarioJwt, crearVisitaDto: CrearVisitaMovilDto) {
    if (crearVisitaDto.id_cliente) {
      const cliente = await this.clientesRepository.obtenerPorId(
        crearVisitaDto.id_cliente,
      );
      if (!cliente.es_activo_cliente) {
        throw ApiException.solicitudInvalida(
          'El cliente seleccionado no se encuentra activo',
          crearErrorCampo(
            'id_cliente',
            'El cliente seleccionado no se encuentra activo',
          ),
        );
      }
    }

    await this.validarAsesorDisponible(usuario.sub);
    await this.validarPropiedadAsignableMovil(
      crearVisitaDto.id_propiedad,
      usuario.sub,
    );

    const { fechaInicioUtc, fechaFinUtc } = this.construirRangoCita(
      crearVisitaDto.fecha_cita,
      crearVisitaDto.hora_inicio_cita,
      crearVisitaDto.duracion_minutos_cita,
      ANTICIPACION_MINIMA_VISITA_MOVIL_MILISEGUNDOS,
      '5 minutos',
    );

    await this.validarCrucesAgenda(
      crearVisitaDto.id_propiedad,
      usuario.sub,
      fechaInicioUtc,
      fechaFinUtc,
    );

    const estadoCita = crearVisitaDto.estado_cita ?? 'pendiente';

    const visita = await this.visitasRepository.crear({
      id_propiedad: crearVisitaDto.id_propiedad,
      id_cliente: crearVisitaDto.id_cliente ?? null,
      id_usuario_asesor: usuario.sub,
      fecha_inicio_cita: fechaInicioUtc,
      fecha_fin_cita: fechaFinUtc,
      duracion_minutos_cita: crearVisitaDto.duracion_minutos_cita,
      lugar_encuentro_cita: this.normalizarTextoOpcional(
        crearVisitaDto.lugar_encuentro_cita,
      ),
      estado_cita: estadoCita,
      nota_cita: this.normalizarTextoOpcional(crearVisitaDto.nota_cita),
      motivo_cancelacion_cita: null,
      observacion_resultado_cita: null,
      recordatorio_minutos_cita:
        crearVisitaDto.recordatorio_minutos_cita ?? 30,
      es_activo_cita: true,
    });

    return {
      mensaje:
        estadoCita === 'confirmada'
          ? 'Cita creada como confirmada correctamente'
          : 'Cita creada como pendiente. La secretaria podra confirmarla desde WEBADMIN',
      datos: await this.visitasRepository.obtenerCompletaPorId(visita.id_cita),
    };
  }

  async actualizarMovil(
    usuario: UsuarioJwt,
    idCita: string,
    actualizarVisitaDto: ActualizarVisitaMovilDto,
  ) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarVisitaMovilPerteneceAsesor(usuario, visitaActual);

    if (visitaActual.estado_cita !== 'pendiente') {
      throw ApiException.solicitudInvalida(
        'Solo las citas pendientes se pueden editar desde la app movil',
        crearErrorCampo(
          'estado_cita',
          'La secretaria ya gestiono esta cita; no puedes editarla desde la app movil',
        ),
      );
    }

    this.validarPuedeEditar(visitaActual);

    const clienteFueEnviado = Object.hasOwn(
      actualizarVisitaDto,
      'id_cliente',
    );
    const idClienteNormalizado = clienteFueEnviado
      ? (actualizarVisitaDto.id_cliente ?? null)
      : visitaActual.id_cliente;
    const idPropiedad =
      actualizarVisitaDto.id_propiedad ?? visitaActual.id_propiedad;

    if (idClienteNormalizado) {
      const cliente =
        await this.clientesRepository.obtenerPorId(idClienteNormalizado);
      if (!cliente.es_activo_cliente) {
        throw ApiException.solicitudInvalida(
          'El cliente seleccionado no se encuentra activo',
          crearErrorCampo(
            'id_cliente',
            'El cliente seleccionado no se encuentra activo',
          ),
        );
      }
    }

    await this.validarAsesorDisponible(usuario.sub);
    await this.validarPropiedadAsignableMovil(idPropiedad, usuario.sub);

    const fechaHoraActual = obtenerFechaHoraLaPazDesdeUtc(
      visitaActual.fecha_inicio_cita,
    );
    const fechaCita = actualizarVisitaDto.fecha_cita ?? fechaHoraActual.fecha;
    const horaInicio =
      actualizarVisitaDto.hora_inicio_cita ?? fechaHoraActual.hora;
    const duracionMinutos =
      actualizarVisitaDto.duracion_minutos_cita ??
      visitaActual.duracion_minutos_cita;
    const { fechaInicioUtc, fechaFinUtc } = this.construirRangoCita(
      fechaCita,
      horaInicio,
      duracionMinutos,
      ANTICIPACION_MINIMA_VISITA_MOVIL_MILISEGUNDOS,
      '5 minutos',
    );

    await this.validarCrucesAgenda(
      idPropiedad,
      usuario.sub,
      fechaInicioUtc,
      fechaFinUtc,
      idCita,
    );

    await this.visitasRepository.actualizar(idCita, {
      id_propiedad: idPropiedad,
      id_cliente: idClienteNormalizado,
      id_usuario_asesor: usuario.sub,
      fecha_inicio_cita: fechaInicioUtc,
      fecha_fin_cita: fechaFinUtc,
      duracion_minutos_cita: duracionMinutos,
      lugar_encuentro_cita:
        actualizarVisitaDto.lugar_encuentro_cita !== undefined
          ? this.normalizarTextoOpcional(
              actualizarVisitaDto.lugar_encuentro_cita,
            )
          : visitaActual.lugar_encuentro_cita,
      estado_cita: actualizarVisitaDto.estado_cita ?? 'pendiente',
      nota_cita:
        actualizarVisitaDto.nota_cita !== undefined
          ? this.normalizarTextoOpcional(actualizarVisitaDto.nota_cita)
          : visitaActual.nota_cita,
      motivo_cancelacion_cita: null,
      observacion_resultado_cita: null,
      recordatorio_minutos_cita:
        actualizarVisitaDto.recordatorio_minutos_cita ??
        visitaActual.recordatorio_minutos_cita,
      es_activo_cita: true,
      updated_at: this.obtenerFechaHoraActualUtc(),
    });

    return {
      mensaje:
        actualizarVisitaDto.estado_cita === 'confirmada'
          ? 'Cita actualizada como confirmada correctamente'
          : 'Cita pendiente actualizada correctamente',
      datos: await this.visitasRepository.obtenerCompletaPorId(idCita),
    };
  }

  async eliminarMovil(usuario: UsuarioJwt, idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarVisitaMovilPerteneceAsesor(usuario, visitaActual);

    if (visitaActual.estado_cita !== 'confirmada') {
      throw ApiException.solicitudInvalida(
        'Solo las citas confirmadas se pueden eliminar desde la app movil',
        crearErrorCampo(
          'estado_cita',
          'La cita debe estar confirmada para eliminarla fisicamente desde movil',
        ),
      );
    }

    await this.visitasRepository.eliminarFisico(idCita);

    return {
      mensaje: 'Cita eliminada correctamente',
      datos: { id_cita: idCita },
    };
  }

  async marcarAsistenciaMovil(
    usuario: UsuarioJwt,
    idCita: string,
    marcarAsistenciaDto: MarcarAsistenciaMovilDto,
  ) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarVisitaMovilPerteneceAsesor(usuario, visitaActual);
    this.validarCitaActivaNoCerrada(
      visitaActual,
      'Solo puedes marcar asistencia en citas activas',
      'Solo puedes marcar asistencia en citas activas',
    );

    if (visitaActual.estado_cita !== 'confirmada') {
      throw ApiException.solicitudInvalida(
        'Solo puedes marcar asistencia en citas confirmadas',
        crearErrorCampo(
          'estado_cita',
          'La secretaria debe confirmar la cita antes de registrar asistencia',
        ),
      );
    }

    this.validarVentanaAsistenciaMovil(visitaActual);

    const direccion = visitaActual.propiedad?.direccion;
    const latitudPropiedad = Number(direccion?.latitud_direccion);
    const longitudPropiedad = Number(direccion?.longitud_direccion);

    if (
      !Number.isFinite(latitudPropiedad) ||
      !Number.isFinite(longitudPropiedad)
    ) {
      throw ApiException.solicitudInvalida(
        'La propiedad no tiene una ubicacion valida registrada',
        crearErrorCampo(
          'id_propiedad',
          'Registra latitud y longitud de la propiedad para marcar asistencia',
        ),
      );
    }

    const distanciaMetros = this.calcularDistanciaMetros(
      marcarAsistenciaDto.latitud_usuario,
      marcarAsistenciaDto.longitud_usuario,
      latitudPropiedad,
      longitudPropiedad,
    );

    if (distanciaMetros > RADIO_ASISTENCIA_MOVIL_METROS) {
      throw ApiException.solicitudInvalida(
        'Aun no estas dentro de la zona permitida para marcar asistencia',
        crearErrorCampo(
          'ubicacion',
          `Acercate a la propiedad. Distancia aproximada: ${Math.round(
            distanciaMetros,
          )} metros`,
        ),
      );
    }

    return this.actualizarEstadoVisita(
      idCita,
      {
        estado_cita: 'realizada',
        es_activo_cita: false,
        motivo_cancelacion_cita: null,
        observacion_resultado_cita: `Asistencia registrada desde movil. Distancia aproximada: ${Math.round(
          distanciaMetros,
        )} metros.`,
      },
      'Asistencia marcada correctamente',
    );
  }

  async actualizar(idCita: string, actualizarVisitaDto: ActualizarVisitaDto) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarPuedeEditar(visitaActual);

    const clienteFueEnviado = Object.hasOwn(actualizarVisitaDto, 'id_cliente');
    const idClienteNormalizado = clienteFueEnviado
      ? (actualizarVisitaDto.id_cliente ?? null)
      : visitaActual.id_cliente;
    const idUsuarioAsesor =
      actualizarVisitaDto.id_usuario_asesor ?? visitaActual.id_usuario_asesor;
    const idPropiedad =
      actualizarVisitaDto.id_propiedad ?? visitaActual.id_propiedad;

    if (idClienteNormalizado) {
      const cliente =
        await this.clientesRepository.obtenerPorId(idClienteNormalizado);
      if (!cliente.es_activo_cliente) {
        throw ApiException.solicitudInvalida(
          'El cliente seleccionado no se encuentra activo',
          crearErrorCampo(
            'id_cliente',
            'El cliente seleccionado no se encuentra activo',
          ),
        );
      }
    }

    await this.validarAsesorDisponible(idUsuarioAsesor);
    await this.validarPropiedadAsignable(idPropiedad, idUsuarioAsesor);

    const fechaHoraActual = obtenerFechaHoraLaPazDesdeUtc(
      visitaActual.fecha_inicio_cita,
    );
    const fechaCita = actualizarVisitaDto.fecha_cita ?? fechaHoraActual.fecha;
    const horaInicio =
      actualizarVisitaDto.hora_inicio_cita ?? fechaHoraActual.hora;
    const duracionMinutos =
      actualizarVisitaDto.duracion_minutos_cita ??
      visitaActual.duracion_minutos_cita;
    const { fechaInicioUtc, fechaFinUtc } = this.construirRangoCita(
      fechaCita,
      horaInicio,
      duracionMinutos,
    );

    await this.validarCrucesAgenda(
      idPropiedad,
      idUsuarioAsesor,
      fechaInicioUtc,
      fechaFinUtc,
      idCita,
    );

    const estadoCita =
      actualizarVisitaDto.estado_cita ?? visitaActual.estado_cita;

    await this.visitasRepository.actualizar(idCita, {
      id_propiedad: idPropiedad,
      id_cliente: idClienteNormalizado,
      id_usuario_asesor: idUsuarioAsesor,
      fecha_inicio_cita: fechaInicioUtc,
      fecha_fin_cita: fechaFinUtc,
      duracion_minutos_cita: duracionMinutos,
      lugar_encuentro_cita:
        actualizarVisitaDto.lugar_encuentro_cita !== undefined
          ? this.normalizarTextoOpcional(
              actualizarVisitaDto.lugar_encuentro_cita,
            )
          : visitaActual.lugar_encuentro_cita,
      estado_cita: estadoCita,
      nota_cita:
        actualizarVisitaDto.nota_cita !== undefined
          ? this.normalizarTextoOpcional(actualizarVisitaDto.nota_cita)
          : visitaActual.nota_cita,
      motivo_cancelacion_cita: null,
      observacion_resultado_cita: null,
      recordatorio_minutos_cita: visitaActual.recordatorio_minutos_cita,
      es_activo_cita: true,
      updated_at: this.obtenerFechaHoraActualUtc(),
    });

    return {
      mensaje: 'Cita actualizada correctamente',
      datos: await this.visitasRepository.obtenerCompletaPorId(idCita),
    };
  }

  async confirmar(idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarPuedeConfirmar(visitaActual);

    return this.actualizarEstadoVisita(
      idCita,
      {
        estado_cita: 'confirmada',
        es_activo_cita: true,
        motivo_cancelacion_cita: null,
        observacion_resultado_cita: null,
      },
      'Cita confirmada correctamente',
    );
  }

  async cancelar(idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarPuedeCancelar(visitaActual);

    return this.actualizarEstadoVisita(
      idCita,
      {
        estado_cita: 'cancelada',
        es_activo_cita: false,
        motivo_cancelacion_cita: 'Cancelada desde la web administrativa',
        observacion_resultado_cita: null,
      },
      'Cita cancelada correctamente',
    );
  }

  async marcarRealizada(idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarPuedeMarcarResultado(visitaActual, 'realizada');

    return this.actualizarEstadoVisita(
      idCita,
      {
        estado_cita: 'realizada',
        es_activo_cita: false,
        motivo_cancelacion_cita: null,
        observacion_resultado_cita:
          'Marcada como realizada desde la web administrativa',
      },
      'Cita marcada como realizada correctamente',
    );
  }

  async marcarNoAsistioCliente(idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarPuedeMarcarResultado(visitaActual, 'no_asistio_cliente');

    return this.actualizarEstadoVisita(
      idCita,
      {
        estado_cita: 'no_asistio_cliente',
        es_activo_cita: false,
        motivo_cancelacion_cita: null,
        observacion_resultado_cita:
          'Se registro la inasistencia del cliente desde la web administrativa',
      },
      'Cita marcada con inasistencia del cliente',
    );
  }

  async marcarNoAsistioAsesor(idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarPuedeMarcarResultado(visitaActual, 'no_asistio_asesor');

    return this.actualizarEstadoVisita(
      idCita,
      {
        estado_cita: 'no_asistio_asesor',
        es_activo_cita: false,
        motivo_cancelacion_cita: null,
        observacion_resultado_cita:
          'Se registro la inasistencia del asesor desde la web administrativa',
      },
      'Cita marcada con inasistencia del asesor',
    );
  }

  async reactivar(idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    this.validarPuedeReactivar(visitaActual);

    return this.actualizarEstadoVisita(
      idCita,
      {
        estado_cita: 'pendiente',
        es_activo_cita: true,
        motivo_cancelacion_cita: null,
        observacion_resultado_cita: null,
      },
      MENSAJES.REGISTRO_REACTIVADO,
    );
  }

  async eliminar(idCita: string) {
    const visitaActual =
      await this.visitasRepository.obtenerCompletaPorId(idCita);

    if (visitaActual.estado_cita !== 'cancelada') {
      throw ApiException.solicitudInvalida(
        'Solo las citas canceladas se pueden eliminar de forma permanente',
        crearErrorCampo(
          'estado_cita',
          'Solo las citas canceladas se pueden eliminar de forma permanente',
        ),
      );
    }

    await this.visitasRepository.eliminarFisico(idCita);

    return {
      mensaje: MENSAJES.REGISTRO_ELIMINADO,
      datos: { id_cita: idCita },
    };
  }

  private async cerrarConfirmadasVencidasMovil(idUsuarioAsesor: string) {
    const fechaFinLimite = new Date(
      Date.now() - LIMITE_MAXIMO_ASISTENCIA_MOVIL_MILISEGUNDOS,
    ).toISOString();
    const citas =
      await this.visitasRepository.listarConfirmadasVencidasAsesorColocadorAntesDe(
        idUsuarioAsesor,
        fechaFinLimite,
      );

    if (citas.length === 0) {
      return;
    }

    await this.visitasRepository.marcarNoAsistioAsesorMasivo(
      citas.map((cita) => cita.id_cita),
      this.obtenerFechaHoraActualUtc(),
      'Se registro la inasistencia del asesor automaticamente desde movil al vencer la ventana de asistencia',
    );
  }

  private validarVisitaMovilPerteneceAsesor(
    usuario: UsuarioJwt,
    visita: VisitaRegistro,
  ) {
    if (
      visita.id_usuario_asesor === usuario.sub &&
      visita.propiedad?.id_usuario_colocador === usuario.sub
    ) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'La cita seleccionada no pertenece a tu agenda movil',
      crearErrorCampo(
        'id_cita',
        'Solo puedes gestionar citas donde eres asesor y colocador de la propiedad',
      ),
    );
  }

  private validarVentanaAsistenciaMovil(visita: VisitaRegistro) {
    const inicio = new Date(visita.fecha_inicio_cita).getTime();
    const fin = new Date(visita.fecha_fin_cita).getTime();
    const ahora = Date.now();
    const duracionCalculada = Math.round((fin - inicio) / (60 * 1000));
    const duracionRegistrada = Number(visita.duracion_minutos_cita);

    if (
      !Number.isFinite(inicio) ||
      !Number.isFinite(fin) ||
      !Number.isFinite(duracionRegistrada) ||
      fin <= inicio ||
      Math.abs(duracionCalculada - duracionRegistrada) > 1
    ) {
      throw ApiException.solicitudInvalida(
        'La cita no tiene un rango horario valido para marcar asistencia',
        crearErrorCampo(
          'duracion_minutos_cita',
          'La duracion registrada debe coincidir con la fecha de inicio y fin de la cita',
        ),
      );
    }

    const inicioHabilitacion =
      inicio - ANTICIPACION_ASISTENCIA_MOVIL_MILISEGUNDOS;
    const limiteMarcacion =
      duracionRegistrada === 30
        ? fin - LIMITE_ASISTENCIA_CITA_CORTA_MILISEGUNDOS
        : inicio + LIMITE_ASISTENCIA_CITA_LARGA_MILISEGUNDOS;
    const dentroVentana = ahora >= inicioHabilitacion && ahora <= limiteMarcacion;

    if (dentroVentana) {
      return;
    }

    if (ahora < inicioHabilitacion) {
      throw ApiException.solicitudInvalida(
        'La asistencia aun no se puede marcar',
        crearErrorCampo(
          'fecha_inicio_cita',
          'Puedes marcar asistencia desde 15 minutos antes del inicio de la cita',
        ),
      );
    }

    throw ApiException.solicitudInvalida(
      'El plazo para marcar asistencia ha finalizado',
      crearErrorCampo(
        'fecha_fin_cita',
        'No registraste tu asistencia dentro del plazo permitido. Comunicate con LEGACY PRIME si necesitas solicitar el registro.',
      ),
    );
  }

  private calcularDistanciaMetros(
    latitudOrigen: number,
    longitudOrigen: number,
    latitudDestino: number,
    longitudDestino: number,
  ) {
    const radioTierraMetros = 6371000;
    const deltaLatitud = this.gradosARadianes(latitudDestino - latitudOrigen);
    const deltaLongitud = this.gradosARadianes(
      longitudDestino - longitudOrigen,
    );
    const latitudOrigenRad = this.gradosARadianes(latitudOrigen);
    const latitudDestinoRad = this.gradosARadianes(latitudDestino);
    const mitadCuerda =
      Math.sin(deltaLatitud / 2) * Math.sin(deltaLatitud / 2) +
      Math.cos(latitudOrigenRad) *
        Math.cos(latitudDestinoRad) *
        Math.sin(deltaLongitud / 2) *
        Math.sin(deltaLongitud / 2);
    const valorCuerda = Math.min(1, mitadCuerda);
    const angulo =
      2 *
      Math.atan2(Math.sqrt(valorCuerda), Math.sqrt(1 - valorCuerda));

    return radioTierraMetros * angulo;
  }

  private gradosARadianes(valor: number) {
    return (valor * Math.PI) / 180;
  }

  private filtrarVisitasMovil(
    visitas: VisitaRegistro[],
    consulta: ListarVisitasMovilDto,
  ) {
    const busquedaPropiedad = normalizarTextoEspacios(
      consulta.busqueda_propiedad ?? '',
    ).toUpperCase();
    const busquedaCliente = normalizarTextoEspacios(
      consulta.busqueda_cliente ?? '',
    ).toUpperCase();

    return visitas.filter((visita) => {
      const propiedad = visita.propiedad;
      const cliente = visita.cliente;
      const textoPropiedad = [
        propiedad?.codigo_publico_propiedad ?? '',
        propiedad?.codigo_catastral_propiedad ?? '',
        propiedad?.titulo_propiedad ?? '',
      ]
        .join(' ')
        .toUpperCase();
      const textoCliente = cliente
        ? [
            cliente.ci_cliente,
            cliente.nombres_completo_cliente,
            cliente.apellidos_completo_cliente,
          ]
            .join(' ')
            .toUpperCase()
        : 'CLIENTE ANONIMO SIN CLIENTE';

      return (
        (!busquedaPropiedad || textoPropiedad.includes(busquedaPropiedad)) &&
        (!busquedaCliente || textoCliente.includes(busquedaCliente))
      );
    });
  }

  private validarRangoCalendarioMovil(consulta: CalendarioVisitasMovilDto) {
    if (consulta.fecha_desde > consulta.fecha_hasta) {
      throw ApiException.solicitudInvalida(
        'El rango del calendario no es valido',
        crearErrorCampo(
          'fecha_hasta',
          'La fecha final debe ser igual o posterior a la fecha inicial',
        ),
      );
    }

    const inicio = Date.parse(`${consulta.fecha_desde}T00:00:00.000Z`);
    const fin = Date.parse(`${consulta.fecha_hasta}T00:00:00.000Z`);
    const dias = Math.floor((fin - inicio) / (24 * 60 * 60 * 1000)) + 1;

    if (dias <= DIAS_MAXIMOS_CALENDARIO_MOVIL) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'El rango del calendario es demasiado amplio',
      crearErrorCampo(
        'fecha_hasta',
        `Consulta como maximo ${DIAS_MAXIMOS_CALENDARIO_MOVIL} dias por vez`,
      ),
    );
  }

  private respuestaVaciaPaginada(paginacion: PaginacionQueryDto) {
    const { pagina, limite } = normalizarPaginacion(paginacion);

    return {
      registros: [],
      paginacion: crearMetadatosPaginacion(pagina, limite, 0),
    };
  }

  private async validarAsesorDisponible(idUsuarioAsesor: string) {
    const asesor =
      await this.visitasRepository.obtenerAsesorPorId(idUsuarioAsesor);

    if (!asesor.es_activo_usuario || asesor.deleted_at) {
      throw ApiException.solicitudInvalida(
        'El usuario asesor seleccionado no se encuentra activo',
        crearErrorCampo(
          'id_usuario_asesor',
          'El usuario asesor seleccionado no se encuentra activo',
        ),
      );
    }

    if (asesor.rol?.nombre_rol !== 'ASESOR') {
      throw ApiException.solicitudInvalida(
        'El usuario seleccionado no pertenece al rol asesor',
        crearErrorCampo(
          'id_usuario_asesor',
          'El usuario seleccionado no pertenece al rol asesor',
        ),
      );
    }

    return asesor;
  }

  private async validarPropiedadAsignable(
    idPropiedad: string,
    idUsuarioAsesor: string,
  ) {
    const propiedad =
      await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);

    if (!propiedad.es_activo_propiedad) {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no se encuentra activa',
        crearErrorCampo(
          'id_propiedad',
          'La propiedad seleccionada no se encuentra activa',
        ),
      );
    }

    if (propiedad.estado_propiedad !== 'disponible') {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no esta disponible para nuevas visitas',
        crearErrorCampo(
          'id_propiedad',
          'Solo se pueden programar visitas en propiedades con estado disponible',
        ),
      );
    }

    const estaVinculada =
      propiedad.id_usuario_captador === idUsuarioAsesor ||
      propiedad.id_usuario_colocador === idUsuarioAsesor;

    if (!estaVinculada) {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no esta vinculada al asesor elegido',
        crearErrorCampo(
          'id_propiedad',
          'Solo puedes asignar propiedades donde el asesor sea captador o colocador',
        ),
      );
    }

    return propiedad;
  }

  private async validarPropiedadAsignableMovil(
    idPropiedad: string,
    idUsuarioAsesor: string,
  ) {
    const propiedad =
      await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);

    if (!propiedad.es_activo_propiedad) {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no se encuentra activa',
        crearErrorCampo(
          'id_propiedad',
          'La propiedad seleccionada no se encuentra activa',
        ),
      );
    }

    if (propiedad.estado_propiedad !== 'disponible') {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no esta disponible para nuevas visitas',
        crearErrorCampo(
          'id_propiedad',
          'Solo puedes programar visitas en propiedades disponibles',
        ),
      );
    }

    if (propiedad.id_usuario_colocador !== idUsuarioAsesor) {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no esta asignada a tu usuario colocador',
        crearErrorCampo(
          'id_propiedad',
          'Solo puedes asignarte visitas en propiedades donde figuras como colocador',
        ),
      );
    }

    return propiedad;
  }

  private construirRangoCita(
    fechaCita: string,
    horaInicioCita: string,
    duracionMinutosCita: number,
    anticipacionMinimaMilisegundos = ANTICIPACION_MINIMA_VISITA_MILISEGUNDOS,
    etiquetaAnticipacion = '24 horas',
  ) {
    this.validarFechaNoPasada(fechaCita);
    this.validarHorarioCita(horaInicioCita, duracionMinutosCita);

    const fechaInicioUtc = convertirFechaHoraLaPazAUTC(
      fechaCita,
      horaInicioCita,
    );
    this.validarAnticipacionMinimaCita(
      fechaInicioUtc,
      anticipacionMinimaMilisegundos,
      etiquetaAnticipacion,
    );
    const fechaFinUtc = sumarMinutosAFechaIso(
      fechaInicioUtc,
      duracionMinutosCita,
    );

    return {
      fechaInicioUtc,
      fechaFinUtc,
    };
  }

  private validarFechaNoPasada(fechaCita: string) {
    const hoyLaPaz = obtenerFechaHoyLaPaz();

    if (fechaCita < hoyLaPaz) {
      throw ApiException.solicitudInvalida(
        'La fecha de la cita no puede estar en el pasado',
        crearErrorCampo(
          'fecha_cita',
          'La fecha de la cita debe ser hoy o una fecha futura',
        ),
      );
    }
  }

  private validarAnticipacionMinimaCita(
    fechaInicioUtc: string,
    anticipacionMinimaMilisegundos = ANTICIPACION_MINIMA_VISITA_MILISEGUNDOS,
    etiquetaAnticipacion = '24 horas',
  ) {
    const diferenciaMilisegundos =
      new Date(fechaInicioUtc).getTime() - Date.now();

    if (diferenciaMilisegundos >= anticipacionMinimaMilisegundos) {
      return;
    }

    throw ApiException.solicitudInvalida(
      `La cita debe programarse con al menos ${etiquetaAnticipacion} de anticipacion`,
      [
        crearErrorCampo(
          'fecha_cita',
          `La fecha elegida debe respetar una anticipacion minima de ${etiquetaAnticipacion}`,
        )[0],
        crearErrorCampo(
          'hora_inicio_cita',
          `La hora elegida debe respetar una anticipacion minima de ${etiquetaAnticipacion}`,
        )[0],
      ],
    );
  }

  private validarHorarioCita(
    horaInicioCita: string,
    duracionMinutosCita: number,
  ) {
    const [horas, minutos] = horaInicioCita.split(':').map(Number);
    const totalMinutos = horas * 60 + minutos;
    const minutosFin = totalMinutos + duracionMinutosCita;

    if (![0, 30].includes(minutos)) {
      throw ApiException.solicitudInvalida(
        'La hora de inicio debe usar bloques de media hora',
        crearErrorCampo(
          'hora_inicio_cita',
          'La hora de inicio debe terminar en 00 o 30 minutos',
        ),
      );
    }

    if (
      totalMinutos < HORA_MINIMA_MINUTOS ||
      minutosFin > HORA_MAXIMA_MINUTOS
    ) {
      throw ApiException.solicitudInvalida(
        'La cita debe quedar dentro del horario permitido',
        [
          crearErrorCampo(
            'hora_inicio_cita',
            'La cita debe iniciar desde las 06:00 y terminar como maximo a las 22:00',
          )[0],
          crearErrorCampo(
            'duracion_minutos_cita',
            'La duracion elegida no puede hacer que la cita termine despues de las 22:00',
          )[0],
        ],
      );
    }
  }

  private async validarCrucesAgenda(
    idPropiedad: string,
    idUsuarioAsesor: string,
    fechaInicioCita: string,
    fechaFinCita: string,
    idCitaExcluir?: string,
  ) {
    const cruces = await this.visitasRepository.buscarCrucesActivos(
      idPropiedad,
      idUsuarioAsesor,
      fechaInicioCita,
      fechaFinCita,
      idCitaExcluir,
    );

    if (cruces.length === 0) {
      return;
    }

    const crucePropiedad = cruces.find(
      (visita) => visita.id_propiedad === idPropiedad,
    );
    const cruceAsesor = cruces.find(
      (visita) => visita.id_usuario_asesor === idUsuarioAsesor,
    );
    const errores: Array<{ campo: string; mensajes: string[] }> = [];

    if (crucePropiedad) {
      errores.push(
        crearErrorCampo(
          'id_propiedad',
          `La propiedad ya tiene una cita activa en ese horario (${this.formatearHorarioCruce(crucePropiedad)})`,
        )[0],
      );
    }

    if (cruceAsesor) {
      errores.push(
        crearErrorCampo(
          'id_usuario_asesor',
          `El asesor ya tiene una cita activa en ese horario (${this.formatearHorarioCruce(cruceAsesor)})`,
        )[0],
      );
    }

    throw ApiException.conflicto(
      'Ya existe una cita programada en ese horario',
      errores,
    );
  }

  private formatearHorarioCruce(visita: OpcionDisponibilidadVisita) {
    const inicio = obtenerFechaHoraLaPazDesdeUtc(visita.fecha_inicio_cita);
    const fin = obtenerFechaHoraLaPazDesdeUtc(visita.fecha_fin_cita);

    return `${inicio.fecha} ${inicio.hora} - ${fin.hora}`;
  }

  private async actualizarEstadoVisita(
    idCita: string,
    cambios: {
      estado_cita: EstadoCita;
      es_activo_cita: boolean;
      motivo_cancelacion_cita: string | null;
      observacion_resultado_cita: string | null;
    },
    mensaje: string,
  ) {
    await this.visitasRepository.actualizar(idCita, {
      ...cambios,
      updated_at: this.obtenerFechaHoraActualUtc(),
    });

    return {
      mensaje,
      datos: await this.visitasRepository.obtenerCompletaPorId(idCita),
    };
  }

  private validarPuedeEditar(visita: {
    es_activo_cita: boolean;
    estado_cita: EstadoCita;
    fecha_inicio_cita: string;
  }) {
    this.validarCitaActivaNoCerrada(
      visita,
      'La cita seleccionada ya fue cerrada y no se puede modificar',
      'La cita seleccionada ya fue cerrada y no se puede modificar',
    );

    if (this.yaInicioLaCita(visita.fecha_inicio_cita)) {
      throw ApiException.solicitudInvalida(
        'La cita ya inicio y no se puede editar desde el formulario',
        crearErrorCampo(
          'fecha_inicio_cita',
          'Una vez iniciada la cita solo puedes registrar el resultado o la inasistencia',
        ),
      );
    }
  }

  private validarPuedeConfirmar(visita: {
    es_activo_cita: boolean;
    estado_cita: EstadoCita;
    fecha_inicio_cita: string;
  }) {
    this.validarCitaActivaNoCerrada(
      visita,
      'Solo puedes confirmar citas activas',
      'Solo puedes confirmar citas activas',
    );

    if (visita.estado_cita !== 'pendiente') {
      throw ApiException.solicitudInvalida(
        'Solo las citas pendientes se pueden confirmar',
        crearErrorCampo(
          'estado_cita',
          'Solo las citas pendientes se pueden confirmar',
        ),
      );
    }

    if (this.yaInicioLaCita(visita.fecha_inicio_cita)) {
      throw ApiException.solicitudInvalida(
        'La cita ya inicio y ya no se puede confirmar',
        crearErrorCampo(
          'estado_cita',
          'Una vez iniciada la cita debes registrar si fue realizada o si hubo inasistencia',
        ),
      );
    }
  }

  private validarPuedeCancelar(visita: {
    es_activo_cita: boolean;
    estado_cita: EstadoCita;
    fecha_inicio_cita: string;
  }) {
    this.validarCitaActivaNoCerrada(
      visita,
      'Solo puedes cancelar citas activas',
      'Solo puedes cancelar citas activas',
    );

    if (!['pendiente', 'confirmada'].includes(visita.estado_cita)) {
      throw ApiException.solicitudInvalida(
        'Solo las citas pendientes o confirmadas se pueden cancelar',
        crearErrorCampo(
          'estado_cita',
          'Solo las citas pendientes o confirmadas se pueden cancelar',
        ),
      );
    }

    if (this.yaInicioLaCita(visita.fecha_inicio_cita)) {
      throw ApiException.solicitudInvalida(
        'La cita ya inicio y ya no se puede cancelar',
        crearErrorCampo(
          'estado_cita',
          'Solo puedes cancelar la cita antes de que comience',
        ),
      );
    }
  }

  private validarPuedeMarcarResultado(
    visita: {
      es_activo_cita: boolean;
      estado_cita: EstadoCita;
      fecha_inicio_cita: string;
    },
    estadoResultado: 'realizada' | 'no_asistio_cliente' | 'no_asistio_asesor',
  ) {
    this.validarCitaActivaNoCerrada(
      visita,
      'Solo puedes cerrar citas activas',
      'Solo puedes cerrar citas activas',
    );

    if (!['pendiente', 'confirmada'].includes(visita.estado_cita)) {
      throw ApiException.solicitudInvalida(
        'La cita ya no admite un nuevo resultado',
        crearErrorCampo(
          'estado_cita',
          'La cita ya no admite un nuevo resultado',
        ),
      );
    }

    if (!this.yaInicioLaCita(visita.fecha_inicio_cita)) {
      const etiquetaAccion =
        estadoResultado === 'realizada'
          ? 'marcarla como realizada'
          : 'registrar la inasistencia';

      throw ApiException.solicitudInvalida(
        'La cita aun no puede cerrarse',
        crearErrorCampo(
          'estado_cita',
          `Debes esperar a que llegue la fecha y hora programadas para ${etiquetaAccion}`,
        ),
      );
    }
  }

  private validarPuedeReactivar(visita: { estado_cita: EstadoCita }) {
    if (
      !['cancelada', 'no_asistio_cliente', 'no_asistio_asesor'].includes(
        visita.estado_cita,
      )
    ) {
      throw ApiException.solicitudInvalida(
        'Solo puedes reactivar citas canceladas o con inasistencia registrada',
        crearErrorCampo(
          'estado_cita',
          'Solo puedes reactivar citas canceladas o con inasistencia registrada',
        ),
      );
    }
  }

  private validarCitaActivaNoCerrada(
    visita: {
      es_activo_cita: boolean;
      estado_cita: EstadoCita;
    },
    mensaje: string,
    mensajeCampo: string,
  ) {
    if (!visita.es_activo_cita || ESTADOS_FINALES.has(visita.estado_cita)) {
      throw ApiException.solicitudInvalida(
        mensaje,
        crearErrorCampo('estado_cita', mensajeCampo),
      );
    }
  }

  private yaInicioLaCita(fechaInicioCita: string) {
    return Date.now() >= new Date(fechaInicioCita).getTime();
  }

  private obtenerFechaHoraActualUtc() {
    return new Date().toISOString();
  }

  private normalizarTextoOpcional(valor?: string | null) {
    if (!valor) {
      return null;
    }

    const texto = normalizarTextoEspacios(valor);
    return texto || null;
  }
}
