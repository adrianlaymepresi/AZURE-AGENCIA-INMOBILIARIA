import { Injectable } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import { SupabaseService } from '../../common/database/supabase.service';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  ColocadorPropiedadPublica,
  DetallePropiedadPublica,
  EmpleadoAsesorPropiedadPublica,
  EmpleadoEquipoPublico,
  ImagenPropiedadPublica,
  PropiedadPublicaBase,
  RolEquipoPublico,
  UsuarioEquipoPublicoBase,
} from './interfaces/publico.interface';

interface UsuarioEquipoPublicoCrudo extends Omit<
  UsuarioEquipoPublicoBase,
  'empleado' | 'rol'
> {
  empleado?: EmpleadoEquipoPublico | EmpleadoEquipoPublico[] | null;
  rol?: RolEquipoPublico | RolEquipoPublico[] | null;
}

interface ColocadorPropiedadPublicaCrudo extends Omit<
  ColocadorPropiedadPublica,
  'empleado' | 'rol'
> {
  empleado?:
    | EmpleadoAsesorPropiedadPublica
    | EmpleadoAsesorPropiedadPublica[]
    | null;
  rol?: RolEquipoPublico | RolEquipoPublico[] | null;
}

interface PropiedadPublicaCruda extends Omit<
  PropiedadPublicaBase,
  'detallepropiedad' | 'colocador' | 'portada'
> {
  detallepropiedad?: DetallePropiedadPublica | DetallePropiedadPublica[] | null;
  colocador?:
    | ColocadorPropiedadPublicaCrudo
    | ColocadorPropiedadPublicaCrudo[]
    | null;
}

interface ImagenPropiedadCruda extends ImagenPropiedadPublica {
  id_propiedad: string;
}

const ESTADO_PUBLICO_VISIBLE = 'disponible';

const COLUMNAS_EQUIPO_PUBLICO = `
  id_usuario,
  nombre_usuario,
  url_foto_usuario,
  es_activo_usuario,
  deleted_at,
  empleado(
    id_empleado,
    nombres_completo_empleado,
    apellidos_completo_empleado,
    sexo_empleado,
    correo_electronico_empleado,
    telefono_empleado,
    es_activo_empleado,
    deleted_at
  ),
  rol(nombre_rol)
`;

const COLUMNAS_PROPIEDAD_PUBLICA = `
  id_propiedad,
  codigo_publico_propiedad,
  titulo_propiedad,
  descripcion_propiedad,
  precio_publicado_propiedad,
  superficie_propiedad,
  tipo_operacion_propiedad,
  estado_propiedad,
  fecha_publicacion_propiedad,
  direccion(
    departamento_direccion,
    ciudad_direccion,
    zona_direccion,
    calle_direccion,
    latitud_direccion,
    longitud_direccion
  ),
  detallepropiedad(
    num_dormitorios,
    num_banos,
    num_ambientes,
    num_pisos,
    piso_propiedad,
    numero_unidad_propiedad,
    capacidad_estacionamiento,
    superficie_construida,
    tiene_jardin,
    tiene_piscina,
    tiene_garaje,
    tiene_garaje_techado,
    tiene_ascensor,
    tiene_balcon,
    tiene_terraza,
    tiene_sala_estar,
    tiene_cocina_equipada,
    tiene_lavanderia,
    tiene_deposito,
    tiene_escritorio,
    tiene_parrillero,
    tiene_gas_domiciliario,
    tiene_agua_domiciliaria,
    tiene_electricidad_domiciliaria,
    tiene_internet,
    tiene_amoblado,
    acepta_mascotas,
    antiguedad_anios,
    estado_construccion
  ),
  colocador:usuario!propiedad_id_usuario_colocador_fkey(
    id_usuario,
    nombre_usuario,
    url_foto_usuario,
    es_activo_usuario,
    deleted_at,
    rol(nombre_rol),
    empleado(
      nombres_completo_empleado,
      apellidos_completo_empleado,
      sexo_empleado,
      correo_electronico_empleado,
      telefono_empleado,
      es_activo_empleado,
      deleted_at
    )
  )
`;

@Injectable()
export class PublicoRepository {
  constructor(private readonly supabaseService: SupabaseService) {}

  async listarEquipoPublico() {
    const { data, error } = await this.supabaseService.cliente
      .from('usuario')
      .select(COLUMNAS_EQUIPO_PUBLICO)
      .eq('es_activo_usuario', true)
      .is('deleted_at', null)
      .order('created_at', { ascending: true });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return ((data ?? []) as UsuarioEquipoPublicoCrudo[]).map((registro) =>
      this.normalizarUsuarioEquipo(registro),
    );
  }

