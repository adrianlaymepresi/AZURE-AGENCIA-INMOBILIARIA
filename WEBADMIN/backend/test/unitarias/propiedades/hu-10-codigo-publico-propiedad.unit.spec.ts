import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../soporte/datos-prueba';
import { crearPropiedadesServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-10. Codigo publico de propiedad', () => {
  let contexto: ReturnType<typeof crearPropiedadesServiceUnitario>;

  beforeEach(() => {
    contexto = crearPropiedadesServiceUnitario();
  });

  it('HU-10-CA-02 / RF-23: debe solicitar codigo publico segun tipo de operacion al crear propiedad', async () => {
    contexto.propiedadesRepository.generarCodigoPublico.mockResolvedValue(
      'VENTA-1',
    );
    contexto.propiedadesRepository.crear.mockResolvedValue({
      id_propiedad: idsPrueba.propiedad,
    });
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
      id_propiedad: idsPrueba.propiedad,
      codigo_publico_propiedad: 'VENTA-1',
    });

    await contexto.propiedadesService.crear({
      id_direccion: 'direccion-id',
      id_propietario: 'propietario-id',
      titulo_propiedad: 'Casa en venta',
      precio_publicado_propiedad: 90000,
      tipo_operacion_propiedad: 'venta',
    } as never);

    expect(
      contexto.propiedadesRepository.generarCodigoPublico,
    ).toHaveBeenCalledWith('venta');
    expect(contexto.propiedadesRepository.crear.mock.calls[0][0]).toMatchObject(
      {
        codigo_publico_propiedad: 'VENTA-1',
        estado_propiedad: 'disponible',
      },
    );
  });

  it('HU-10-CA-04 / RF-24: debe regenerar codigo publico cuando cambia el tipo de operacion', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        fecha_captacion_propiedad: '2026-05-01',
        fecha_publicacion_propiedad: '2026-05-02',
        porcentaje_captacion_propiedad: 5,
        porcentaje_colocacion_propiedad: 5,
        porcentaje_ganancia_empresa_propiedad: 20,
        codigo_catastral_propiedad: null,
        detallepropiedad: null,
      }),
    );
    contexto.propiedadesRepository.generarCodigoPublico.mockResolvedValue(
      'ALQUILER-1',
    );
    contexto.propiedadesRepository.actualizar.mockResolvedValue(undefined);

    await contexto.propiedadesService.actualizar(idsPrueba.propiedad, {
      tipo_operacion_propiedad: 'alquiler',
    } as never);

    expect(
      contexto.propiedadesRepository.actualizar.mock.calls[0][1],
    ).toMatchObject({
      tipo_operacion_propiedad: 'alquiler',
      codigo_publico_propiedad: 'ALQUILER-1',
    });
  });
});
