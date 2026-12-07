import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import {
  ActualizarPropietario,
  CrearPropietario,
  Propietario,
} from './interfaces/propietario.interface';

@Injectable()
export class PropietariosRepository extends BaseRepository<
  Propietario,
  CrearPropietario,
  ActualizarPropietario
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'propietario', 'id_propietario');
  }

  listarPropietarios(paginacion: PaginacionQueryDto) {
    const camposBusqueda: Record<string, string> = {
      ci_propietario: 'ci_propietario',
      nombres: 'nombres_completo_propietario',
      apellidos: 'apellidos_completo_propietario',
      correo: 'correo_electronico_propietario',
      telefono: 'telefono_propietario',
    };
    const campoBusqueda =
      camposBusqueda[paginacion.campoBusqueda ?? 'ci_propietario'] ??
      'ci_propietario';

    return this.listarPaginado({
      paginacion,
      busqueda: paginacion.busqueda
        ? { campo: campoBusqueda, valor: paginacion.busqueda }
        : undefined,
      campoActivo: 'es_activo_propietario',
      campoEliminado: 'deleted_at',
      ordenPor: 'created_at',
      ascendente: false,
    });
  }

  existeCi(ciPropietario: string, idActual?: string) {
    return this.existePorCampo(
      'ci_propietario',
      ciPropietario,
      idActual ? { campo: 'id_propietario', valor: idActual } : undefined,
    );
  }
}
