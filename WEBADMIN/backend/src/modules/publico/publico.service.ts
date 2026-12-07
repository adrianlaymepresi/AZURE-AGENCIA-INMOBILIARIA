import { Injectable } from '@nestjs/common';
import { paginarColeccion } from '../../common/utils/paginacion.util';
import { normalizarTextoEspacios } from '../../common/utils/textos.util';
import { ApiException } from '../../common/exceptions/api.exception';
import { ROLES_SISTEMA } from '../../common/constants/roles.constant';
import { ConfiguracionesRepository } from '../configuraciones/configuraciones.repository';
import { ListarPropiedadesPublicasDto } from './dto/listar-propiedades-publicas.dto';
import {
  AsesorPublicoDetalle,
  EquipoPublicoInicio,
  MiembroEquipoPublicoResumen,
  PropiedadPublicaBase,
  PropiedadPublicaDetalle,
  PropiedadPublicaResumen,
  PropiedadesMapaPublicas,
  PuntoMapaPropiedadPublica,
  UsuarioEquipoPublicoBase,
} from './interfaces/publico.interface';
import { PublicoRepository } from './publico.repository';

const ORDEN_GERENCIAL = [ROLES_SISTEMA.BROKER, ROLES_SISTEMA.SECRETARIA];
const ROLES_GERENCIA: string[] = [
  ROLES_SISTEMA.BROKER,
  ROLES_SISTEMA.SECRETARIA,
];
const ROLES_PUBLICOS_PERMITIDOS: string[] = [
  ROLES_SISTEMA.BROKER,
  ROLES_SISTEMA.SECRETARIA,
  ROLES_SISTEMA.ASESOR,
];

@Injectable()
export class PublicoService {
  constructor(
    private readonly publicoRepository: PublicoRepository,
    private readonly configuracionesRepository: ConfiguracionesRepository,
  ) {}

  async obtenerInicio(): Promise<EquipoPublicoInicio> {
    const [usuarios, propiedades, tipoCambio] = await Promise.all([
      this.publicoRepository.listarEquipoPublico(),
      this.publicoRepository.listarPropiedadesPublicas(),
      this.configuracionesRepository.obtenerConfiguracionSistema(),
    ]);

    const propiedadesValidas = propiedades.filter((propiedad) =>
      this.esPropiedadPublicaValida(propiedad),
    );
    const propiedadesPorAsesor =
      this.agruparPropiedadesPorNombreUsuario(propiedadesValidas);
    const usuariosPublicos = usuarios.filter((usuario) =>
      this.esUsuarioPublicoValido(usuario),
    );

    const gerencia = usuariosPublicos
      .filter((usuario) =>
        ROLES_GERENCIA.includes(usuario.rol?.nombre_rol ?? ''),
      )
      .map((usuario) =>
        this.construirMiembroEquipo(usuario, propiedadesPorAsesor),
      )
      .sort(
        (anterior, siguiente) =>
          ORDEN_GERENCIAL.indexOf(anterior.rol as 'BROKER' | 'SECRETARIA') -
          ORDEN_GERENCIAL.indexOf(siguiente.rol as 'BROKER' | 'SECRETARIA'),
      );

    const asesores = usuariosPublicos
      .filter((usuario) => usuario.rol?.nombre_rol === ROLES_SISTEMA.ASESOR)
      .map((usuario) =>
        this.construirMiembroEquipo(usuario, propiedadesPorAsesor),
      )
      .sort((anterior, siguiente) =>
        anterior.nombre_completo.localeCompare(siguiente.nombre_completo, 'es'),
      );

    return {
      gerencia,
      asesores,
      tipo_cambio: {
        valor: tipoCambio.tipo_cambio_usd_bob,
        updated_at: tipoCambio.updated_at,
      },
    };
  }

  async obtenerAsesor(nombreUsuario: string): Promise<AsesorPublicoDetalle> {
    const [usuarios, propiedades] = await Promise.all([
      this.publicoRepository.listarEquipoPublico(),
      this.publicoRepository.listarPropiedadesPublicas(),
    ]);

    const asesor = usuarios.find(
      (usuario) =>
        this.esUsuarioPublicoValido(usuario) &&
        usuario.rol?.nombre_rol === ROLES_SISTEMA.ASESOR &&
        usuario.nombre_usuario.toUpperCase() === nombreUsuario.toUpperCase(),
    );

    if (!asesor) {
      throw ApiException.noEncontrado('No se encontro el asesor solicitado');
    }

    const propiedadesAsesor = propiedades
      .filter((propiedad) => this.esPropiedadPublicaValida(propiedad))
      .filter(
        (propiedad) =>
          propiedad.colocador?.nombre_usuario.toUpperCase() ===
          asesor.nombre_usuario.toUpperCase(),
      )
      .map((propiedad) => this.construirResumenPropiedad(propiedad));

    return {
      nombre_usuario: asesor.nombre_usuario,
      nombre_completo: this.obtenerNombreCompletoUsuario(asesor),
      url_foto_usuario: asesor.url_foto_usuario,
      correo_electronico: asesor.empleado?.correo_electronico_empleado ?? '',
      telefono: asesor.empleado?.telefono_empleado ?? null,
      sexo_empleado: asesor.empleado?.sexo_empleado ?? '0',
      ciudad_referencia: propiedadesAsesor[0]?.ciudad_direccion ?? null,
      total_propiedades_publicas: propiedadesAsesor.length,
      propiedades: propiedadesAsesor,
    };
  }

