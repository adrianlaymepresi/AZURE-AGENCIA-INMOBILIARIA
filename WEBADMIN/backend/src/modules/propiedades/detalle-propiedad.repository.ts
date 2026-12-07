import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  ActualizarDetallePropiedad,
  CrearDetallePropiedad,
  DetallePropiedadRegistro,
  PropiedadResumenDuplicado,
} from './interfaces/propiedad.interface';

@Injectable()
export class DetallePropiedadRepository extends BaseRepository<
  DetallePropiedadRegistro,
  CrearDetallePropiedad,
  ActualizarDetallePropiedad
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'detallepropiedad', 'id_detalle');
  }

  async obtenerPorIdPropiedad(idPropiedad: string) {
    const { data, error } = await this.tabla()
      .select('*')
      .eq('id_propiedad', idPropiedad)
      .maybeSingle();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data;
  }

  async actualizarPorIdPropiedad(
    idPropiedad: string,
    datos: ActualizarDetallePropiedad,
  ) {
    const { data, error } = await this.tabla()
      .update(datos)
      .eq('id_propiedad', idPropiedad)
      .select()
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data as DetallePropiedadRegistro;
  }

  async buscarDuplicadoPorCatastralUbicacion(
    codigoCatastralPropiedad: string,
    pisoPropiedad: string | null,
    numeroUnidadPropiedad: string | null,
    idPropiedadActual?: string,
  ): Promise<PropiedadResumenDuplicado | null> {
    const { data: propiedades, error: errorPropiedades } =
      await this.supabaseService.cliente
        .from('propiedad')
        .select(
          'id_propiedad, codigo_publico_propiedad, codigo_catastral_propiedad, titulo_propiedad',
        )
        .eq('codigo_catastral_propiedad', codigoCatastralPropiedad);

    if (errorPropiedades) {
      throw ApiException.desdeSupabase(errorPropiedades);
    }

    const propiedadesNormalizadas = (propiedades ??
      []) as PropiedadResumenDuplicado[];
    const idsPropiedad = propiedadesNormalizadas
      .map((propiedad) => propiedad.id_propiedad)
      .filter(Boolean);

    if (idsPropiedad.length === 0) {
      return null;
    }

    let consulta = this.supabaseService.cliente
      .from('detallepropiedad')
      .select('id_propiedad')
      .in('id_propiedad', idsPropiedad);

    consulta = pisoPropiedad
      ? consulta.eq('piso_propiedad', pisoPropiedad)
      : consulta.is('piso_propiedad', null);
    consulta = numeroUnidadPropiedad
      ? consulta.eq('numero_unidad_propiedad', numeroUnidadPropiedad)
      : consulta.is('numero_unidad_propiedad', null);

    if (idPropiedadActual) {
      consulta = consulta.neq('id_propiedad', idPropiedadActual);
    }

    const { data: detalles, error: errorDetalles } = await consulta.limit(1);

    if (errorDetalles) {
      throw ApiException.desdeSupabase(errorDetalles);
    }

    const detalle = (detalles ?? []) as Array<{ id_propiedad: string }>;
    const primeraCoincidencia = detalle[0];

    if (!primeraCoincidencia) {
      return null;
    }

    return (
      propiedadesNormalizadas.find(
        (propiedad) =>
          propiedad.id_propiedad === primeraCoincidencia.id_propiedad,
      ) ?? null
    );
  }
}
