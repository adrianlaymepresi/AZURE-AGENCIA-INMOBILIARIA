import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import { crearPropiedadesServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-11. PropiedadesService + detalle repository', () => {
  let contexto: ReturnType<typeof crearPropiedadesServiceUnitario>;

  beforeEach(() => {
    contexto = crearPropiedadesServiceUnitario();
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ codigo_catastral_propiedad: 'CAT-1' }),
    );
    contexto.detallePropiedadRepository.obtenerPorIdPropiedad.mockResolvedValue(
      null,
    );
    contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion.mockResolvedValue(
      null,
    );
    contexto.detallePropiedadRepository.crear.mockResolvedValue(undefined);
  });

  it('HU-11-CA-01: debe guardar detalle asociado a propiedad existente', async () => {
    const respuesta = await contexto.propiedadesService.crearDetalle(
      idsPrueba.propiedad,
      {
        num_dormitorios: 2,
        num_banos: 1,
        num_ambientes: 4,
        capacidad_estacionamiento: 0,
        piso_propiedad: '0',
        numero_unidad_propiedad: 'PB',
      } as never,
    );

    expect(contexto.detallePropiedadRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        num_dormitorios: 2,
        piso_propiedad: '0',
      }),
    );
    expect(respuesta.mensaje).toBe('Detalle de propiedad creado correctamente');
  });

  it('HU-11-CA-02: debe rechazar dormitorios mayores a ambientes', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.crearDetalle(idsPrueba.propiedad, {
        num_dormitorios: 5,
        num_banos: 2,
        num_ambientes: 3,
        capacidad_estacionamiento: 0,
      } as never),
      400,
      'El numero de dormitorios no puede ser mayor al numero de ambientes',
    );
  });

  it('HU-11-CA-03: debe rechazar detalle duplicado por catastral, piso y unidad', async () => {
    contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion.mockResolvedValue(
      {
        codigo_publico_propiedad: 'VENTA-9',
      },
    );

    await esperarFalloApi(
      contexto.propiedadesService.crearDetalle(idsPrueba.propiedad, {
        num_dormitorios: 2,
        num_banos: 1,
        num_ambientes: 3,
        capacidad_estacionamiento: 0,
        piso_propiedad: '1',
        numero_unidad_propiedad: 'A',
      } as never),
      409,
      'Ya existe otra propiedad con el mismo codigo catastral, piso y unidad',
    );
  });
});
