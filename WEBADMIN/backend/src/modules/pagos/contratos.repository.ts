import { Injectable } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  crearMetadatosPaginacion,
  normalizarPaginacion,
  paginarColeccion,
} from '../../common/utils/paginacion.util';
import {
  ContratoOperacionRegistro,
  ContratoOperacionRegistroCrudo,
  CrearContratoOperacion,
  ActualizarContratoOperacion,
  PropiedadRelacionContrato,
} from './interfaces/pago.interface';
import { BuscarPropiedadesContratoDto } from './dto/buscar-propiedades-contrato.dto';

const COLUMNAS_CONTRATO_COMPLETO = `
  id_contrato_operacion,
  id_propiedad,
  id_cliente,
  id_usuario_colocador,
  tipo_operacion_contrato,
  modalidad_pago_contrato,
  numero_cuotas_contrato,
  precio_cierre_contrato,
  fecha_inicio_contrato,
  fecha_fin_contrato,
  fecha_cierre_contrato,
  estado_contrato,
  observaciones_contrato,
  created_at,
  updated_at,
  propiedad(
    id_propiedad,
    codigo_publico_propiedad,
    codigo_catastral_propiedad,
    titulo_propiedad,
    precio_publicado_propiedad,
    tipo_operacion_propiedad,
    estado_propiedad,
    es_activo_propiedad,
    fecha_cierre_propiedad,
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
    colocador:usuario!propiedad_id_usuario_colocador_fkey(
      id_usuario,
      nombre_usuario,
      empleado(
        ci_empleado,
        nombres_completo_empleado,
        apellidos_completo_empleado
      ),
      rol(nombre_rol)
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
  colocador:usuario!contratooperacion_id_usuario_colocador_fkey(
    id_usuario,
    nombre_usuario,
    empleado(
      ci_empleado,
      nombres_completo_empleado,
      apellidos_completo_empleado
    ),
    rol(nombre_rol)
  )
`;

