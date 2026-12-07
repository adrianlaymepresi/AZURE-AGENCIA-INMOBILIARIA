import { Injectable } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { ROLES_SISTEMA } from '../../common/constants/roles.constant';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import { RespuestaPaginada } from '../../common/interfaces/respuesta-paginada.interface';
import {
  crearMetadatosPaginacion,
  normalizarPaginacion,
  paginarColeccion,
} from '../../common/utils/paginacion.util';
import { BuscarAsesoresVisitaDto } from './dto/buscar-asesores-visita.dto';
import { BuscarClientesVisitaDto } from './dto/buscar-clientes-visita.dto';
import { BuscarPropiedadesAsesorVisitaDto } from './dto/buscar-propiedades-asesor-visita.dto';
import { BuscarPropiedadesVisitaMovilDto } from './dto/buscar-propiedades-visita-movil.dto';
import {
  ActualizarVisita,
  AsesorRelacionCita,
  ClienteRelacionCita,
  CrearVisita,
  EstadoCita,
  OpcionDisponibilidadVisita,
  PropiedadRelacionCita,
  VisitaRegistro,
} from './interfaces/visita.interface';

const COLUMNAS_VISITA_COMPLETA = `
  id_cita,
  id_propiedad,
  id_cliente,
  id_usuario_asesor,
  fecha_inicio_cita,
  fecha_fin_cita,
  duracion_minutos_cita,
  lugar_encuentro_cita,
  estado_cita,
  nota_cita,
  motivo_cancelacion_cita,
  observacion_resultado_cita,
  recordatorio_minutos_cita,
  es_activo_cita,
  created_at,
  updated_at,
  propiedad(
    id_propiedad,
    id_usuario_colocador,
    codigo_publico_propiedad,
    titulo_propiedad,
    estado_propiedad,
    es_activo_propiedad,
    direccion(
      id_direccion,
      departamento_direccion,
      ciudad_direccion,
      zona_direccion,
      calle_direccion,
      latitud_direccion,
      longitud_direccion
    ),
    propietario(
      id_propietario,
      ci_propietario,
      nombres_completo_propietario,
      apellidos_completo_propietario,
      telefono_propietario,
      correo_electronico_propietario
    )
  ),
  cliente(
    id_cliente,
    ci_cliente,
    nombres_completo_cliente,
    apellidos_completo_cliente,
    telefono_cliente,
    correo_electronico_cliente
  ),
  asesor:usuario!citavisita_id_usuario_asesor_fkey(
    id_usuario,
    nombre_usuario,
    empleado(
      id_empleado,
      ci_empleado,
      nombres_completo_empleado,
      apellidos_completo_empleado
    ),
    rol(nombre_rol)
  )
`;

const COLUMNAS_VISITA_MOVIL = `
  id_cita,
  id_propiedad,
  id_cliente,
  id_usuario_asesor,
  fecha_inicio_cita,
  fecha_fin_cita,
  duracion_minutos_cita,
  lugar_encuentro_cita,
  estado_cita,
  nota_cita,
  motivo_cancelacion_cita,
  observacion_resultado_cita,
  recordatorio_minutos_cita,
  es_activo_cita,
  created_at,
  updated_at,
  propiedad!inner(
    id_propiedad,
    id_usuario_colocador,
    codigo_publico_propiedad,
    codigo_catastral_propiedad,
    titulo_propiedad,
    estado_propiedad,
    es_activo_propiedad,
    direccion(
      id_direccion,
      departamento_direccion,
      ciudad_direccion,
      zona_direccion,
      calle_direccion,
      latitud_direccion,
      longitud_direccion
    ),
    propietario(
      id_propietario,
      ci_propietario,
      nombres_completo_propietario,
      apellidos_completo_propietario,
      telefono_propietario,
      correo_electronico_propietario
    )
  ),
  cliente(
    id_cliente,
    ci_cliente,
    nombres_completo_cliente,
    apellidos_completo_cliente,
    telefono_cliente,
    correo_electronico_cliente
  ),
  asesor:usuario!citavisita_id_usuario_asesor_fkey(
    id_usuario,
    nombre_usuario,
    empleado(
      id_empleado,
      ci_empleado,
      nombres_completo_empleado,
      apellidos_completo_empleado
    ),
    rol(nombre_rol)
  )
`;

