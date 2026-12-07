import { Injectable } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  crearMetadatosPaginacion,
  normalizarPaginacion,
} from '../../common/utils/paginacion.util';
import {
  ActualizarImagenPropiedad,
  CrearImagenPropiedad,
  ImagenPropiedadRegistro,
} from './interfaces/imagen-propiedad.interface';

@Injectable()
export class ImagenesPropiedadRepository extends BaseRepository<
  ImagenPropiedadRegistro,
  CrearImagenPropiedad,
  ActualizarImagenPropiedad
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'imagenpropiedad', 'id_imagen');
  }

  async listarPorPropiedad(
    idPropiedad: string,
    paginacion: PaginacionQueryDto,
  ) {
    const { pagina, limite, desde, hasta } = normalizarPaginacion(paginacion);
    const campoBusqueda = paginacion.campoBusqueda ?? 'descripcion';
    const terminoBusqueda = paginacion.busqueda?.trim();

    let consulta = this.tabla()
      .select('*', { count: 'exact' })
      .eq('id_propiedad', idPropiedad)
      .order('orden_imagen', { ascending: true })
      .order('created_at', { ascending: true });

    if (terminoBusqueda) {
      if (campoBusqueda === 'descripcion') {
        consulta = consulta.ilike('descripcion_imagen', `%${terminoBusqueda}%`);
      }

      if (campoBusqueda === 'peso') {
        const pesoKb = Number(terminoBusqueda);

        if (!Number.isFinite(pesoKb) || pesoKb < 0) {
          return {
            registros: [],
            paginacion: crearMetadatosPaginacion(pagina, limite, 0),
          };
        }

        const minimoBytes = Math.floor(pesoKb * 1024);
        const maximoBytes = minimoBytes + 1023;

        consulta = consulta
          .gte('tamano_bytes_imagen', minimoBytes)
          .lte('tamano_bytes_imagen', maximoBytes);
      }
    }

    const { data, error, count } = (await consulta.range(desde, hasta)) as {
      data: ImagenPropiedadRegistro[] | null;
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

  async listarTodasPorPropiedad(idPropiedad: string) {
    const { data, error } = await this.tabla()
      .select('*')
      .eq('id_propiedad', idPropiedad)
      .order('orden_imagen', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async obtenerPorIdYPropiedad(idPropiedad: string, idImagen: string) {
    const { data, error } = await this.tabla()
      .select('*')
      .eq('id_propiedad', idPropiedad)
      .eq('id_imagen', idImagen)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data as ImagenPropiedadRegistro;
  }

  async actualizarOrdenes(
    actualizaciones: Array<{
      id_imagen: string;
      es_portada_imagen: boolean;
      orden_imagen: number;
    }>,
  ) {
    for (const actualizacion of actualizaciones) {
      const { error } = await this.tabla()
        .update({
          es_portada_imagen: actualizacion.es_portada_imagen,
          orden_imagen: actualizacion.orden_imagen,
          updated_at: new Date().toISOString(),
        })
        .eq('id_imagen', actualizacion.id_imagen);

      if (error) {
        throw ApiException.desdeSupabase(error);
      }
    }
  }
}
