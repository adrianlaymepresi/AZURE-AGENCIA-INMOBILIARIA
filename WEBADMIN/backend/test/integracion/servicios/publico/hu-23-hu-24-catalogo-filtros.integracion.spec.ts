import { beforeEach, describe, expect, it } from '@jest/globals';
import { crearPropiedadesPublicasPrueba } from '../../../soporte/datos-publicos-prueba';
import { crearPublicoIntegracion } from '../../../soporte/integracion-prueba';

describe('Prueba de integracion - HU-23/HU-24. PublicoService + catalogo + filtros + tipo de cambio', () => {
  let contexto: ReturnType<typeof crearPublicoIntegracion>;

  beforeEach(() => {
    contexto = crearPublicoIntegracion();
    contexto.configuracionesRepository.obtenerConfiguracionSistema.mockResolvedValue(
      {
        tipo_cambio_usd_bob: 7,
        updated_at: '2026-05-27T00:00:00.000Z',
      },
    );
  });

  it('HU-23-CA-01: debe mostrar solo propiedades disponibles con asesor colocador valido', async () => {
    const propiedades = [
      ...crearPropiedadesPublicasPrueba(3),
      {
        ...crearPropiedadesPublicasPrueba(1)[0],
        codigo_publico_propiedad: 'VENTA-NO-VISIBLE',
        estado_propiedad: 'vendida',
      },
    ];

    contexto.publicoRepository.listarPropiedadesPublicas.mockResolvedValue(
      propiedades,
    );

    const respuesta = await contexto.publicoService.listarPropiedades({
      pagina: 1,
      limite: 10,
    } as never);

    expect(respuesta.registros).toHaveLength(3);
    expect(
      respuesta.registros.some(
        (propiedad) =>
          propiedad.codigo_publico_propiedad === 'VENTA-NO-VISIBLE',
      ),
    ).toBe(false);
    expect(respuesta.tipo_cambio.valor).toBe(7);
  });

  it('HU-24-CA-01: debe aplicar filtros por operacion, precio y ubicacion', async () => {
    contexto.publicoRepository.listarPropiedadesPublicas.mockResolvedValue(
      crearPropiedadesPublicasPrueba(8),
    );

    const respuesta = await contexto.publicoService.listarPropiedades({
      tipoOperacion: 'venta',
      precioMin: 80000,
      precioMax: 80010,
      departamento: 'CHUQUISACA',
      pagina: 1,
      limite: 10,
    } as never);

    expect(
      respuesta.registros.every(
        (propiedad) =>
          propiedad.tipo_operacion_propiedad === 'venta' &&
          propiedad.departamento_direccion === 'CHUQUISACA',
      ),
    ).toBe(true);
  });

  it('HU-24-CA-04: debe devolver lista vacia controlada si no hay resultados', async () => {
    contexto.publicoRepository.listarPropiedadesPublicas.mockResolvedValue(
      crearPropiedadesPublicasPrueba(3),
    );

    const respuesta = await contexto.publicoService.listarPropiedades({
      busqueda: 'NO EXISTE',
      pagina: 1,
      limite: 10,
    } as never);

    expect(respuesta.registros).toEqual([]);
    expect(respuesta.paginacion.total).toBe(0);
  });
});