  async listarPropiedades(consulta: ListarPropiedadesPublicasDto): Promise<{
    registros: PropiedadPublicaResumen[];
    paginacion: PropiedadPublicaResumen[] extends never
      ? never
      : ReturnType<
          typeof paginarColeccion<PropiedadPublicaResumen>
        >['paginacion'];
    tipo_cambio: {
      valor: number;
      updated_at: string;
    };
  }> {
    const [propiedades, tipoCambio] = await Promise.all([
      this.publicoRepository.listarPropiedadesPublicas(),
      this.configuracionesRepository.obtenerConfiguracionSistema(),
    ]);

    const filtradas = this.aplicarFiltrosPropiedades(
      propiedades.filter((propiedad) =>
        this.esPropiedadPublicaValida(propiedad),
      ),
      consulta,
    ).map((propiedad) => this.construirResumenPropiedad(propiedad));
    const paginacion = paginarColeccion(filtradas, consulta);

    return {
      registros: paginacion.registros,
      paginacion: paginacion.paginacion,
      tipo_cambio: {
        valor: tipoCambio.tipo_cambio_usd_bob,
        updated_at: tipoCambio.updated_at,
      },
    };
  }

  async listarPropiedadesMapa(
    consulta: ListarPropiedadesPublicasDto,
  ): Promise<PropiedadesMapaPublicas> {
    const [propiedades, tipoCambio] = await Promise.all([
      this.publicoRepository.listarPropiedadesPublicas(),
      this.configuracionesRepository.obtenerConfiguracionSistema(),
    ]);

    const consultaMapa = {
      ...consulta,
      soloConCoordenadas: true,
      limite: 200,
    } satisfies ListarPropiedadesPublicasDto;

    const puntos = this.aplicarFiltrosPropiedades(
      propiedades.filter((propiedad) =>
        this.esPropiedadPublicaValida(propiedad),
      ),
      consultaMapa,
    ).map((propiedad) => this.construirPuntoMapa(propiedad));

    return {
      propiedades: puntos,
      tipo_cambio: {
        valor: tipoCambio.tipo_cambio_usd_bob,
        updated_at: tipoCambio.updated_at,
      },
    };
  }

  async obtenerPropiedad(codigoPublico: string): Promise<{
    propiedad: PropiedadPublicaDetalle;
    tipo_cambio: {
      valor: number;
      updated_at: string;
    };
  }> {
    const [propiedad, tipoCambio] = await Promise.all([
      this.publicoRepository.obtenerPropiedadPublicaPorCodigo(
        codigoPublico.toUpperCase(),
      ),
      this.configuracionesRepository.obtenerConfiguracionSistema(),
    ]);

    if (!propiedad || !this.esPropiedadPublicaValida(propiedad)) {
      throw ApiException.noEncontrado(
        'No se encontro la propiedad publica solicitada',
      );
    }

    const galeria = await this.publicoRepository.listarGaleriaPropiedad(
      propiedad.id_propiedad,
    );

    return {
      propiedad: {
        ...this.construirResumenPropiedad(propiedad),
        descripcion_propiedad: propiedad.descripcion_propiedad,
        estado_propiedad: propiedad.estado_propiedad,
        fecha_publicacion_propiedad: propiedad.fecha_publicacion_propiedad,
        direccion: propiedad.direccion,
        detallepropiedad: propiedad.detallepropiedad,
        galeria,
      },
      tipo_cambio: {
        valor: tipoCambio.tipo_cambio_usd_bob,
        updated_at: tipoCambio.updated_at,
      },
    };
  }

