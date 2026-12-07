import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  ActualizarDireccion,
  CrearDireccion,
  Direccion,
  DireccionExistenteResumen,
  DireccionReferenciaMapa,
  DireccionTextoSimilarResumen,
} from './interfaces/direccion.interface';

@Injectable()
export class DireccionesRepository extends BaseRepository<
  Direccion,
  CrearDireccion,
  ActualizarDireccion
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'direccion', 'id_direccion');
  }

  listarDirecciones(paginacion: PaginacionQueryDto) {
    const camposBusqueda: Record<string, string> = {
      departamento: 'departamento_direccion',
      ciudad: 'ciudad_direccion',
      zona: 'zona_direccion',
      calle: 'calle_direccion',
    };
    const campoBusqueda =
      camposBusqueda[paginacion.campoBusqueda ?? 'calle'] ?? 'calle_direccion';

    return this.listarPaginado({
      paginacion,
      busqueda: paginacion.busqueda
        ? { campo: campoBusqueda, valor: paginacion.busqueda }
        : undefined,
      ordenPor: 'created_at',
      ascendente: false,
    });
  }

  async buscarPorCoordenadas(
    latitudDireccion: number,
    longitudDireccion: number,
    idActual?: string,
  ): Promise<DireccionExistenteResumen | null> {
    let consulta = this.tabla()
      .select(
        'id_direccion, departamento_direccion, ciudad_direccion, zona_direccion, calle_direccion',
      )
      .eq('latitud_direccion', latitudDireccion)
      .eq('longitud_direccion', longitudDireccion);

    if (idActual) {
      consulta = consulta.neq('id_direccion', idActual);
    }

    const { data, error } = await consulta.maybeSingle();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data;
  }

  async listarReferenciasMapa(
    excluirIdDireccion?: string,
  ): Promise<DireccionReferenciaMapa[]> {
    let consulta = this.tabla()
      .select(
        'id_direccion, calle_direccion, ciudad_direccion, latitud_direccion, longitud_direccion',
      )
      .order('created_at', { ascending: false });

    if (excluirIdDireccion) {
      consulta = consulta.neq('id_direccion', excluirIdDireccion);
    }

    const { data, error } = await consulta;

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async buscarDireccionSimilar(
    departamentoDireccion: string,
    ciudadDireccion: string,
    zonaDireccion: string | null,
    calleDireccion: string,
    idActual?: string,
  ): Promise<DireccionTextoSimilarResumen | null> {
    let consulta = this.tabla()
      .select(
        'id_direccion, departamento_direccion, ciudad_direccion, zona_direccion, calle_direccion',
      )
      .eq('departamento_direccion', departamentoDireccion)
      .eq('ciudad_direccion', ciudadDireccion)
      .eq('calle_direccion', calleDireccion);

    consulta = zonaDireccion
      ? consulta.eq('zona_direccion', zonaDireccion)
      : consulta.is('zona_direccion', null);

    if (idActual) {
      consulta = consulta.neq('id_direccion', idActual);
    }

    const { data, error } = await consulta.maybeSingle();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data;
  }
}
