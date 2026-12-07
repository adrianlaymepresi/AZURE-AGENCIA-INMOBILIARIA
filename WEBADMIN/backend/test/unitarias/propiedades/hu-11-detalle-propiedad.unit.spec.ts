import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../soporte/datos-prueba';
import { crearPropiedadesServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-11. Gestion del detalle de propiedad', () => {
  let contexto: ReturnType<typeof crearPropiedadesServiceUnitario>;

  beforeEach(() => {
    contexto = crearPropiedadesServiceUnitario();
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        codigo_catastral_propiedad: 'CAT-100',
      }),
    );
    contexto.detallePropiedadRepository.obtenerPorIdPropiedad.mockResolvedValue(
      null,
    );
    contexto.detallePropiedadRepository.buscarDuplicadoPorCatastralUbicacion.mockResolvedValue(
      null,
    );
    contexto.detallePropiedadRepository.crear.mockResolvedValue(undefined);
  });

  it('HU-11-CA-02 / RF-21: debe rechazar dormitorios mayores al numero de ambientes', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.crearDetalle(idsPrueba.propiedad, {
        num_dormitorios: 4,
        num_banos: 2,
        num_ambientes: 3,
        capacidad_estacionamiento: 0,
      } as never),
      400,
      'El numero de dormitorios no puede ser mayor al numero de ambientes',
    );
    expect(contexto.detallePropiedadRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-11-CA-01 / RF-21: debe registrar detalle cuando cantidades habitacionales son coherentes', async () => {
    const respuesta = await contexto.propiedadesService.crearDetalle(
      idsPrueba.propiedad,
      {
        num_dormitorios: 2,
        num_banos: 1,
        num_ambientes: 3,
        capacidad_estacionamiento: 0,
      } as never,
    );

    expect(contexto.detallePropiedadRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        num_dormitorios: 2,
        num_ambientes: 3,
      }),
    );
    expect(respuesta.mensaje).toBe('Detalle de propiedad creado correctamente');
  });
});
