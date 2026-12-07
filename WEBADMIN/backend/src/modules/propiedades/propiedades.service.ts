import { Injectable } from '@nestjs/common';
import { ROLES_SISTEMA } from '../../common/constants/roles.constant';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { normalizarTextoEspacios } from '../../common/utils/textos.util';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import { ActualizarDetallePropiedadDto } from './dto/actualizar-detalle-propiedad.dto';
import { ActualizarPropiedadDto } from './dto/actualizar-propiedad.dto';
import { BuscarCopiaPropiedadDto } from './dto/buscar-copia-propiedad.dto';
import { CrearDetallePropiedadDto } from './dto/crear-detalle-propiedad.dto';
import { CrearPropiedadDto } from './dto/crear-propiedad.dto';
import { ListarPropiedadesMovilDto } from './dto/listar-propiedades-movil.dto';
import { DetallePropiedadRepository } from './detalle-propiedad.repository';
import { PropiedadesRepository } from './propiedades.repository';
import { UsuariosRepository } from '../usuarios/usuarios.repository';

@Injectable()
export class PropiedadesService {
  constructor(
    private readonly propiedadesRepository: PropiedadesRepository,
    private readonly detallePropiedadRepository: DetallePropiedadRepository,
    private readonly usuariosRepository: UsuariosRepository,
  ) {}

  listar(paginacion: PaginacionQueryDto) {
    return this.propiedadesRepository.listarPropiedades(paginacion);
  }

  listarMovil(usuario: UsuarioJwt, consulta: ListarPropiedadesMovilDto) {
    return this.propiedadesRepository.listarPropiedadesMovil(
      usuario.sub,
      consulta,
    );
  }

  obtenerPorId(idPropiedad: string) {
    return this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
  }

  buscarParaCopiar(consulta: BuscarCopiaPropiedadDto) {
    return this.propiedadesRepository.buscarParaCopiar(
      normalizarTextoEspacios(consulta.codigo),
    );
  }

  async crear(crearPropiedadDto: CrearPropiedadDto) {
    const fechaPublicacionPropiedad = this.obtenerFechaActualLaPaz();
    this.validarFechasConsistentes(
      crearPropiedadDto.fecha_captacion_propiedad,
      fechaPublicacionPropiedad,
    );
    this.validarPorcentajesPropiedad(
      crearPropiedadDto.porcentaje_captacion_propiedad ?? 5,
      crearPropiedadDto.porcentaje_colocacion_propiedad ?? 5,
      crearPropiedadDto.porcentaje_ganancia_empresa_propiedad ?? 20,
    );
    await Promise.all([
      this.validarUsuarioResponsableAsesor(
        crearPropiedadDto.id_usuario_captador,
        'id_usuario_captador',
      ),
      this.validarUsuarioResponsableAsesor(
        crearPropiedadDto.id_usuario_colocador,
        'id_usuario_colocador',
      ),
    ]);

    const codigoPublico = await this.propiedadesRepository.generarCodigoPublico(
      crearPropiedadDto.tipo_operacion_propiedad,
    );

    const propiedad = await this.propiedadesRepository.crear({
      id_direccion: crearPropiedadDto.id_direccion,
      id_propietario: crearPropiedadDto.id_propietario,
      codigo_publico_propiedad: codigoPublico,
      codigo_catastral_propiedad: this.normalizarTextoOpcional(
        crearPropiedadDto.codigo_catastral_propiedad,
        true,
      ),
      titulo_propiedad: normalizarTextoEspacios(
        crearPropiedadDto.titulo_propiedad,
      ),
      descripcion_propiedad: this.normalizarTextoOpcional(
        crearPropiedadDto.descripcion_propiedad,
      ),
      precio_publicado_propiedad: crearPropiedadDto.precio_publicado_propiedad,
      superficie_propiedad: crearPropiedadDto.superficie_propiedad ?? null,
      tipo_operacion_propiedad: crearPropiedadDto.tipo_operacion_propiedad,
      estado_propiedad: 'disponible',
      id_usuario_captador: crearPropiedadDto.id_usuario_captador ?? null,
      id_usuario_colocador: crearPropiedadDto.id_usuario_colocador ?? null,
      fecha_captacion_propiedad:
        crearPropiedadDto.fecha_captacion_propiedad ?? null,
      fecha_publicacion_propiedad: fechaPublicacionPropiedad,
      fecha_cierre_propiedad: null,
      porcentaje_captacion_propiedad:
        crearPropiedadDto.porcentaje_captacion_propiedad ?? 5,
      porcentaje_colocacion_propiedad:
        crearPropiedadDto.porcentaje_colocacion_propiedad ?? 5,
      porcentaje_ganancia_empresa_propiedad:
        crearPropiedadDto.porcentaje_ganancia_empresa_propiedad ?? 20,
      es_activo_propiedad: true,
    });

    return {
      mensaje: 'Propiedad creada correctamente',
      datos: await this.propiedadesRepository.obtenerCompletaPorId(
        propiedad.id_propiedad,
      ),
    };
  }

