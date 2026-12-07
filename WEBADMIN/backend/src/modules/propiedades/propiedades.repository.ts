import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import { paginarColeccion } from '../../common/utils/paginacion.util';
import { ListarPropiedadesMovilDto } from './dto/listar-propiedades-movil.dto';
import {
  ActualizarPropiedad,
  CrearPropiedad,
  DetallePropiedadRegistro,
  PropiedadRegistro,
  PropiedadRegistroCruda,
  TipoOperacionPropiedad,
} from './interfaces/propiedad.interface';

const COLUMNAS_PROPIEDAD_COMPLETA = `
  id_propiedad,
  id_direccion,
  id_propietario,
  codigo_publico_propiedad,
  codigo_catastral_propiedad,
  titulo_propiedad,
  descripcion_propiedad,
  precio_publicado_propiedad,
  superficie_propiedad,
  tipo_operacion_propiedad,
  estado_propiedad,
  id_usuario_captador,
  id_usuario_colocador,
  fecha_captacion_propiedad,
  fecha_publicacion_propiedad,
  fecha_cierre_propiedad,
  porcentaje_captacion_propiedad,
  porcentaje_colocacion_propiedad,
  porcentaje_ganancia_empresa_propiedad,
  es_activo_propiedad,
  created_at,
  updated_at,
  deleted_at,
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
  ),
  captador:usuario!propiedad_id_usuario_captador_fkey(
    id_usuario,
    nombre_usuario,
    empleado(
      ci_empleado,
      nombres_completo_empleado,
      apellidos_completo_empleado
    ),
    rol(nombre_rol)
  ),
  colocador:usuario!propiedad_id_usuario_colocador_fkey(
    id_usuario,
    nombre_usuario,
    empleado(
      ci_empleado,
      nombres_completo_empleado,
      apellidos_completo_empleado
    ),
    rol(nombre_rol)
  ),
  detallepropiedad(*)
`;

const COLUMNAS_PROPIEDAD_MOVIL = `
  id_propiedad,
  codigo_publico_propiedad,
  codigo_catastral_propiedad,
  titulo_propiedad,
  precio_publicado_propiedad,
  tipo_operacion_propiedad,
  estado_propiedad,
  id_usuario_colocador,
  es_activo_propiedad,
  deleted_at,
  direccion(
    id_direccion,
    departamento_direccion,
    ciudad_direccion,
    zona_direccion,
    calle_direccion,
    latitud_direccion,
    longitud_direccion
  )
`;