interface FiltrosListadoVisitas {
  idsPropiedad?: string[];
  idsCliente?: string[];
  idsUsuarioAsesor?: string[];
  fechaInicioDesde?: string;
  fechaInicioHasta?: string;
}

interface FiltrosListadoMovil {
  fechaInicioDesde?: string;
  fechaInicioHasta?: string;
  estadoCita?: EstadoCita;
}

interface UsuarioConsultaVisita extends AsesorRelacionCita {
  es_activo_usuario: boolean;
  deleted_at?: string | null;
}

interface UsuarioConsultaVisitaCruda extends Omit<
  UsuarioConsultaVisita,
  'empleado' | 'rol'
> {
  empleado?: AsesorRelacionCita['empleado'] | AsesorRelacionCita['empleado'][];
  rol?: AsesorRelacionCita['rol'] | AsesorRelacionCita['rol'][];
}

interface PropiedadRelacionCitaCruda extends Omit<
  PropiedadRelacionCita,
  'direccion' | 'propietario'
> {
  direccion?:
    | PropiedadRelacionCita['direccion']
    | Array<PropiedadRelacionCita['direccion']>;
  propietario?:
    | PropiedadRelacionCita['propietario']
    | Array<PropiedadRelacionCita['propietario']>;
}

@Injectable()
export class VisitasRepository extends BaseRepository<
  VisitaRegistro,
  CrearVisita,
  ActualizarVisita
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'citavisita', 'id_cita');
  }

  async listarVisitas(
    paginacion: PaginacionQueryDto,
    filtros: FiltrosListadoVisitas = {},
  ) {
    const { pagina, limite, desde, hasta } = normalizarPaginacion(paginacion);
    let consulta = this.tabla().select(COLUMNAS_VISITA_COMPLETA, {
      count: 'exact',
    });
    const estadoRegistro =
      paginacion.estadoRegistro ??
      (paginacion.soloActivos === false ? 'todos' : 'activos');

    if (estadoRegistro === 'activos') {
      consulta = consulta.eq('es_activo_cita', true);
    }

    if (estadoRegistro === 'archivados') {
      consulta = consulta.eq('es_activo_cita', false);
    }

    if (filtros.idsPropiedad?.length) {
      consulta = consulta.in('id_propiedad', filtros.idsPropiedad);
    }

    if (filtros.idsCliente?.length) {
      consulta = consulta.in('id_cliente', filtros.idsCliente);
    }

    if (filtros.idsUsuarioAsesor?.length) {
      consulta = consulta.in('id_usuario_asesor', filtros.idsUsuarioAsesor);
    }

    if (filtros.fechaInicioDesde) {
      consulta = consulta.gte('fecha_inicio_cita', filtros.fechaInicioDesde);
    }

    if (filtros.fechaInicioHasta) {
      consulta = consulta.lte('fecha_inicio_cita', filtros.fechaInicioHasta);
    }

    const { data, error, count } = (await consulta
      .order('fecha_inicio_cita', {
        ascending: true,
      })
      .order('created_at', {
        ascending: false,
      })
      .range(desde, hasta)) as {
      data: VisitaRegistro[] | null;
      error: PostgrestError | null;
      count: number | null;
    };

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return {
      registros: data ?? [],
      paginacion: crearMetadatosPaginacion(pagina, limite, count ?? 0),
    };
  }

  async obtenerCompletaPorId(idCita: string) {
    const { data, error } = await this.tabla()
      .select(COLUMNAS_VISITA_COMPLETA)
      .eq('id_cita', idCita)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data as VisitaRegistro;
  }

  async listarVisitasDashboardDia(
    fechaInicioDesde: string,
    fechaInicioHasta: string,
  ) {
    const { data, error } = await this.tabla()
      .select(COLUMNAS_VISITA_COMPLETA)
      .gte('fecha_inicio_cita', fechaInicioDesde)
      .lte('fecha_inicio_cita', fechaInicioHasta)
      .order('fecha_inicio_cita', {
        ascending: true,
      })
      .order('created_at', {
        ascending: true,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async listarVisitasHoyAsesorColocador(
    idUsuarioAsesor: string,
    fechaInicioDesde: string,
    fechaInicioHasta: string,
  ) {
    const { data, error } = await this.tabla()
      .select(
        `
          id_cita,
          id_propiedad,
          id_cliente,
          id_usuario_asesor,
          fecha_inicio_cita,
          fecha_fin_cita,
          duracion_minutos_cita,
          lugar_encuentro_cita,
          estado_cita,
          nota_cita,
          motivo_cancelacion_cita,
          observacion_resultado_cita,
          recordatorio_minutos_cita,
          es_activo_cita,
          created_at,
          updated_at,
          propiedad!inner(
            id_propiedad,
            id_usuario_colocador,
            codigo_publico_propiedad,
            titulo_propiedad,
            estado_propiedad,
            es_activo_propiedad,
            direccion(
              id_direccion,
              departamento_direccion,
              ciudad_direccion,
              zona_direccion,
              calle_direccion,
              latitud_direccion,
              longitud_direccion
            )
          ),
          cliente(
            id_cliente,
            ci_cliente,
            nombres_completo_cliente,
            apellidos_completo_cliente,
            telefono_cliente,
            correo_electronico_cliente
          )
        `,
      )
      .eq('es_activo_cita', true)
      .eq('id_usuario_asesor', idUsuarioAsesor)
      .eq('propiedad.id_usuario_colocador', idUsuarioAsesor)
      .gte('fecha_inicio_cita', fechaInicioDesde)
      .lte('fecha_inicio_cita', fechaInicioHasta)
      .order('fecha_inicio_cita', {
        ascending: true,
      })
      .order('created_at', {
        ascending: true,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async listarConfirmadasVencidasAsesorColocadorAntesDe(
    idUsuarioAsesor: string,
    fechaFinAntesDe: string,
  ) {
    const { data, error } = await this.tabla()
      .select(
        `
          id_cita,
          id_usuario_asesor,
          estado_cita,
          es_activo_cita,
          fecha_fin_cita,
          propiedad!inner(
            id_propiedad,
            id_usuario_colocador
          )
        `,
      )
      .eq('estado_cita', 'confirmada')
      .eq('es_activo_cita', true)
      .eq('id_usuario_asesor', idUsuarioAsesor)
      .eq('propiedad.id_usuario_colocador', idUsuarioAsesor)
      .lt('fecha_fin_cita', fechaFinAntesDe)
      .limit(50);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []) as Pick<
      VisitaRegistro,
      'id_cita' | 'id_usuario_asesor' | 'estado_cita' | 'es_activo_cita'
    >[];
  }

  async listarVisitasAsesorColocador(
    idUsuarioAsesor: string,
    filtros: FiltrosListadoMovil = {},
  ) {
    let consulta = this.tabla()
      .select(COLUMNAS_VISITA_MOVIL)
      .eq('id_usuario_asesor', idUsuarioAsesor)
      .eq('propiedad.id_usuario_colocador', idUsuarioAsesor);

    if (filtros.fechaInicioDesde) {
      consulta = consulta.gte('fecha_inicio_cita', filtros.fechaInicioDesde);
    }

    if (filtros.fechaInicioHasta) {
      consulta = consulta.lte('fecha_inicio_cita', filtros.fechaInicioHasta);
    }

    if (filtros.estadoCita) {
      consulta = consulta.eq('estado_cita', filtros.estadoCita);
    }

    const { data, error } = await consulta
      .order('fecha_inicio_cita', {
        ascending: true,
      })
      .order('created_at', {
        ascending: true,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async listarConfirmadasVencidasAntesDe(inicioDiaOperativoUtc: string) {
    const { data, error } = await this.tabla()
      .select(COLUMNAS_VISITA_COMPLETA)
      .eq('estado_cita', 'confirmada')
      .eq('es_activo_cita', true)
      .lt('fecha_inicio_cita', inicioDiaOperativoUtc)
      .order('fecha_inicio_cita', {
        ascending: true,
      })
      .order('created_at', {
        ascending: true,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async buscarAsesores(
    consulta: BuscarAsesoresVisitaDto,
  ): Promise<RespuestaPaginada<AsesorRelacionCita>> {
    const { data, error } = await this.supabaseService.cliente
      .from('usuario')
      .select(
        'id_usuario, nombre_usuario, es_activo_usuario, deleted_at, empleado(id_empleado, ci_empleado, nombres_completo_empleado, apellidos_completo_empleado), rol(nombre_rol)',
      )
      .order('created_at', {
        ascending: false,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const termino = consulta.busqueda?.trim().toUpperCase() ?? '';
    const campoBusqueda = consulta.campoBusqueda ?? 'nombre';
    const asesores = ((data ?? []) as unknown as UsuarioConsultaVisitaCruda[])
      .map((usuario) => this.normalizarAsesor(usuario))
      .filter(
        (usuario) =>
          usuario.es_activo_usuario &&
          !usuario.deleted_at &&
          usuario.rol?.nombre_rol === ROLES_SISTEMA.ASESOR,
      )
      .filter((usuario) => {
        if (!termino) {
          return true;
        }

        const nombreCompleto = [
          usuario.empleado?.nombres_completo_empleado ?? '',
          usuario.empleado?.apellidos_completo_empleado ?? '',
          usuario.nombre_usuario ?? '',
        ]
          .join(' ')
          .toUpperCase();

        if (campoBusqueda === 'ci') {
          return (usuario.empleado?.ci_empleado ?? '').includes(termino);
        }

        return nombreCompleto.includes(termino);
      });

    return paginarColeccion(asesores, consulta);
  }

  async buscarIdsAsesores(busqueda: string, campoBusqueda: 'ci' | 'nombre') {
    const asesores = await this.buscarAsesores({
      busqueda,
      campoBusqueda,
      pagina: 1,
      limite: 50,
    });
    return asesores.registros.map((asesor) => asesor.id_usuario);
  }

  async obtenerAsesorPorId(idUsuarioAsesor: string) {
    const { data, error } = await this.supabaseService.cliente
      .from('usuario')
      .select(
        'id_usuario, nombre_usuario, es_activo_usuario, deleted_at, empleado(id_empleado, ci_empleado, nombres_completo_empleado, apellidos_completo_empleado), rol(nombre_rol)',
      )
      .eq('id_usuario', idUsuarioAsesor)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return this.normalizarAsesor(data);
  }

  async buscarIdsClientes(busqueda: string, campoBusqueda: 'ci' | 'nombre') {
    let consulta = this.supabaseService.cliente
      .from('cliente')
      .select('id_cliente');

    if (campoBusqueda === 'ci') {
      consulta = consulta.ilike('ci_cliente', `%${busqueda}%`);
    }

    if (campoBusqueda === 'nombre') {
      consulta = consulta.or(
        `nombres_completo_cliente.ilike.%${busqueda}%,apellidos_completo_cliente.ilike.%${busqueda}%`,
      );
    }

    const { data, error } = await consulta.limit(50);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []).map((cliente) => cliente.id_cliente as string);
  }

  async buscarClientes(
    consulta: BuscarClientesVisitaDto,
  ): Promise<RespuestaPaginada<ClienteRelacionCita>> {
    const { pagina, limite, desde, hasta } = normalizarPaginacion(consulta);
    let consultaClientes = this.supabaseService.cliente
      .from('cliente')
      .select(
        'id_cliente, ci_cliente, nombres_completo_cliente, apellidos_completo_cliente, telefono_cliente, correo_electronico_cliente, es_activo_cliente, deleted_at',
        {
          count: 'exact',
        },
      )
      .eq('es_activo_cliente', true)
      .is('deleted_at', null)
      .order('fecha_registro_cliente', {
        ascending: false,
      });

    const termino = consulta.busqueda?.trim();
    if (termino) {
      if ((consulta.campoBusqueda ?? 'nombre') === 'ci') {
        consultaClientes = consultaClientes.ilike('ci_cliente', `%${termino}%`);
      } else {
        consultaClientes = consultaClientes.or(
          `nombres_completo_cliente.ilike.%${termino}%,apellidos_completo_cliente.ilike.%${termino}%`,
        );
      }
    }

    const { data, error, count } = (await consultaClientes.range(
      desde,
      hasta,
    )) as {
      data: ClienteRelacionCita[] | null;
      error: PostgrestError | null;
      count: number | null;
    };

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return {
      registros: data ?? [],
      paginacion: crearMetadatosPaginacion(pagina, limite, count ?? 0),
    };
  }

  async buscarIdsPropiedades(
    busqueda: string,
    campoBusqueda: 'titulo' | 'codigo',
  ) {
    let consulta = this.supabaseService.cliente
      .from('propiedad')
      .select('id_propiedad');

    if (campoBusqueda === 'titulo') {
      consulta = consulta.ilike('titulo_propiedad', `%${busqueda}%`);
    }

    if (campoBusqueda === 'codigo') {
      consulta = consulta.or(
        `codigo_publico_propiedad.ilike.%${busqueda}%,codigo_catastral_propiedad.ilike.%${busqueda}%`,
      );
    }

    const { data, error } = await consulta.limit(50);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []).map((propiedad) => propiedad.id_propiedad as string);
  }

  async buscarPropiedadesAsesor(
    consulta: BuscarPropiedadesAsesorVisitaDto,
  ): Promise<RespuestaPaginada<PropiedadRelacionCita>> {
    const { data, error } = await this.supabaseService.cliente
      .from('propiedad')
      .select(
        `id_propiedad, codigo_publico_propiedad, codigo_catastral_propiedad, titulo_propiedad, estado_propiedad, es_activo_propiedad, direccion(
          id_direccion,
          departamento_direccion,
          ciudad_direccion,
          zona_direccion,
          calle_direccion,
          latitud_direccion,
          longitud_direccion
        ), propietario(
          id_propietario,
          ci_propietario,
          nombres_completo_propietario,
          apellidos_completo_propietario,
          telefono_propietario,
          correo_electronico_propietario
        )`,
      )
      .eq('es_activo_propiedad', true)
      .eq('estado_propiedad', 'disponible')
      .or(
        `id_usuario_captador.eq.${consulta.id_usuario_asesor},id_usuario_colocador.eq.${consulta.id_usuario_asesor}`,
      )
      .order('created_at', {
        ascending: false,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const termino = consulta.busqueda?.trim().toUpperCase() ?? '';
    const campoBusqueda = consulta.campoBusqueda ?? 'titulo';
    const propiedades = (data ?? [])
      .map((propiedad) =>
        this.normalizarPropiedadRelacion(
          propiedad as unknown as PropiedadRelacionCitaCruda,
        ),
      )
      .filter((propiedad) => {
        if (!termino) {
          return true;
        }

        if (campoBusqueda === 'titulo') {
          return propiedad.titulo_propiedad.toUpperCase().includes(termino);
        }

        return [
          propiedad.codigo_publico_propiedad,
          propiedad.codigo_catastral_propiedad ?? '',
        ]
          .join(' ')
          .toUpperCase()
          .includes(termino);
      });

    return paginarColeccion(propiedades, consulta);
  }

  async buscarPropiedadesColocadorMovil(
    idUsuarioColocador: string,
    consulta: BuscarPropiedadesVisitaMovilDto,
  ): Promise<RespuestaPaginada<PropiedadRelacionCita>> {
    const { data, error } = await this.supabaseService.cliente
      .from('propiedad')
      .select(
        `id_propiedad, id_usuario_colocador, codigo_publico_propiedad, codigo_catastral_propiedad, titulo_propiedad, estado_propiedad, es_activo_propiedad, direccion(
          id_direccion,
          departamento_direccion,
          ciudad_direccion,
          zona_direccion,
          calle_direccion,
          latitud_direccion,
          longitud_direccion
        ), propietario(
          id_propietario,
          ci_propietario,
          nombres_completo_propietario,
          apellidos_completo_propietario,
          telefono_propietario,
          correo_electronico_propietario
        )`,
      )
      .eq('es_activo_propiedad', true)
      .eq('estado_propiedad', 'disponible')
      .eq('id_usuario_colocador', idUsuarioColocador)
      .order('created_at', {
        ascending: false,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const termino = consulta.busqueda?.trim().toUpperCase() ?? '';
    const campoBusqueda = consulta.campoBusqueda ?? 'titulo';
    const propiedades = (data ?? [])
      .map((propiedad) =>
        this.normalizarPropiedadRelacion(
          propiedad as unknown as PropiedadRelacionCitaCruda,
        ),
      )
      .filter((propiedad) => {
        if (!termino) {
          return true;
        }

        if (campoBusqueda === 'titulo') {
          return propiedad.titulo_propiedad.toUpperCase().includes(termino);
        }

        return [
          propiedad.codigo_publico_propiedad,
          propiedad.codigo_catastral_propiedad ?? '',
        ]
          .join(' ')
          .toUpperCase()
          .includes(termino);
      });

    return paginarColeccion(propiedades, consulta);
  }

  async buscarDisponibilidadDia(
    idPropiedad: string | undefined,
    idUsuarioAsesor: string,
    fechaInicioDesde: string,
    fechaInicioHasta: string,
    idCitaExcluir?: string,
  ) {
    let consulta = this.tabla()
      .select(
        `
          id_cita,
          id_propiedad,
          id_usuario_asesor,
          fecha_inicio_cita,
          fecha_fin_cita,
          estado_cita,
          propiedad(
            id_propiedad,
            codigo_publico_propiedad,
            titulo_propiedad
          )
        `,
      )
      .eq('es_activo_cita', true)
      .in('estado_cita', ['pendiente', 'confirmada'])
      .gte('fecha_inicio_cita', fechaInicioDesde)
      .lte('fecha_inicio_cita', fechaInicioHasta)
      .order('fecha_inicio_cita', {
        ascending: true,
      });

    if (idPropiedad) {
      consulta = consulta.or(
        `id_propiedad.eq.${idPropiedad},id_usuario_asesor.eq.${idUsuarioAsesor}`,
      );
    } else {
      consulta = consulta.eq('id_usuario_asesor', idUsuarioAsesor);
    }

    if (idCitaExcluir) {
      consulta = consulta.neq('id_cita', idCitaExcluir);
    }

    const { data, error } = await consulta;

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []) as OpcionDisponibilidadVisita[];
  }

  async buscarCrucesActivos(
    idPropiedad: string,
    idUsuarioAsesor: string,
    fechaInicioCita: string,
    fechaFinCita: string,
    idCitaExcluir?: string,
  ) {
    let consulta = this.tabla()
      .select(COLUMNAS_VISITA_COMPLETA)
      .eq('es_activo_cita', true)
      .in('estado_cita', ['pendiente', 'confirmada'])
      .lt('fecha_inicio_cita', fechaFinCita)
      .gt('fecha_fin_cita', fechaInicioCita)
      .or(
        `id_propiedad.eq.${idPropiedad},id_usuario_asesor.eq.${idUsuarioAsesor}`,
      );

    if (idCitaExcluir) {
      consulta = consulta.neq('id_cita', idCitaExcluir);
    }

    const { data, error } = await consulta.limit(20);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async marcarNoAsistioAsesorMasivo(
    idsCita: string[],
    updatedAt: string,
    observacionResultado: string,
  ) {
    if (idsCita.length === 0) {
      return [];
    }

    const { data, error } = await this.tabla()
      .update({
        estado_cita: 'no_asistio_asesor',
        es_activo_cita: false,
        motivo_cancelacion_cita: null,
        observacion_resultado_cita: observacionResultado,
        updated_at: updatedAt,
      })
      .in('id_cita', idsCita)
      .eq('estado_cita', 'confirmada')
      .eq('es_activo_cita', true)
      .select('id_cita');

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []).map((item) => item.id_cita);
  }

  private normalizarAsesor(
    asesor: UsuarioConsultaVisitaCruda,
  ): UsuarioConsultaVisita {
    return {
      ...asesor,
      empleado: Array.isArray(asesor.empleado)
        ? (asesor.empleado[0] ?? null)
        : (asesor.empleado ?? null),
      rol: Array.isArray(asesor.rol)
        ? (asesor.rol[0] ?? null)
        : (asesor.rol ?? null),
    };
  }

  private normalizarPropiedadRelacion(
    propiedad: PropiedadRelacionCitaCruda,
  ): PropiedadRelacionCita {
    return {
      ...propiedad,
      direccion: Array.isArray(propiedad.direccion)
        ? (propiedad.direccion[0] ?? null)
        : (propiedad.direccion ?? null),
      propietario: Array.isArray(propiedad.propietario)
        ? (propiedad.propietario[0] ?? null)
        : (propiedad.propietario ?? null),
    };
  }
}