  async actualizar(
    idPropiedad: string,
    actualizarPropiedadDto: ActualizarPropiedadDto,
  ) {
    const propiedadActual =
      await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);

    const fechaCaptacion =
      actualizarPropiedadDto.fecha_captacion_propiedad ??
      propiedadActual.fecha_captacion_propiedad ??
      undefined;
    const fechaPublicacion =
      propiedadActual.fecha_publicacion_propiedad ?? undefined;

    this.validarFechasConsistentes(fechaCaptacion, fechaPublicacion);
    this.validarPorcentajesPropiedad(
      actualizarPropiedadDto.porcentaje_captacion_propiedad ??
        propiedadActual.porcentaje_captacion_propiedad,
      actualizarPropiedadDto.porcentaje_colocacion_propiedad ??
        propiedadActual.porcentaje_colocacion_propiedad,
      actualizarPropiedadDto.porcentaje_ganancia_empresa_propiedad ??
        propiedadActual.porcentaje_ganancia_empresa_propiedad,
    );
    await Promise.all([
      actualizarPropiedadDto.id_usuario_captador !== undefined &&
      actualizarPropiedadDto.id_usuario_captador !==
        propiedadActual.id_usuario_captador
        ? this.validarUsuarioResponsableAsesor(
            actualizarPropiedadDto.id_usuario_captador,
            'id_usuario_captador',
          )
        : Promise.resolve(),
      actualizarPropiedadDto.id_usuario_colocador !== undefined &&
      actualizarPropiedadDto.id_usuario_colocador !==
        propiedadActual.id_usuario_colocador
        ? this.validarUsuarioResponsableAsesor(
            actualizarPropiedadDto.id_usuario_colocador,
            'id_usuario_colocador',
          )
        : Promise.resolve(),
    ]);

    const codigoCatastralActualizado =
      actualizarPropiedadDto.codigo_catastral_propiedad !== undefined
        ? this.normalizarTextoOpcional(
            actualizarPropiedadDto.codigo_catastral_propiedad,
            true,
          )
        : propiedadActual.codigo_catastral_propiedad;
    const tipoOperacionActualizado =
      actualizarPropiedadDto.tipo_operacion_propiedad ??
      propiedadActual.tipo_operacion_propiedad;
    const codigoPublicoActualizado =
      tipoOperacionActualizado !== propiedadActual.tipo_operacion_propiedad
        ? await this.propiedadesRepository.generarCodigoPublico(
            tipoOperacionActualizado,
          )
        : propiedadActual.codigo_publico_propiedad;

    const detalleActual = propiedadActual.detallepropiedad ?? null;
    if (detalleActual) {
      await this.validarUnidadDetalleDisponible(
        codigoCatastralActualizado,
        detalleActual.piso_propiedad,
        detalleActual.numero_unidad_propiedad,
        idPropiedad,
      );
    }