@Injectable()
export class PropiedadesRepository extends BaseRepository<
  PropiedadRegistro,
  CrearPropiedad,
  ActualizarPropiedad
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'propiedad', 'id_propiedad');
  }

  async listarPropiedades(paginacion: PaginacionQueryDto) {
    const camposBusqueda: Record<string, string> = {
      codigo_publico: 'codigo_publico_propiedad',
      codigo_catastral: 'codigo_catastral_propiedad',
      titulo: 'titulo_propiedad',
      operacion: 'tipo_operacion_propiedad',
      estado: 'estado_propiedad',
    };
    const campoBusqueda =
      camposBusqueda[paginacion.campoBusqueda ?? 'codigo_publico'] ??
      'codigo_publico_propiedad';

    const respuesta = await this.listarPaginado({
      paginacion,
      columnas: COLUMNAS_PROPIEDAD_COMPLETA,
      busqueda: paginacion.busqueda
        ? { campo: campoBusqueda, valor: paginacion.busqueda }
        : undefined,
      campoActivo: 'es_activo_propiedad',
      campoEliminado: 'deleted_at',
      ordenPor: 'created_at',
      ascendente: false,
    });

    return {
      ...respuesta,
      registros: respuesta.registros.map((registro) =>
        this.normalizarPropiedad(registro),
      ),
    };
  }

  async obtenerCompletaPorId(idPropiedad: string) {
    const { data, error } = await this.tabla()
      .select(COLUMNAS_PROPIEDAD_COMPLETA)
      .eq('id_propiedad', idPropiedad)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return this.normalizarPropiedad(data as PropiedadRegistroCruda);
  }

  async listarPropiedadesMovil(
    idUsuarioAsesor: string,
    consulta: ListarPropiedadesMovilDto,
  ) {
    const { data, error } = await this.tabla()
      .select(COLUMNAS_PROPIEDAD_MOVIL)
      .eq('es_activo_propiedad', true)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const busqueda = consulta.busqueda?.trim().toUpperCase() ?? '';
    const propiedades = ((data ?? []) as PropiedadRegistroCruda[])
      .map((registro) => this.normalizarPropiedad(registro))
      .filter((propiedad) => {
        const latitud = propiedad.direccion?.latitud_direccion;
        const longitud = propiedad.direccion?.longitud_direccion;

        return (
          propiedad.estado_propiedad === 'disponible' &&
          latitud !== null &&
          latitud !== undefined &&
          longitud !== null &&
          longitud !== undefined
        );
      })
      .filter((propiedad) => {
        if (!busqueda) {
          return true;
        }

        const direccion = propiedad.direccion;
        const texto = [
          propiedad.codigo_publico_propiedad,
          propiedad.codigo_catastral_propiedad ?? '',
          propiedad.titulo_propiedad,
          direccion?.zona_direccion ?? '',
          direccion?.calle_direccion ?? '',
          direccion?.ciudad_direccion ?? '',
        ]
          .join(' ')
          .toUpperCase();

        return texto.includes(busqueda);
      })
      .sort((a, b) => {
        const prioridadA = a.id_usuario_colocador === idUsuarioAsesor ? 0 : 1;
        const prioridadB = b.id_usuario_colocador === idUsuarioAsesor ? 0 : 1;

        if (prioridadA !== prioridadB) {
          return prioridadA - prioridadB;
        }

        return a.titulo_propiedad.localeCompare(b.titulo_propiedad);
      })
      .map((propiedad) => ({
        ...propiedad,
        es_colocador_actual: propiedad.id_usuario_colocador === idUsuarioAsesor,
      }));

    return paginarColeccion(propiedades, {
      pagina: consulta.pagina ?? 1,
      limite: consulta.limite ?? 5,
    });
  }

  async buscarParaCopiar(codigo: string) {
    const patron = `%${codigo}%`;
    const [porCodigoPublico, porCodigoCatastral] = await Promise.all([
      this.tabla()
        .select(COLUMNAS_PROPIEDAD_COMPLETA)
        .ilike('codigo_publico_propiedad', patron)
        .order('created_at', { ascending: false })
        .limit(10),
      this.tabla()
        .select(COLUMNAS_PROPIEDAD_COMPLETA)
        .ilike('codigo_catastral_propiedad', patron)
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    if (porCodigoPublico.error) {
      throw ApiException.desdeSupabase(porCodigoPublico.error);
    }

    if (porCodigoCatastral.error) {
      throw ApiException.desdeSupabase(porCodigoCatastral.error);
    }

    const registros = [
      ...(porCodigoPublico.data ?? []),
      ...(porCodigoCatastral.data ?? []),
    ] as PropiedadRegistroCruda[];
    const unicos = new Map<string, PropiedadRegistro>();

    registros.forEach((registro) => {
      unicos.set(registro.id_propiedad, this.normalizarPropiedad(registro));
    });

    return Array.from(unicos.values()).slice(0, 10);
  }

  async generarCodigoPublico(tipoOperacion: TipoOperacionPropiedad) {
    const codigoDesdeRpc =
      await this.generarCodigoPublicoDesdeRpc(tipoOperacion);

    if (codigoDesdeRpc) {
      return codigoDesdeRpc;
    }

    return this.generarCodigoPublicoDesdeRegistros(tipoOperacion);
  }

  private async generarCodigoPublicoDesdeRpc(
    tipoOperacion: TipoOperacionPropiedad,
  ): Promise<string | null> {
    const respuestaRpc = await this.supabaseService.cliente.rpc(
      'generar_codigo_publico_propiedad',
      {
        tipo_operacion_param: tipoOperacion,
      },
    );
    const data = respuestaRpc.data as unknown;
    const error = respuestaRpc.error;

    if (error) {
      const mensaje = error.message.toLowerCase();
      const funcionNoDisponible =
        error.code === 'PGRST202' ||
        error.code === '42883' ||
        mensaje.includes('function') ||
        mensaje.includes('generar_codigo_publico_propiedad');

      if (funcionNoDisponible) {
        return null;
      }

      throw ApiException.desdeSupabase(error);
    }

    return typeof data === 'string' && data ? data : null;
  }

  private async generarCodigoPublicoDesdeRegistros(
    tipoOperacion: TipoOperacionPropiedad,
  ) {
    const prefijoPorTipo: Record<TipoOperacionPropiedad, string> = {
      venta: 'VENTA',
      alquiler: 'ALQUILER',
      anticretico: 'ANTICRETICO',
    };
    const prefijo = prefijoPorTipo[tipoOperacion];
    const { data, error } = await this.tabla()
      .select('codigo_publico_propiedad')
      .ilike('codigo_publico_propiedad', `${prefijo}-%`);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const ultimoNumero = (data ?? []).reduce((maximo, registro) => {
      const coincidencia = registro.codigo_publico_propiedad.match(
        new RegExp(`^${prefijo}-(\\d+)$`),
      );

      if (!coincidencia) {
        return maximo;
      }

      const numero = Number(coincidencia[1]);
      return Number.isNaN(numero) ? maximo : Math.max(maximo, numero);
    }, 0);

    return `${prefijo}-${ultimoNumero + 1}`;
  }

  private normalizarPropiedad(
    registro: PropiedadRegistroCruda,
  ): PropiedadRegistro {
    const detalleCrudo = registro.detallepropiedad;
    const detallePropiedad: DetallePropiedadRegistro | null = Array.isArray(
      detalleCrudo,
    )
      ? (detalleCrudo[0] ?? null)
      : (detalleCrudo ?? null);

    return {
      ...registro,
      detallepropiedad: detallePropiedad,
    };
  }
}
