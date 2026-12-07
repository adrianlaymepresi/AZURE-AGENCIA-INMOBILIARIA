import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { ApiException } from '../../common/exceptions/api.exception';
import { paginarColeccion } from '../../common/utils/paginacion.util';
import { ListarUsuariosQueryDto } from './dto/listar-usuarios-query.dto';
import {
  ActualizarUsuario,
  CrearUsuario,
  UsuarioRegistro,
} from './interfaces/usuario.interface';

interface UsuarioRegistroCrudo extends Omit<
  UsuarioRegistro,
  'empleado' | 'rol'
> {
  empleado?: UsuarioRegistro['empleado'] | UsuarioRegistro['empleado'][];
  rol?: UsuarioRegistro['rol'] | UsuarioRegistro['rol'][];
}

@Injectable()
export class UsuariosRepository extends BaseRepository<
  UsuarioRegistro,
  CrearUsuario,
  ActualizarUsuario
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'usuario', 'id_usuario');
  }

  async listarUsuarios(paginacion: ListarUsuariosQueryDto) {
    const { data, error } = await this.supabaseService.cliente
      .from('usuario')
      .select(
        'id_usuario, id_empleado, id_rol, nombre_usuario, contrasenia_usuario, ultima_sesion_usuario, es_activo_usuario, created_at, updated_at, deleted_at, empleado(ci_empleado, sexo_empleado, nombres_completo_empleado, apellidos_completo_empleado), rol(nombre_rol, descripcion_rol)',
      )
      .order('created_at', {
        ascending: false,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const termino = paginacion.busqueda?.trim().toUpperCase() ?? '';
    const campoBusqueda = paginacion.campoBusqueda ?? 'usuario';
    const estadoRegistro =
      paginacion.estadoRegistro ??
      (paginacion.soloActivos === false ? 'todos' : 'activos');
    const usuarios = ((data ?? []) as UsuarioRegistroCrudo[])
      .map((usuario) => this.normalizarUsuario(usuario))
      .filter((usuario) => {
        if (estadoRegistro === 'activos') {
          return usuario.es_activo_usuario && !usuario.deleted_at;
        }

        if (estadoRegistro === 'archivados') {
          return !usuario.es_activo_usuario || Boolean(usuario.deleted_at);
        }

        return true;
      })
      .filter((usuario) =>
        paginacion.nombre_rol
          ? usuario.rol?.nombre_rol === paginacion.nombre_rol
          : true,
      )
      .filter((usuario) =>
        this.coincideBusqueda(usuario, campoBusqueda, termino),
      );

    return paginarColeccion(usuarios, paginacion);
  }

  existeNombreUsuario(nombreUsuario: string, idUsuarioActual?: string) {
    return this.existePorCampo(
      'nombre_usuario',
      nombreUsuario,
      idUsuarioActual
        ? { campo: 'id_usuario', valor: idUsuarioActual }
        : undefined,
    );
  }

  async obtenerUsuarioConRelacionesPorId(idUsuario: string) {
    const { data, error } = await this.supabaseService.cliente
      .from('usuario')
      .select(
        'id_usuario, id_empleado, id_rol, nombre_usuario, contrasenia_usuario, ultima_sesion_usuario, es_activo_usuario, created_at, updated_at, deleted_at, empleado(ci_empleado, sexo_empleado, nombres_completo_empleado, apellidos_completo_empleado), rol(nombre_rol, descripcion_rol)',
      )
      .eq('id_usuario', idUsuario)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return this.normalizarUsuario(data);
  }

  async existeUsuarioPorEmpleadoYRol(
    idEmpleado: string,
    idRol: number,
    idUsuarioActual?: string,
  ) {
    let consulta = this.tabla()
      .select('id_usuario')
      .eq('id_empleado', idEmpleado)
      .eq('id_rol', idRol);

    if (idUsuarioActual) {
      consulta = consulta.neq('id_usuario', idUsuarioActual);
    }

    const { data, error } = await consulta.range(0, 0);

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []).length > 0;
  }

  private coincideBusqueda(
    usuario: UsuarioRegistro,
    campoBusqueda: string,
    termino: string,
  ) {
    if (!termino) {
      return true;
    }

    const empleado = usuario.empleado;
    const nombreEmpleado = [
      empleado?.nombres_completo_empleado ?? '',
      empleado?.apellidos_completo_empleado ?? '',
    ]
      .join(' ')
      .trim()
      .toUpperCase();

    const valoresPorCampo: Record<string, string> = {
      ci_empleado: empleado?.ci_empleado ?? '',
      empleado: nombreEmpleado,
      usuario: usuario.nombre_usuario,
      id_usuario: usuario.id_usuario,
      id_empleado: usuario.id_empleado,
      id_rol: String(usuario.id_rol),
    };

    const valorCampo = (valoresPorCampo[campoBusqueda] ?? '').toUpperCase();

    if (['id_usuario', 'id_empleado', 'id_rol'].includes(campoBusqueda)) {
      return valorCampo === termino;
    }

    if (campoBusqueda === 'ci_empleado') {
      return valorCampo.includes(termino);
    }

    if (campoBusqueda === 'empleado' || campoBusqueda === 'usuario') {
      return valorCampo.includes(termino);
    }

    return [valorCampo, nombreEmpleado, empleado?.ci_empleado ?? '']
      .join(' ')
      .toUpperCase()
      .includes(termino);
  }

  private normalizarUsuario(usuario: UsuarioRegistroCrudo): UsuarioRegistro {
    return {
      ...usuario,
      empleado: Array.isArray(usuario.empleado)
        ? (usuario.empleado[0] ?? null)
        : (usuario.empleado ?? null),
      rol: Array.isArray(usuario.rol)
        ? (usuario.rol[0] ?? null)
        : (usuario.rol ?? null),
    };
  }
}