  private construirMiembroEquipo(
    usuario: UsuarioEquipoPublicoBase,
    propiedadesPorAsesor: Map<string, PropiedadPublicaBase[]>,
  ): MiembroEquipoPublicoResumen {
    const propiedades = propiedadesPorAsesor.get(usuario.nombre_usuario) ?? [];

    return {
      nombre_usuario: usuario.nombre_usuario,
      nombre_completo: this.obtenerNombreCompletoUsuario(usuario),
      rol: (usuario.rol?.nombre_rol ?? ROLES_SISTEMA.ASESOR) as
        | 'BROKER'
        | 'SECRETARIA'
        | 'ASESOR',
      sexo_empleado: usuario.empleado?.sexo_empleado ?? '0',
      url_foto_usuario: usuario.url_foto_usuario,
      correo_electronico: usuario.empleado?.correo_electronico_empleado ?? '',
      telefono: usuario.empleado?.telefono_empleado ?? null,
      ciudad_referencia: propiedades[0]?.direccion?.ciudad_direccion ?? null,
      total_propiedades_publicas: propiedades.length,
    };
  }

  private construirResumenPropiedad(
    propiedad: PropiedadPublicaBase,
  ): PropiedadPublicaResumen {
    return {
      codigo_publico_propiedad: propiedad.codigo_publico_propiedad,
      titulo_propiedad: propiedad.titulo_propiedad,
      precio_publicado_propiedad: propiedad.precio_publicado_propiedad,
      tipo_operacion_propiedad: propiedad.tipo_operacion_propiedad,
      departamento_direccion:
        propiedad.direccion?.departamento_direccion ?? null,
      ciudad_direccion: propiedad.direccion?.ciudad_direccion ?? null,
      zona_direccion: propiedad.direccion?.zona_direccion ?? null,
      superficie_propiedad: propiedad.superficie_propiedad,
      num_dormitorios: propiedad.detallepropiedad?.num_dormitorios ?? null,
      num_banos: propiedad.detallepropiedad?.num_banos ?? null,
      url_portada: propiedad.portada?.url_imagen ?? null,
      descripcion_portada: propiedad.portada?.descripcion_imagen ?? null,
      asesor_responsable: propiedad.colocador
        ? {
            nombre_usuario: propiedad.colocador.nombre_usuario,
            nombre_completo: this.obtenerNombreCompletoColocador(propiedad),
            url_foto_usuario: propiedad.colocador.url_foto_usuario,
            correo_electronico:
              propiedad.colocador.empleado?.correo_electronico_empleado ?? null,
            telefono: propiedad.colocador.empleado?.telefono_empleado ?? null,
            sexo_empleado: propiedad.colocador.empleado?.sexo_empleado ?? '0',
          }
        : null,
    };
  }

  private construirPuntoMapa(
    propiedad: PropiedadPublicaBase,
  ): PuntoMapaPropiedadPublica {
    return {
      codigo_publico_propiedad: propiedad.codigo_publico_propiedad,
      titulo_propiedad: propiedad.titulo_propiedad,
      tipo_operacion_propiedad: propiedad.tipo_operacion_propiedad,
      precio_publicado_propiedad: propiedad.precio_publicado_propiedad,
      latitud_direccion: Number(propiedad.direccion?.latitud_direccion ?? 0),
      longitud_direccion: Number(propiedad.direccion?.longitud_direccion ?? 0),
      departamento_direccion:
        propiedad.direccion?.departamento_direccion ?? null,
      ciudad_direccion: propiedad.direccion?.ciudad_direccion ?? '',
      zona_direccion: propiedad.direccion?.zona_direccion ?? null,
      calle_direccion: propiedad.direccion?.calle_direccion ?? '',
      url_portada: propiedad.portada?.url_imagen ?? null,
    };
  }

