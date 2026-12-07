import { describe, expect, it } from '@jest/globals';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { Type } from '@nestjs/common';
import { PaginacionQueryDto } from '../../../src/common/dto/paginacion-query.dto';
import { crearExcepcionValidacion } from '../../../src/common/utils/validacion.util';
import { ActualizarClienteDto } from '../../../src/modules/clientes/dto/actualizar-cliente.dto';
import { ActualizarDireccionDto } from '../../../src/modules/direcciones/dto/actualizar-direccion.dto';
import { BuscarDireccionMapaDto } from '../../../src/modules/direcciones/dto/buscar-direccion-mapa.dto';
import { BuscarDireccionReversaDto } from '../../../src/modules/direcciones/dto/buscar-direccion-reversa.dto';
import { CrearDireccionDto } from '../../../src/modules/direcciones/dto/crear-direccion.dto';
import { ActualizarDocumentoPropiedadDto } from '../../../src/modules/documentos-propiedad/dto/actualizar-documento-propiedad.dto';
import { CrearDocumentoPropiedadDto } from '../../../src/modules/documentos-propiedad/dto/crear-documento-propiedad.dto';
import { ActualizarEmpleadoDto } from '../../../src/modules/empleados/dto/actualizar-empleado.dto';
import { ActualizarContratoDto } from '../../../src/modules/pagos/dto/actualizar-contrato.dto';
import { BuscarPropiedadesContratoDto } from '../../../src/modules/pagos/dto/buscar-propiedades-contrato.dto';
import { ActualizarDetallePropiedadDto } from '../../../src/modules/propiedades/dto/actualizar-detalle-propiedad.dto';
import { ActualizarPropiedadDto } from '../../../src/modules/propiedades/dto/actualizar-propiedad.dto';
import { CrearDetallePropiedadDto } from '../../../src/modules/propiedades/dto/crear-detalle-propiedad.dto';
import { ListarPropiedadesMovilDto } from '../../../src/modules/propiedades/dto/listar-propiedades-movil.dto';
import { ActualizarPropietarioDto } from '../../../src/modules/propietarios/dto/actualizar-propietario.dto';
import { ListarPropiedadesPublicasDto } from '../../../src/modules/publico/dto/listar-propiedades-publicas.dto';
import { ActualizarVisitaMovilDto } from '../../../src/modules/visitas/dto/actualizar-visita-movil.dto';
import { ActualizarVisitaDto } from '../../../src/modules/visitas/dto/actualizar-visita.dto';
import { BuscarAsesoresVisitaDto } from '../../../src/modules/visitas/dto/buscar-asesores-visita.dto';
import { BuscarClientesVisitaDto } from '../../../src/modules/visitas/dto/buscar-clientes-visita.dto';
import { BuscarPropiedadesAsesorVisitaDto } from '../../../src/modules/visitas/dto/buscar-propiedades-asesor-visita.dto';
import { BuscarPropiedadesVisitaMovilDto } from '../../../src/modules/visitas/dto/buscar-propiedades-visita-movil.dto';

const tuberiaValidacion = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: crearExcepcionValidacion,
});

const validar = <T>(
  clase: Type<T>,
  cuerpo: Record<string, unknown>,
  tipo: 'body' | 'query' = 'body',
) =>
  tuberiaValidacion.transform(cuerpo, {
    type: tipo,
    metatype: clase,
  }) as Promise<T>;

const camposRechazados = async (
  clase: Type<unknown>,
  cuerpo: Record<string, unknown>,
  tipo: 'body' | 'query' = 'body',
) => {
  try {
    await validar(clase, cuerpo, tipo);
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    const respuesta = (error as BadRequestException).getResponse() as {
      errores: Array<{ campo: string }>;
    };
    return respuesta.errores.map((errorCampo) => errorCampo.campo);
  }
  throw new Error('Se esperaba un rechazo de validacion');
};

const UUID = '3f1d2c4b-5a6e-4f70-8a91-b2c3d4e5f607';

