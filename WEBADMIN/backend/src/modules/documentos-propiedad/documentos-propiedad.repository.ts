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
  ActualizarDocumentoPropiedad,
  CrearDocumentoPropiedad,
  DocumentoPropiedadRegistro,
} from './interfaces/documento-propiedad.interface';

@Injectable()
export class DocumentosPropiedadRepository extends BaseRepository<
  DocumentoPropiedadRegistro,
  CrearDocumentoPropiedad,
  ActualizarDocumentoPropiedad
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'documentopropiedad', 'id_documento');
  }

  async listarPorPropiedad(
    idPropiedad: string,
    paginacion: PaginacionQueryDto,
  ) {
    const { pagina, limite, desde, hasta } = normalizarPaginacion(paginacion);
    const campoBusqueda = paginacion.campoBusqueda ?? 'nombre';
    const terminoBusqueda = paginacion.busqueda?.trim();

    let consulta = this.tabla()
      .select('*', { count: 'exact' })
      .eq('id_propiedad', idPropiedad)
      .order('fecha_subida_documento', { ascending: false })
      .order('created_at', { ascending: false });

    if (terminoBusqueda) {
      if (campoBusqueda === 'nombre') {
        consulta = consulta.ilike(
          'nombre_archivo_original',
          `%${terminoBusqueda}%`,
        );
      }

      if (campoBusqueda === 'tipo') {
        consulta = consulta.ilike('tipo_documento', `%${terminoBusqueda}%`);
      }

      if (campoBusqueda === 'observaciones') {
        consulta = consulta.ilike(
          'observaciones_documento',
          `%${terminoBusqueda}%`,
        );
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
          .gte('tamano_bytes_documento', minimoBytes)
          .lte('tamano_bytes_documento', maximoBytes);
      }
    }

    const { data, error, count } = (await consulta.range(desde, hasta)) as {
      data: DocumentoPropiedadRegistro[] | null;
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

  async obtenerPorIdYPropiedad(idPropiedad: string, idDocumento: string) {
    const { data, error } = await this.tabla()
      .select('*')
      .eq('id_propiedad', idPropiedad)
      .eq('id_documento', idDocumento)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data as DocumentoPropiedadRegistro;
  }
}