  async listarPropiedadesPublicas() {
    const { data, error } = (await this.supabaseService.cliente
      .from('propiedad')
      .select(COLUMNAS_PROPIEDAD_PUBLICA)
      .eq('es_activo_propiedad', true)
      .is('deleted_at', null)
      .eq('estado_propiedad', ESTADO_PUBLICO_VISIBLE)
      .order('fecha_publicacion_propiedad', { ascending: false })
      .order('created_at', { ascending: false })) as {
      data: PropiedadPublicaCruda[] | null;
      error: PostgrestError | null;
    };

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const propiedades = (data ?? []).map((registro) =>
      this.normalizarPropiedad(registro),
    );
    const portadas = await this.listarPortadasPorPropiedades(
      propiedades.map((propiedad) => propiedad.id_propiedad),
    );
    const portadaPorPropiedad = new Map<string, ImagenPropiedadPublica>(
      portadas.map((portada) => [portada.id_propiedad, portada]),
    );

    return propiedades.map((propiedad) => ({
      ...propiedad,
      portada: portadaPorPropiedad.get(propiedad.id_propiedad) ?? null,
    }));
  }

  async obtenerPropiedadPublicaPorCodigo(codigoPublico: string) {
    const { data, error } = (await this.supabaseService.cliente
      .from('propiedad')
      .select(COLUMNAS_PROPIEDAD_PUBLICA)
      .eq('codigo_publico_propiedad', codigoPublico)
      .eq('es_activo_propiedad', true)
      .is('deleted_at', null)
      .eq('estado_propiedad', ESTADO_PUBLICO_VISIBLE)
      .maybeSingle()) as {
      data: PropiedadPublicaCruda | null;
      error: PostgrestError | null;
    };

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    if (!data) {
      return null;
    }

    const propiedad = this.normalizarPropiedad(data);
    const portadas = await this.listarPortadasPorPropiedades([
      propiedad.id_propiedad,
    ]);

    return {
      ...propiedad,
      portada: portadas[0] ?? null,
    };
  }

  async listarGaleriaPropiedad(idPropiedad: string) {
    const { data, error } = (await this.supabaseService.cliente
      .from('imagenpropiedad')
      .select(
        'id_propiedad, url_imagen, descripcion_imagen, es_portada_imagen, orden_imagen',
      )
      .eq('id_propiedad', idPropiedad)
      .order('orden_imagen', { ascending: true })
      .order('created_at', { ascending: true })) as {
      data: ImagenPropiedadCruda[] | null;
      error: PostgrestError | null;
    };

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return (data ?? []).map((imagen) => ({
      url_imagen: imagen.url_imagen,
      descripcion_imagen: imagen.descripcion_imagen,
      es_portada_imagen: imagen.es_portada_imagen,
      orden_imagen: imagen.orden_imagen,
    }));
  }

  private async listarPortadasPorPropiedades(idsPropiedad: string[]) {
    if (idsPropiedad.length === 0) {
      return [];
    }

    const { data, error } = (await this.supabaseService.cliente
      .from('imagenpropiedad')
      .select(
        'id_propiedad, url_imagen, descripcion_imagen, es_portada_imagen, orden_imagen',
      )
      .in('id_propiedad', idsPropiedad)
      .order('orden_imagen', { ascending: true })
      .order('created_at', { ascending: true })) as {
      data: ImagenPropiedadCruda[] | null;
      error: PostgrestError | null;
    };

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    const portadas = new Map<string, ImagenPropiedadCruda>();

    for (const imagen of data ?? []) {
      const actual = portadas.get(imagen.id_propiedad);

      if (!actual) {
        portadas.set(imagen.id_propiedad, imagen);
        continue;
      }

      if (imagen.es_portada_imagen && !actual.es_portada_imagen) {
        portadas.set(imagen.id_propiedad, imagen);
      }
    }

    return Array.from(portadas.values()).map((imagen) => ({
      id_propiedad: imagen.id_propiedad,
      url_imagen: imagen.url_imagen,
      descripcion_imagen: imagen.descripcion_imagen,
      es_portada_imagen: imagen.es_portada_imagen,
      orden_imagen: imagen.orden_imagen,
    }));
  }

  private normalizarUsuarioEquipo(
    registro: UsuarioEquipoPublicoCrudo,
  ): UsuarioEquipoPublicoBase {
    return {
      ...registro,
      empleado: Array.isArray(registro.empleado)
        ? (registro.empleado[0] ?? null)
        : (registro.empleado ?? null),
      rol: Array.isArray(registro.rol)
        ? (registro.rol[0] ?? null)
        : (registro.rol ?? null),
    };
  }

  private normalizarPropiedad(
    registro: PropiedadPublicaCruda,
  ): PropiedadPublicaBase {
    const detalle = Array.isArray(registro.detallepropiedad)
      ? (registro.detallepropiedad[0] ?? null)
      : (registro.detallepropiedad ?? null);
    const colocador = Array.isArray(registro.colocador)
      ? (registro.colocador[0] ?? null)
      : (registro.colocador ?? null);

    return {
      ...registro,
      detallepropiedad: detalle,
      colocador: colocador
        ? {
            ...colocador,
            rol: Array.isArray(colocador.rol)
              ? (colocador.rol[0] ?? null)
              : (colocador.rol ?? null),
            empleado: Array.isArray(colocador.empleado)
              ? (colocador.empleado[0] ?? null)
              : (colocador.empleado ?? null),
          }
        : null,
      portada: null,
    };
  }
}
