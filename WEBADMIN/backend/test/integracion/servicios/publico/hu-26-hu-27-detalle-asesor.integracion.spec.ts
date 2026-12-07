import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import { crearPropiedadPublicaPrueba } from '../../../soporte/datos-publicos-prueba';
import { crearPublicoIntegracion } from '../../../soporte/integracion-prueba';

describe('Prueba de integracion - HU-26/HU-27. Detalle publico y perfil de asesor', () => {
  let contexto: ReturnType<typeof crearPublicoIntegracion>;

  const asesorPublico = {
    id_usuario: 'asesor-publico',
    nombre_usuario: 'ASESORPRUEBA',
    es_activo_usuario: true,
    deleted_at: null,
    url_foto_usuario: null,
    empleado: {
      nombres_completo_empleado: 'ASESOR',
      apellidos_completo_empleado: 'PRUEBA',
      correo_electronico_empleado: 'asesor@agencia.com',
      telefono_empleado: '59170000000',
      es_activo_empleado: true,
      deleted_at: null,
    },
    rol: {
      nombre_rol: 'ASESOR',
    },
  };

  beforeEach(() => {
    contexto = crearPublicoIntegracion();
    contexto.configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue(
      {
        tipo_cambio_usd_bob: 7,
        updated_at: '2026-05-27T00:00:00.000Z',
      },
    );
  });

  it('HU-26-CA-01: debe mostrar detalle publico completo de propiedad disponible', async () => {
    const propiedad = crearPropiedadPublicaPrueba(2);
    contexto.publicoRepository.obtenerPropiedadPublicaPorCodigo.mockResolvedValue(
      propiedad,
    );
    contexto.publicoRepository.listarGaleriaPropiedad.mockResolvedValue([
      {
        url_imagen: 'https://imagenes.test/galeria.webp',
        descripcion_imagen: 'Galeria',
        orden_imagen: 0,
      },
    ]);

    const respuesta = await contexto.publicoService.obtenerPropiedad('VENTA-2');

    expect(respuesta.propiedad).toMatchObject({
      codigo_publico_propiedad: 'VENTA-2',
      direccion: propiedad.direccion,
    });
    expect(respuesta.propiedad.galeria).toHaveLength(1);
  });

  it('HU-26-CA-04: debe ocultar detalle cuando la propiedad no esta disponible', async () => {
    contexto.publicoRepository.obtenerPropiedadPublicaPorCodigo.mockResolvedValue(
      {
        ...crearPropiedadPublicaPrueba(2),
        estado_propiedad: 'vendida',
      },
    );

    await esperarFalloApi(
      contexto.publicoService.obtenerPropiedad('VENTA-2'),
      404,
      'No se encontro la propiedad publica solicitada',
    );
  });

  it('HU-27-CA-01: debe mostrar perfil publico del asesor activo y sus propiedades', async () => {
    contexto.publicoRepository.listarEquipoPublico.mockResolvedValue([
      asesorPublico,
    ]);
    contexto.publicoRepository.listarPropiedadesPublicas.mockResolvedValue([
      crearPropiedadPublicaPrueba(2),
      crearPropiedadPublicaPrueba(4),
    ]);

    const respuesta =
      await contexto.publicoService.obtenerAsesor('ASESORPRUEBA');

    expect(respuesta.nombre_usuario).toBe('ASESORPRUEBA');
    expect(respuesta.total_propiedades_publicas).toBe(2);
  });

  it('HU-27-CA-04: debe rechazar usuario inexistente, inactivo o que no sea asesor', async () => {
    contexto.publicoRepository.listarEquipoPublico.mockResolvedValue([
      {
        ...asesorPublico,
        nombre_usuario: 'BROKERPRUEBA',
        rol: { nombre_rol: 'BROKER' },
      },
    ]);
    contexto.publicoRepository.listarPropiedadesPublicas.mockResolvedValue([]);

    await esperarFalloApi(
      contexto.publicoService.obtenerAsesor('BROKERPRUEBA'),
      404,
      'No se encontro el asesor solicitado',
    );
  });
});