describe('Contratos de validacion de DTO con la configuracion real del ValidationPipe', () => {
  it('HU-11 POSITIVO: el detalle de propiedad completo convierte numeros y conserva booleanos', async () => {
    const booleanos = Object.fromEntries(
      [
        'tiene_jardin',
        'tiene_piscina',
        'tiene_garaje',
        'tiene_garaje_techado',
        'tiene_ascensor',
        'tiene_balcon',
        'tiene_terraza',
        'tiene_sala_estar',
        'tiene_cocina_equipada',
        'tiene_lavanderia',
        'tiene_deposito',
        'tiene_escritorio',
        'tiene_parrillero',
        'tiene_gas_domiciliario',
        'tiene_agua_domiciliaria',
        'tiene_electricidad_domiciliaria',
        'tiene_internet',
        'tiene_amoblado',
        'acepta_mascotas',
      ].map((campo) => [campo, true]),
    );
    const cuerpo = {
      num_dormitorios: '3',
      num_banos: '2',
      num_ambientes: '6',
      num_pisos: '2',
      piso_propiedad: '  2  ',
      numero_unidad_propiedad: '  B-1 ',
      capacidad_estacionamiento: '1',
      superficie_construida: '120.5',
      antiguedad_anios: '10',
      estado_construccion: 'bueno',
      ...booleanos,
    };

    const creado = await validar(CrearDetallePropiedadDto, cuerpo);
    const actualizado = await validar(ActualizarDetallePropiedadDto, cuerpo);

    for (const dto of [creado, actualizado]) {
      expect(dto).toMatchObject({
        num_dormitorios: 3,
        superficie_construida: 120.5,
        antiguedad_anios: 10,
        tiene_jardin: true,
        acepta_mascotas: true,
      });
    }
  });

  it('HU-11 NEGATIVO: rechaza cantidades negativas, estado de construccion fuera de catalogo y propiedades no declaradas', async () => {
    const campos = await camposRechazados(ActualizarDetallePropiedadDto, {
      num_dormitorios: -1,
      estado_construccion: 'demolido',
      campo_inventado: 1,
    });

    expect(campos).toEqual(
      expect.arrayContaining([
        'num_dormitorios',
        'estado_construccion',
        'campo_inventado',
      ]),
    );
  });

  it('HU-10 POSITIVO: la actualizacion de propiedad normaliza espacios y convierte precios', async () => {
    const dto = await validar(ActualizarPropiedadDto, {
      id_direccion: UUID,
      id_propietario: UUID,
      codigo_catastral_propiedad: '  CAT   01 ',
      titulo_propiedad: '  Casa   amplia ',
      descripcion_propiedad: '  Con   jardin ',
      precio_publicado_propiedad: '1500.50',
      superficie_propiedad: '200',
      tipo_operacion_propiedad: 'alquiler',
      id_usuario_captador: UUID,
      id_usuario_colocador: UUID,
      fecha_captacion_propiedad: '2026-01-10',
      porcentaje_captacion_propiedad: '5',
      porcentaje_colocacion_propiedad: '5',
      porcentaje_ganancia_empresa_propiedad: '20',
    });

    expect(dto).toMatchObject({
      codigo_catastral_propiedad: 'CAT 01',
      titulo_propiedad: 'Casa amplia',
      descripcion_propiedad: 'Con jardin',
      precio_publicado_propiedad: 1500.5,
      porcentaje_ganancia_empresa_propiedad: 20,
    });
  });

  it('HU-10 LIMITE: rechaza un porcentaje mayor a 100 y una fecha de captacion futura', async () => {
    const campos = await camposRechazados(ActualizarPropiedadDto, {
      porcentaje_captacion_propiedad: 100.01,
      fecha_captacion_propiedad: '2999-01-01',
    });

    expect(campos).toEqual(
      expect.arrayContaining([
        'porcentaje_captacion_propiedad',
        'fecha_captacion_propiedad',
      ]),
    );
  });

  it.each([
    ['true', true],
    ['TRUE', true],
    ['false', false],
    ['1', false],
    [1, true],
    [0, false],
    [true, true],
    ['', undefined],
  ])(
    'HU-24 LIMITE: el filtro booleano publico %p se interpreta como %p',
    async (valor, esperado) => {
      const dto = await validar(
        ListarPropiedadesPublicasDto,
        { tienePiscina: valor as never },
        'query',
      );

      expect(dto.tienePiscina).toBe(esperado);
    },
  );

  it('HU-24 POSITIVO: convierte todos los filtros numericos del catalogo publico', async () => {
    const dto = await validar(
      ListarPropiedadesPublicasDto,
      {
        tipoOperacion: 'venta',
        precioMin: '100',
        precioMax: '5000',
        dormitoriosMin: '2',
        banosMin: '1',
        ambientesMin: '3',
        superficieMin: '50',
        tieneGaraje: 'true',
        tieneJardin: 'false',
        tieneTerraza: 'true',
        tieneAmoblado: 'true',
        aceptaMascotas: 'true',
        soloConCoordenadas: 'true',
        ciudad: 'La Paz',
        departamento: 'LA PAZ',
        limite: '12',
      },
      'query',
    );

    expect(dto).toMatchObject({
      precioMin: 100,
      precioMax: 5000,
      dormitoriosMin: 2,
      superficieMin: 50,
      tieneGaraje: true,
      tieneJardin: false,
      limite: 12,
    });
  });

  it('HU-24 LIMITE: un filtro booleano no interpretable (objeto) se descarta como filtro no enviado', async () => {
    const dto = await validar(
      ListarPropiedadesPublicasDto,
      { tienePiscina: { valor: true } as never },
      'query',
    );

    expect(dto.tienePiscina).toBeUndefined();
  });

  it('HU-20 POSITIVO: la paginacion convierte numeros y booleanos de query', async () => {
    const dto = await validar(
      PaginacionQueryDto,
      {
        pagina: '2',
        limite: '50',
        soloActivos: 'true',
        estadoRegistro: 'archivados',
      },
      'query',
    );

    expect(dto).toMatchObject({
      pagina: 2,
      limite: 50,
      soloActivos: true,
      estadoRegistro: 'archivados',
    });
  });

  it('HU-20 LIMITE: la paginacion rechaza limite 51 y pagina 0', async () => {
    const campos = await camposRechazados(
      PaginacionQueryDto,
      { pagina: '0', limite: '51' },
      'query',
    );

    expect(campos).toEqual(expect.arrayContaining(['pagina', 'limite']));
  });

  it('HU-09 POSITIVO: direcciones normalizan departamento, textos y coordenadas en creacion y actualizacion', async () => {
    const actualizado = await validar(ActualizarDireccionDto, {
      departamento_direccion: ' cochabamba ',
      ciudad_direccion: '  Cochabamba  ',
      zona_direccion: '  Centro ',
      calle_direccion: ' Av.  Heroinas #12 ',
      latitud_direccion: '-17.3935',
      longitud_direccion: '-66.157',
    });
    const reversa = await validar(
      BuscarDireccionReversaDto,
      {
        latitud_direccion: '-16.5',
        longitud_direccion: '-68.1',
        proveedor: 'google',
      },
      'query',
    );
    const mapa = await validar(
      BuscarDireccionMapaDto,
      { texto: '  Plaza   Murillo ', proveedor: 'openstreetmap' },
      'query',
    );

    expect(actualizado).toMatchObject({
      departamento_direccion: 'COCHABAMBA',
      ciudad_direccion: 'Cochabamba',
      calle_direccion: 'Av. Heroinas #12',
      latitud_direccion: -17.3935,
    });
    expect(reversa).toMatchObject({
      latitud_direccion: -16.5,
      longitud_direccion: -68.1,
    });
    expect(mapa.texto).toBe('Plaza Murillo');
  });

  it('HU-09 NEGATIVO: una direccion con departamento numerico y calle con simbolos invalidos es rechazada', async () => {
    const campos = await camposRechazados(CrearDireccionDto, {
      departamento_direccion: 5,
      ciudad_direccion: 'La Paz',
      calle_direccion: 'Calle <script>',
      latitud_direccion: -16,
      longitud_direccion: -68,
    });

    expect(campos).toEqual(
      expect.arrayContaining(['departamento_direccion', 'calle_direccion']),
    );
  });

  it('HU-05 HU-07 HU-08 POSITIVO: las actualizaciones de personas normalizan espacios', async () => {
    const cliente = await validar(ActualizarClienteDto, {
      nombres_completo_cliente: '  ana   maria ',
      apellidos_completo_cliente: ' perez ',
      presupuesto_max_cliente: '1000.25',
    });
    const empleado = await validar(ActualizarEmpleadoDto, {
      nombres_completo_empleado: ' luis  ',
      apellidos_completo_empleado: ' rios ',
    });
    const propietario = await validar(ActualizarPropietarioDto, {
      nombres_completo_propietario: ' jose  luis ',
      apellidos_completo_propietario: ' mamani ',
    });

    expect(cliente).toMatchObject({
      nombres_completo_cliente: 'ana maria',
      presupuesto_max_cliente: 1000.25,
    });
    expect(empleado).toMatchObject({
      nombres_completo_empleado: 'luis',
      apellidos_completo_empleado: 'rios',
    });
    expect(propietario).toMatchObject({
      nombres_completo_propietario: 'jose luis',
    });
  });

  it('HU-12 HU-13 POSITIVO: los DTO de documentos normalizan nombre y observaciones', async () => {
    const creado = await validar(CrearDocumentoPropiedadDto, {
      nombre_archivo_original: '  Titulo   final ',
      tipo_documento: 'titulo',
      observaciones_documento: '  Copia   legalizada ',
    });
    const actualizado = await validar(ActualizarDocumentoPropiedadDto, {
      nombre_archivo_original: ' Plano ',
      observaciones_documento: ' ok ',
    });

    expect(creado).toMatchObject({
      nombre_archivo_original: 'Titulo final',
      observaciones_documento: 'Copia legalizada',
    });
    expect(actualizado).toMatchObject({
      nombre_archivo_original: 'Plano',
      observaciones_documento: 'ok',
    });
  });

  it('HU-14 POSITIVO: actualizar contrato y buscar propiedades de contrato convierten valores numericos y textos', async () => {
    const contrato = await validar(ActualizarContratoDto, {
      precio_cierre_contrato: '1500.75',
      observaciones_contrato: '  Firma   pendiente ',
      modalidad_pago_contrato: 'cuotas',
    });
    const busqueda = await validar(
      BuscarPropiedadesContratoDto,
      { pagina: '2', limite: '5', busqueda: 'VENTA', campoBusqueda: 'titulo' },
      'query',
    );

    expect(contrato).toMatchObject({
      precio_cierre_contrato: 1500.75,
      modalidad_pago_contrato: 'cuotas',
    });
    expect(busqueda).toMatchObject({
      pagina: 2,
      limite: 5,
      campoBusqueda: 'titulo',
    });
  });

  it('HU-14 LIMITE: rechaza precio de cierre 0 y con 3 decimales', async () => {
    expect(
      await camposRechazados(ActualizarContratoDto, {
        precio_cierre_contrato: 0,
      }),
    ).toContain('precio_cierre_contrato');
    expect(
      await camposRechazados(ActualizarContratoDto, {
        precio_cierre_contrato: 10.123,
      }),
    ).toContain('precio_cierre_contrato');
  });

  it('HU-17 HU-41 POSITIVO: las actualizaciones de visita web y movil convierten duraciones y normalizan textos', async () => {
    const web = await validar(ActualizarVisitaDto, {
      id_cliente: null,
      fecha_cita: '2027-01-10',
      hora_inicio_cita: '10:30',
      duracion_minutos_cita: '210',
      lugar_encuentro_cita: '  Porton  ',
      nota_cita: '  Llevar   llaves ',
    });
    const movil = await validar(ActualizarVisitaMovilDto, {
      duracion_minutos_cita: '90',
      recordatorio_minutos_cita: '45',
      lugar_encuentro_cita: ' Esquina ',
      nota_cita: ' Nota ',
    });

    expect(web).toMatchObject({
      duracion_minutos_cita: 210,
      lugar_encuentro_cita: 'Porton',
      nota_cita: 'Llevar llaves',
      id_cliente: null,
    });
    expect(movil).toMatchObject({
      duracion_minutos_cita: 90,
      recordatorio_minutos_cita: 45,
      lugar_encuentro_cita: 'Esquina',
    });
  });

  it('HU-16 HU-40 LIMITE: rechaza duraciones fuera del catalogo web (60) y movil (45)', async () => {
    expect(
      await camposRechazados(ActualizarVisitaDto, {
        duracion_minutos_cita: 60,
      }),
    ).toContain('duracion_minutos_cita');
    expect(
      await camposRechazados(ActualizarVisitaMovilDto, {
        duracion_minutos_cita: 45,
      }),
    ).toContain('duracion_minutos_cita');
  });

  it('HU-16 HU-40 POSITIVO: los DTO de busqueda de visitas y propiedades moviles aplican sus valores por defecto', async () => {
    const asesores = await validar(BuscarAsesoresVisitaDto, {}, 'query');
    const clientes = await validar(BuscarClientesVisitaDto, {}, 'query');
    const propiedadesAsesor = await validar(
      BuscarPropiedadesAsesorVisitaDto,
      { id_usuario_asesor: UUID },
      'query',
    );
    const propiedadesMovil = await validar(
      BuscarPropiedadesVisitaMovilDto,
      {},
      'query',
    );
    const listadoMovil = await validar(
      ListarPropiedadesMovilDto,
      { pagina: '2', limite: '5' },
      'query',
    );

    expect(asesores.campoBusqueda).toBe('nombre');
    expect(clientes.campoBusqueda).toBe('nombre');
    expect(propiedadesAsesor.campoBusqueda).toBe('titulo');
    expect(propiedadesMovil.campoBusqueda).toBe('titulo');
    expect(listadoMovil).toMatchObject({ pagina: 2, limite: 5 });
  });

  it('HU-45 LIMITE: el listado movil de propiedades rechaza limite 6', async () => {
    expect(
      await camposRechazados(
        ListarPropiedadesMovilDto,
        { limite: '6' },
        'query',
      ),
    ).toContain('limite');
  });
});