@Injectable()
export class ContratosRepository extends BaseRepository<
  ContratoOperacionRegistro,
  CrearContratoOperacion,
  ActualizarContratoOperacion
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'contratooperacion', 'id_contrato_operacion');
  }

  async listarContratos(paginacion: PaginacionQueryDto) {
    const { pagina, limite, desde, hasta } = normalizarPaginacion(paginacion);
    const campoBusqueda = paginacion.campoBusqueda ?? 'codigo_publico';
    let consulta = this.tabla().select(COLUMNAS_CONTRATO_COMPLETO, {
      count: 'exact',
    });

    if (paginacion.busqueda) {
      const termino = paginacion.busqueda.trim();
      const idsPropiedad = await this.buscarIdsPropiedadPorContrato(
        termino,
        campoBusqueda,
      );

      if (idsPropiedad.length === 0) {
        return {
          registros: [],
          paginacion: crearMetadatosPaginacion(pagina, limite, 0),
        };
      }

      consulta = consulta.in('id_propiedad', idsPropiedad);
    }

    const { data, error, count } = (await consulta
      .order('created_at', {
        ascending: false,
      })
      .range(desde, hasta)) as {
      data: ContratoOperacionRegistroCrudo[] | null;
      error: PostgrestError | null;
      count: number | null;
    };

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return {
      registros: (data ?? []).map((registro) =>
        this.normalizarContrato(registro),
      ),
      paginacion: crearMetadatosPaginacion(pagina, limite, count ?? 0),
    };
  }

  async obtenerCompletoPorId(idContrato: string) {
    const { data, error } = await this.tabla()
      .select(COLUMNAS_CONTRATO_COMPLETO)
      .eq('id_contrato_operacion', idContrato)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return this.normalizarContrato(data as ContratoOperacionRegistroCrudo);
  }

  async existeContratoPorPropiedad(
    idPropiedad: string,
    idContratoExcluir?: string,
  ) {
    let consulta = this.tabla()
      .select('id_contrato_operacion')
      .eq('id_propiedad', idPropiedad);

    if (idContratoExcluir) {
      consulta = consulta.neq('id_contrato_operacion', idContratoExcluir);
    }

    const { data, error } = await consulta.limit(1);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []).length > 0;
  }

  async obtenerContratoPorPropiedad(idPropiedad: string) {
    const { data, error } = await this.tabla()
      .select(COLUMNAS_CONTRATO_COMPLETO)
      .eq('id_propiedad', idPropiedad)
      .limit(1)
      .maybeSingle();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    if (!data) {
      return null;
    }

    return this.normalizarContrato(data);
  }

  async listarResumenPagosPorContratos(idsContrato: string[]) {
    if (idsContrato.length === 0) {
      return [];
    }

    const { data, error } = await this.supabaseService.cliente
      .from('pago')
      .select('id_contrato_operacion, numero_cuota_pago, estado_pago')
      .in('id_contrato_operacion', idsContrato);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []) as Array<{
      id_contrato_operacion: string;
      numero_cuota_pago: number;
      estado_pago: 'pendiente' | 'pagado' | 'vencido' | 'anulado';
    }>;
  }

  async buscarPropiedadesDisponibles(consulta: BuscarPropiedadesContratoDto) {
    const { data, error } = await this.supabaseService.cliente
      .from('propiedad')
      .select(
        `id_propiedad, codigo_publico_propiedad, codigo_catastral_propiedad, titulo_propiedad, precio_publicado_propiedad, tipo_operacion_propiedad, estado_propiedad, es_activo_propiedad, fecha_cierre_propiedad, colocador:usuario!propiedad_id_usuario_colocador_fkey(
          id_usuario,
          nombre_usuario,
          empleado(
            ci_empleado,
            nombres_completo_empleado,
            apellidos_completo_empleado
          ),
          rol(nombre_rol)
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
      .not('id_usuario_colocador', 'is', null)
      .order('created_at', {
        ascending: false,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const idsContratados = new Set(
      (
        await this.listar({
          columnas: 'id_propiedad',
        })
      ).map((contrato) => contrato.id_propiedad),
    );

    const termino = consulta.busqueda?.trim().toUpperCase() ?? '';
    const campo = consulta.campoBusqueda ?? 'codigo_publico';
    const propiedades = ((data ?? []) as unknown as PropiedadRelacionContrato[])
      .filter((propiedad) => !idsContratados.has(propiedad.id_propiedad))
      .filter((propiedad) => {
        if (!termino) {
          return true;
        }

        if (campo === 'codigo_publico') {
          return propiedad.codigo_publico_propiedad
            .toUpperCase()
            .includes(termino);
        }

        if (campo === 'codigo_catastral') {
          return (propiedad.codigo_catastral_propiedad ?? '')
            .toUpperCase()
            .includes(termino);
        }

        if (campo === 'titulo') {
          return propiedad.titulo_propiedad.toUpperCase().includes(termino);
        }

        const propietario = propiedad.propietario
          ? [
              propiedad.propietario.ci_propietario,
              propiedad.propietario.nombres_completo_propietario,
              propiedad.propietario.apellidos_completo_propietario,
            ]
              .join(' ')
              .toUpperCase()
          : '';

        return propietario.includes(termino);
      });

    return paginarColeccion(propiedades, consulta);
  }

  private async buscarIdsPropiedadPorContrato(
    termino: string,
    campoBusqueda: string,
  ) {
    const { data, error } = await this.supabaseService.cliente
      .from('propiedad')
      .select(
        'id_propiedad, codigo_publico_propiedad, codigo_catastral_propiedad, titulo_propiedad, propietario(ci_propietario, nombres_completo_propietario, apellidos_completo_propietario)',
      );

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const patron = termino.toUpperCase();
    const propiedades = (data ?? []) as Array<{
      id_propiedad: string;
      codigo_publico_propiedad: string;
      codigo_catastral_propiedad: string | null;
      titulo_propiedad: string;
      propietario?:
        | {
            ci_propietario: string;
            nombres_completo_propietario: string;
            apellidos_completo_propietario: string;
          }
        | Array<{
            ci_propietario: string;
            nombres_completo_propietario: string;
            apellidos_completo_propietario: string;
          }>
        | null;
    }>;

    return propiedades
      .filter((propiedad) => {
        const propietario = Array.isArray(propiedad.propietario)
          ? (propiedad.propietario[0] ?? null)
          : (propiedad.propietario ?? null);

        if (campoBusqueda === 'codigo_publico') {
          return propiedad.codigo_publico_propiedad
            .toUpperCase()
            .includes(patron);
        }

        if (campoBusqueda === 'codigo_catastral') {
          return (propiedad.codigo_catastral_propiedad ?? '')
            .toUpperCase()
            .includes(patron);
        }

        if (campoBusqueda === 'titulo') {
          return propiedad.titulo_propiedad.toUpperCase().includes(patron);
        }

        const resumenPropietario = propietario
          ? [
              propietario.ci_propietario,
              propietario.nombres_completo_propietario,
              propietario.apellidos_completo_propietario,
            ]
              .join(' ')
              .toUpperCase()
          : '';

        return resumenPropietario.includes(patron);
      })
      .map((propiedad) => propiedad.id_propiedad)
      .slice(0, 80);
  }

  private normalizarContrato(
    registro: ContratoOperacionRegistroCrudo,
  ): ContratoOperacionRegistro {
    return {
      ...registro,
      propiedad: Array.isArray(registro.propiedad)
        ? (registro.propiedad[0] ?? null)
        : (registro.propiedad ?? null),
      cliente: Array.isArray(registro.cliente)
        ? (registro.cliente[0] ?? null)
        : (registro.cliente ?? null),
      colocador: Array.isArray(registro.colocador)
        ? (registro.colocador[0] ?? null)
        : (registro.colocador ?? null),
    };
  }
}