  private aplicarFiltrosPropiedades(
    propiedades: PropiedadPublicaBase[],
    consulta: ListarPropiedadesPublicasDto,
  ) {
    const terminoBusqueda = normalizarTextoEspacios(
      consulta.busqueda ?? '',
    ).toUpperCase();
    const departamentoBusqueda = normalizarTextoEspacios(
      consulta.departamento ?? '',
    ).toUpperCase();
    const ciudadBusqueda = normalizarTextoEspacios(
      consulta.ciudad ?? '',
    ).toUpperCase();

    return propiedades
      .filter((propiedad) => {
        if (
          consulta.tipoOperacion &&
          propiedad.tipo_operacion_propiedad !== consulta.tipoOperacion
        ) {
          return false;
        }

        if (
          consulta.precioMin !== undefined &&
          propiedad.precio_publicado_propiedad < consulta.precioMin
        ) {
          return false;
        }

        if (
          consulta.precioMax !== undefined &&
          propiedad.precio_publicado_propiedad > consulta.precioMax
        ) {
          return false;
        }

        if (
          consulta.dormitoriosMin !== undefined &&
          (propiedad.detallepropiedad?.num_dormitorios ?? 0) <
            consulta.dormitoriosMin
        ) {
          return false;
        }

        if (
          consulta.banosMin !== undefined &&
          (propiedad.detallepropiedad?.num_banos ?? 0) < consulta.banosMin
        ) {
          return false;
        }

        if (
          consulta.ambientesMin !== undefined &&
          (propiedad.detallepropiedad?.num_ambientes ?? 0) <
            consulta.ambientesMin
        ) {
          return false;
        }

        if (
          consulta.superficieMin !== undefined &&
          (propiedad.superficie_propiedad ?? 0) < consulta.superficieMin
        ) {
          return false;
        }

        if (departamentoBusqueda) {
          const departamentoActual = (
            propiedad.direccion?.departamento_direccion ?? ''
          ).toUpperCase();

          if (departamentoActual !== departamentoBusqueda) {
            return false;
          }
        }

        if (
          consulta.soloConCoordenadas &&
          (!propiedad.direccion?.latitud_direccion ||
            !propiedad.direccion?.longitud_direccion)
        ) {
          return false;
        }

        if (
          consulta.tienePiscina &&
          !propiedad.detallepropiedad?.tiene_piscina
        ) {
          return false;
        }

        if (consulta.tieneGaraje && !propiedad.detallepropiedad?.tiene_garaje) {
          return false;
        }

        if (consulta.tieneJardin && !propiedad.detallepropiedad?.tiene_jardin) {
          return false;
        }

        if (
          consulta.tieneTerraza &&
          !propiedad.detallepropiedad?.tiene_terraza
        ) {
          return false;
        }

        if (
          consulta.tieneAmoblado &&
          !propiedad.detallepropiedad?.tiene_amoblado
        ) {
          return false;
        }

        if (
          consulta.aceptaMascotas &&
          !propiedad.detallepropiedad?.acepta_mascotas
        ) {
          return false;
        }

        if (ciudadBusqueda) {
          const ciudadActual =
            propiedad.direccion?.ciudad_direccion.toUpperCase() ?? '';

          if (!ciudadActual.includes(ciudadBusqueda)) {
            return false;
          }
        }

        if (!terminoBusqueda) {
          return true;
        }

        const valores = [
          propiedad.codigo_publico_propiedad,
          propiedad.titulo_propiedad,
          propiedad.direccion?.departamento_direccion ?? '',
          propiedad.direccion?.ciudad_direccion ?? '',
          propiedad.direccion?.zona_direccion ?? '',
          propiedad.direccion?.calle_direccion ?? '',
        ]
          .join(' ')
          .toUpperCase();

        return valores.includes(terminoBusqueda);
      })
      .sort((anterior, siguiente) =>
        anterior.titulo_propiedad.localeCompare(
          siguiente.titulo_propiedad,
          'es',
        ),
      );
  }

  private agruparPropiedadesPorNombreUsuario(
    propiedades: PropiedadPublicaBase[],
  ) {
    const propiedadesPorUsuario = new Map<string, PropiedadPublicaBase[]>();

    for (const propiedad of propiedades) {
      const nombreUsuario = propiedad.colocador?.nombre_usuario;

      if (!nombreUsuario) {
        continue;
      }

      const actual = propiedadesPorUsuario.get(nombreUsuario) ?? [];
      actual.push(propiedad);
      propiedadesPorUsuario.set(nombreUsuario, actual);
    }

    return propiedadesPorUsuario;
  }

  private esUsuarioPublicoValido(usuario: UsuarioEquipoPublicoBase) {
    return (
      usuario.es_activo_usuario &&
      !usuario.deleted_at &&
      Boolean(usuario.empleado?.es_activo_empleado) &&
      !usuario.empleado?.deleted_at &&
      ROLES_PUBLICOS_PERMITIDOS.includes(usuario.rol?.nombre_rol ?? '')
    );
  }

  private esPropiedadPublicaValida(propiedad: PropiedadPublicaBase) {
    return (
      propiedad.estado_propiedad === 'disponible' &&
      propiedad.colocador?.rol?.nombre_rol === ROLES_SISTEMA.ASESOR &&
      Boolean(propiedad.colocador.es_activo_usuario) &&
      !propiedad.colocador.deleted_at &&
      Boolean(propiedad.colocador.empleado?.es_activo_empleado) &&
      !propiedad.colocador.empleado?.deleted_at
    );
  }

  private obtenerNombreCompletoUsuario(usuario: UsuarioEquipoPublicoBase) {
    return [
      usuario.empleado?.nombres_completo_empleado ?? '',
      usuario.empleado?.apellidos_completo_empleado ?? '',
    ]
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private obtenerNombreCompletoColocador(propiedad: PropiedadPublicaBase) {
    return [
      propiedad.colocador?.empleado?.nombres_completo_empleado ?? '',
      propiedad.colocador?.empleado?.apellidos_completo_empleado ?? '',
    ]
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