    await this.propiedadesRepository.actualizar(idPropiedad, {
      ...(actualizarPropiedadDto.id_direccion && {
        id_direccion: actualizarPropiedadDto.id_direccion,
      }),
      ...(actualizarPropiedadDto.id_propietario && {
        id_propietario: actualizarPropiedadDto.id_propietario,
      }),
      ...(actualizarPropiedadDto.codigo_catastral_propiedad !== undefined && {
        codigo_catastral_propiedad: codigoCatastralActualizado,
      }),
      ...(actualizarPropiedadDto.titulo_propiedad && {
        titulo_propiedad: normalizarTextoEspacios(
          actualizarPropiedadDto.titulo_propiedad,
        ),
      }),
      ...(actualizarPropiedadDto.descripcion_propiedad !== undefined && {
        descripcion_propiedad: this.normalizarTextoOpcional(
          actualizarPropiedadDto.descripcion_propiedad,
        ),
      }),
      ...(actualizarPropiedadDto.precio_publicado_propiedad !== undefined && {
        precio_publicado_propiedad:
          actualizarPropiedadDto.precio_publicado_propiedad,
      }),
      ...(actualizarPropiedadDto.superficie_propiedad !== undefined && {
        superficie_propiedad:
          actualizarPropiedadDto.superficie_propiedad ?? null,
      }),
      ...(actualizarPropiedadDto.tipo_operacion_propiedad && {
        tipo_operacion_propiedad:
          actualizarPropiedadDto.tipo_operacion_propiedad,
        codigo_publico_propiedad: codigoPublicoActualizado,
      }),
      ...(actualizarPropiedadDto.id_usuario_captador !== undefined && {
        id_usuario_captador: actualizarPropiedadDto.id_usuario_captador ?? null,
      }),
      ...(actualizarPropiedadDto.id_usuario_colocador !== undefined && {
        id_usuario_colocador:
          actualizarPropiedadDto.id_usuario_colocador ?? null,
      }),
      ...(actualizarPropiedadDto.fecha_captacion_propiedad !== undefined && {
        fecha_captacion_propiedad:
          actualizarPropiedadDto.fecha_captacion_propiedad ?? null,
      }),
      ...(actualizarPropiedadDto.porcentaje_captacion_propiedad !==
        undefined && {
        porcentaje_captacion_propiedad:
          actualizarPropiedadDto.porcentaje_captacion_propiedad,
      }),
      ...(actualizarPropiedadDto.porcentaje_colocacion_propiedad !==
        undefined && {
        porcentaje_colocacion_propiedad:
          actualizarPropiedadDto.porcentaje_colocacion_propiedad,
      }),
      ...(actualizarPropiedadDto.porcentaje_ganancia_empresa_propiedad !==
        undefined && {
        porcentaje_ganancia_empresa_propiedad:
          actualizarPropiedadDto.porcentaje_ganancia_empresa_propiedad,
      }),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: 'Propiedad actualizada correctamente',
      datos: await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad),
    };
  }

  async crearDetalle(
    idPropiedad: string,
    crearDetallePropiedadDto: CrearDetallePropiedadDto,
  ) {
    const propiedad =
      await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const detalleExistente =
      await this.detallePropiedadRepository.obtenerPorIdPropiedad(idPropiedad);

    if (detalleExistente) {
      throw ApiException.conflicto(
        'La propiedad ya tiene un detalle registrado',
        crearErrorCampo(
          'id_propiedad',
          'La propiedad ya tiene un detalle registrado',
        ),
      );
    }

    this.validarDormitoriosAmbientes(
      crearDetallePropiedadDto.num_dormitorios,
      crearDetallePropiedadDto.num_ambientes,
    );

    const pisoPropiedad = this.normalizarTextoOpcional(
      crearDetallePropiedadDto.piso_propiedad,
      true,
    );
    const numeroUnidadPropiedad = this.normalizarTextoOpcional(
      crearDetallePropiedadDto.numero_unidad_propiedad,
      true,
    );

    await this.validarUnidadDetalleDisponible(
      propiedad.codigo_catastral_propiedad,
      pisoPropiedad,
      numeroUnidadPropiedad,
      idPropiedad,
    );

    await this.detallePropiedadRepository.crear({
      id_propiedad: idPropiedad,
      num_dormitorios: crearDetallePropiedadDto.num_dormitorios,
      num_banos: crearDetallePropiedadDto.num_banos,
      num_ambientes: crearDetallePropiedadDto.num_ambientes,
      num_pisos: crearDetallePropiedadDto.num_pisos ?? null,
      piso_propiedad: pisoPropiedad,
      numero_unidad_propiedad: numeroUnidadPropiedad,
      capacidad_estacionamiento:
        crearDetallePropiedadDto.capacidad_estacionamiento,
      superficie_construida:
        crearDetallePropiedadDto.superficie_construida ?? null,
      tiene_jardin: crearDetallePropiedadDto.tiene_jardin ?? false,
      tiene_piscina: crearDetallePropiedadDto.tiene_piscina ?? false,
      tiene_garaje: crearDetallePropiedadDto.tiene_garaje ?? false,
      tiene_garaje_techado:
        crearDetallePropiedadDto.tiene_garaje_techado ?? false,
      tiene_ascensor: crearDetallePropiedadDto.tiene_ascensor ?? false,
      tiene_balcon: crearDetallePropiedadDto.tiene_balcon ?? false,
      tiene_terraza: crearDetallePropiedadDto.tiene_terraza ?? false,
      tiene_sala_estar: crearDetallePropiedadDto.tiene_sala_estar ?? false,
      tiene_cocina_equipada:
        crearDetallePropiedadDto.tiene_cocina_equipada ?? false,
      tiene_lavanderia: crearDetallePropiedadDto.tiene_lavanderia ?? false,
      tiene_deposito: crearDetallePropiedadDto.tiene_deposito ?? false,
      tiene_escritorio: crearDetallePropiedadDto.tiene_escritorio ?? false,
      tiene_parrillero: crearDetallePropiedadDto.tiene_parrillero ?? false,
      tiene_gas_domiciliario:
        crearDetallePropiedadDto.tiene_gas_domiciliario ?? false,
      tiene_agua_domiciliaria:
        crearDetallePropiedadDto.tiene_agua_domiciliaria ?? false,
      tiene_electricidad_domiciliaria:
        crearDetallePropiedadDto.tiene_electricidad_domiciliaria ?? false,
      tiene_internet: crearDetallePropiedadDto.tiene_internet ?? false,
      tiene_amoblado: crearDetallePropiedadDto.tiene_amoblado ?? false,
      acepta_mascotas: crearDetallePropiedadDto.acepta_mascotas ?? false,
      antiguedad_anios: crearDetallePropiedadDto.antiguedad_anios ?? null,
      estado_construccion: crearDetallePropiedadDto.estado_construccion ?? null,
    });

    return {
      mensaje: 'Detalle de propiedad creado correctamente',
      datos: await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad),
    };
  }

  async actualizarDetalle(
    idPropiedad: string,
    actualizarDetallePropiedadDto: ActualizarDetallePropiedadDto,
  ) {
    const propiedad =
      await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const detalleActual =
      await this.detallePropiedadRepository.obtenerPorIdPropiedad(idPropiedad);

    if (!detalleActual) {
      throw ApiException.noEncontrado(
        'No se encontro el detalle de la propiedad solicitada',
      );
    }

    const numDormitorios =
      actualizarDetallePropiedadDto.num_dormitorios ??
      detalleActual.num_dormitorios;
    const numAmbientes =
      actualizarDetallePropiedadDto.num_ambientes ??
      detalleActual.num_ambientes;

    this.validarDormitoriosAmbientes(numDormitorios, numAmbientes);

    const pisoPropiedad =
      actualizarDetallePropiedadDto.piso_propiedad !== undefined
        ? this.normalizarTextoOpcional(
            actualizarDetallePropiedadDto.piso_propiedad,
            true,
          )
        : detalleActual.piso_propiedad;
    const numeroUnidadPropiedad =
      actualizarDetallePropiedadDto.numero_unidad_propiedad !== undefined
        ? this.normalizarTextoOpcional(
            actualizarDetallePropiedadDto.numero_unidad_propiedad,
            true,
          )
        : detalleActual.numero_unidad_propiedad;

    await this.validarUnidadDetalleDisponible(
      propiedad.codigo_catastral_propiedad,
      pisoPropiedad,
      numeroUnidadPropiedad,
      idPropiedad,
    );

    await this.detallePropiedadRepository.actualizarPorIdPropiedad(
      idPropiedad,
      {
        ...(actualizarDetallePropiedadDto.num_dormitorios !== undefined && {
          num_dormitorios: actualizarDetallePropiedadDto.num_dormitorios,
        }),
        ...(actualizarDetallePropiedadDto.num_banos !== undefined && {
          num_banos: actualizarDetallePropiedadDto.num_banos,
        }),
        ...(actualizarDetallePropiedadDto.num_ambientes !== undefined && {
          num_ambientes: actualizarDetallePropiedadDto.num_ambientes,
        }),
        ...(actualizarDetallePropiedadDto.num_pisos !== undefined && {
          num_pisos: actualizarDetallePropiedadDto.num_pisos ?? null,
        }),
        ...(actualizarDetallePropiedadDto.piso_propiedad !== undefined && {
          piso_propiedad: pisoPropiedad,
        }),
        ...(actualizarDetallePropiedadDto.numero_unidad_propiedad !==
          undefined && {
          numero_unidad_propiedad: numeroUnidadPropiedad,
        }),
        ...(actualizarDetallePropiedadDto.capacidad_estacionamiento !==
          undefined && {
          capacidad_estacionamiento:
            actualizarDetallePropiedadDto.capacidad_estacionamiento,
        }),
        ...(actualizarDetallePropiedadDto.superficie_construida !==
          undefined && {
          superficie_construida:
            actualizarDetallePropiedadDto.superficie_construida ?? null,
        }),
        ...(actualizarDetallePropiedadDto.tiene_jardin !== undefined && {
          tiene_jardin: actualizarDetallePropiedadDto.tiene_jardin,
        }),
        ...(actualizarDetallePropiedadDto.tiene_piscina !== undefined && {
          tiene_piscina: actualizarDetallePropiedadDto.tiene_piscina,
        }),
        ...(actualizarDetallePropiedadDto.tiene_garaje !== undefined && {
          tiene_garaje: actualizarDetallePropiedadDto.tiene_garaje,
        }),
        ...(actualizarDetallePropiedadDto.tiene_garaje_techado !==
          undefined && {
          tiene_garaje_techado:
            actualizarDetallePropiedadDto.tiene_garaje_techado,
        }),
        ...(actualizarDetallePropiedadDto.tiene_ascensor !== undefined && {
          tiene_ascensor: actualizarDetallePropiedadDto.tiene_ascensor,
        }),
        ...(actualizarDetallePropiedadDto.tiene_balcon !== undefined && {
          tiene_balcon: actualizarDetallePropiedadDto.tiene_balcon,
        }),
        ...(actualizarDetallePropiedadDto.tiene_terraza !== undefined && {
          tiene_terraza: actualizarDetallePropiedadDto.tiene_terraza,
        }),
        ...(actualizarDetallePropiedadDto.tiene_sala_estar !== undefined && {
          tiene_sala_estar: actualizarDetallePropiedadDto.tiene_sala_estar,
        }),
        ...(actualizarDetallePropiedadDto.tiene_cocina_equipada !==
          undefined && {
          tiene_cocina_equipada:
            actualizarDetallePropiedadDto.tiene_cocina_equipada,
        }),
        ...(actualizarDetallePropiedadDto.tiene_lavanderia !== undefined && {
          tiene_lavanderia: actualizarDetallePropiedadDto.tiene_lavanderia,
        }),
        ...(actualizarDetallePropiedadDto.tiene_deposito !== undefined && {
          tiene_deposito: actualizarDetallePropiedadDto.tiene_deposito,
        }),
        ...(actualizarDetallePropiedadDto.tiene_escritorio !== undefined && {
          tiene_escritorio: actualizarDetallePropiedadDto.tiene_escritorio,
        }),
        ...(actualizarDetallePropiedadDto.tiene_parrillero !== undefined && {
          tiene_parrillero: actualizarDetallePropiedadDto.tiene_parrillero,
        }),
        ...(actualizarDetallePropiedadDto.tiene_gas_domiciliario !==
          undefined && {
          tiene_gas_domiciliario:
            actualizarDetallePropiedadDto.tiene_gas_domiciliario,
        }),
        ...(actualizarDetallePropiedadDto.tiene_agua_domiciliaria !==
          undefined && {
          tiene_agua_domiciliaria:
            actualizarDetallePropiedadDto.tiene_agua_domiciliaria,
        }),
        ...(actualizarDetallePropiedadDto.tiene_electricidad_domiciliaria !==
          undefined && {
          tiene_electricidad_domiciliaria:
            actualizarDetallePropiedadDto.tiene_electricidad_domiciliaria,
        }),
        ...(actualizarDetallePropiedadDto.tiene_internet !== undefined && {
          tiene_internet: actualizarDetallePropiedadDto.tiene_internet,
        }),
        ...(actualizarDetallePropiedadDto.tiene_amoblado !== undefined && {
          tiene_amoblado: actualizarDetallePropiedadDto.tiene_amoblado,
        }),
        ...(actualizarDetallePropiedadDto.acepta_mascotas !== undefined && {
          acepta_mascotas: actualizarDetallePropiedadDto.acepta_mascotas,
        }),
        ...(actualizarDetallePropiedadDto.antiguedad_anios !== undefined && {
          antiguedad_anios:
            actualizarDetallePropiedadDto.antiguedad_anios ?? null,
        }),
        ...(actualizarDetallePropiedadDto.estado_construccion !== undefined && {
          estado_construccion:
            actualizarDetallePropiedadDto.estado_construccion ?? null,
        }),
        updated_at: new Date().toISOString(),
      },
    );

    return {
      mensaje: 'Detalle de propiedad actualizado correctamente',
      datos: await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad),
    };
  }

  async archivar(idPropiedad: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    await this.propiedadesRepository.actualizar(idPropiedad, {
      es_activo_propiedad: false,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_ARCHIVADO,
      datos: await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad),
    };
  }

  async reactivar(idPropiedad: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    await this.propiedadesRepository.actualizar(idPropiedad, {
      es_activo_propiedad: true,
      deleted_at: null,
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_REACTIVADO,
      datos: await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad),
    };
  }

  private validarFechasConsistentes(
    fechaCaptacion?: string | null,
    fechaPublicacion?: string | null,
  ) {
    if (!fechaCaptacion || !fechaPublicacion) {
      return;
    }

    if (fechaPublicacion < fechaCaptacion) {
      throw ApiException.solicitudInvalida(
        'La fecha de publicacion no puede ser anterior a la fecha de captacion',
        [
          crearErrorCampo(
            'fecha_publicacion_propiedad',
            'La fecha de publicacion no puede ser anterior a la fecha de captacion',
          )[0],
        ],
      );
    }
  }

  private validarDormitoriosAmbientes(
    numDormitorios: number,
    numAmbientes: number,
  ) {
    if (numDormitorios > numAmbientes) {
      throw ApiException.solicitudInvalida(
        'El numero de dormitorios no puede ser mayor al numero de ambientes',
        [
          crearErrorCampo(
            'num_dormitorios',
            'El numero de dormitorios no puede ser mayor al numero de ambientes',
          )[0],
          crearErrorCampo(
            'num_ambientes',
            'El numero de ambientes debe ser igual o mayor al de dormitorios',
          )[0],
        ],
      );
    }
  }

  private async validarUnidadDetalleDisponible(
    codigoCatastralPropiedad: string | null,
    pisoPropiedad: string | null,
    numeroUnidadPropiedad: string | null,
    idPropiedadActual?: string,
  ) {
    if (
      !codigoCatastralPropiedad ||
      (!pisoPropiedad && !numeroUnidadPropiedad)
    ) {
      return;
    }

    const duplicado =
      await this.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion(
        codigoCatastralPropiedad,
        pisoPropiedad,
        numeroUnidadPropiedad,
        idPropiedadActual,
      );

    if (!duplicado) {
      return;
    }

    throw ApiException.conflicto(
      'Ya existe otra propiedad con el mismo codigo catastral, piso y unidad',
      [
        crearErrorCampo(
          'piso_propiedad',
          `Ya existe la propiedad ${duplicado.codigo_publico_propiedad} con esa ubicacion interna`,
        )[0],
        crearErrorCampo(
          'numero_unidad_propiedad',
          `Ya existe la propiedad ${duplicado.codigo_publico_propiedad} con esa ubicacion interna`,
        )[0],
      ],
    );
  }

  private async validarUsuarioResponsableAsesor(
    idUsuario: string | null | undefined,
    campo: 'id_usuario_captador' | 'id_usuario_colocador',
  ) {
    if (!idUsuario) {
      return;
    }

    const usuario =
      await this.usuariosRepository.obtenerUsuarioConRelacionesPorId(idUsuario);

    if (!usuario.es_activo_usuario || usuario.deleted_at) {
      throw ApiException.solicitudInvalida(
        'El usuario responsable seleccionado no se encuentra activo',
        crearErrorCampo(
          campo,
          'El usuario responsable seleccionado no se encuentra activo',
        ),
      );
    }

    if (usuario.rol?.nombre_rol !== ROLES_SISTEMA.ASESOR) {
      throw ApiException.solicitudInvalida(
        'Solo se pueden asignar usuarios con rol asesor en la propiedad',
        crearErrorCampo(
          campo,
          'Solo puedes asignar usuarios con rol ASESOR como captador o colocador',
        ),
      );
    }
  }

  private validarPorcentajesPropiedad(
    porcentajeCaptacion: number,
    porcentajeColocacion: number,
    porcentajeGananciaEmpresa: number,
  ) {
    const sumaTotal =
      porcentajeCaptacion + porcentajeColocacion + porcentajeGananciaEmpresa;
    const sumaAsesores = porcentajeCaptacion + porcentajeColocacion;

    if (sumaTotal > 49) {
      throw ApiException.solicitudInvalida(
        'La suma de los tres porcentajes no puede superar el 49%',
        [
          crearErrorCampo(
            'porcentaje_captacion_propiedad',
            'La suma de captacion, colocacion y empresa no puede superar el 49%',
          )[0],
          crearErrorCampo(
            'porcentaje_colocacion_propiedad',
            'La suma de captacion, colocacion y empresa no puede superar el 49%',
          )[0],
          crearErrorCampo(
            'porcentaje_ganancia_empresa_propiedad',
            'La suma de captacion, colocacion y empresa no puede superar el 49%',
          )[0],
        ],
      );
    }

    if (porcentajeGananciaEmpresa <= sumaAsesores) {
      throw ApiException.solicitudInvalida(
        'El porcentaje de la empresa debe ser mayor a la suma de captacion y colocacion',
        [
          crearErrorCampo(
            'porcentaje_ganancia_empresa_propiedad',
            'El porcentaje de la empresa debe ser mayor a la suma de captacion y colocacion',
          )[0],
        ],
      );
    }
  }

  private obtenerFechaActualLaPaz() {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
    }).format(new Date());
  }

  private normalizarTextoOpcional(
    valor?: string | null,
    convertirMayusculas = false,
  ) {
    if (!valor) {
      return null;
    }

    const texto = normalizarTextoEspacios(valor);
    if (!texto) {
      return null;
    }
    return convertirMayusculas ? texto.toUpperCase() : texto;
  }
}
