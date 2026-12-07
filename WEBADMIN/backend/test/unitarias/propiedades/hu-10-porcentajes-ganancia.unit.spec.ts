import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import { crearPropiedadesServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-10. Porcentajes de ganancia de propiedad', () => {
  let contexto: ReturnType<typeof crearPropiedadesServiceUnitario>;

  beforeEach(() => {
    contexto = crearPropiedadesServiceUnitario();
  });

  it('HU-10-CA-05 / RF-20: debe rechazar suma de porcentajes mayor a 49', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.crear({
        id_direccion: 'direccion-id',
        id_propietario: 'propietario-id',
        titulo_propiedad: 'Casa con porcentajes invalidos',
        precio_publicado_propiedad: 100000,
        tipo_operacion_propiedad: 'venta',
        porcentaje_captacion_propiedad: 20,
        porcentaje_colocacion_propiedad: 20,
        porcentaje_ganancia_empresa_propiedad: 10,
      } as never),
      400,
      'La suma de los tres porcentajes no puede superar el 49%',
    );
  });

  it('HU-10-CA-06 / RF-20: debe rechazar empresa menor o igual que la suma de asesores', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.crear({
        id_direccion: 'direccion-id',
        id_propietario: 'propietario-id',
        titulo_propiedad: 'Casa con ganancia invalida',
        precio_publicado_propiedad: 100000,
        tipo_operacion_propiedad: 'venta',
        porcentaje_captacion_propiedad: 8,
        porcentaje_colocacion_propiedad: 8,
        porcentaje_ganancia_empresa_propiedad: 16,
      } as never),
      400,
      'El porcentaje de la empresa debe ser mayor a la suma de captacion y colocacion',
    );
  });
});
