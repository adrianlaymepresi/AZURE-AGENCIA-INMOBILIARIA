import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  asesorDisponiblePrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import { crearPropiedadesServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-10. PropiedadesService + propiedad + usuarios responsables', () => {
  let contexto: ReturnType<typeof crearPropiedadesServiceUnitario>;

  beforeEach(() => {
    contexto = crearPropiedadesServiceUnitario();
  });

  it('HU-10-CA-01: debe registrar propiedad con captador, colocador y codigo publico', async () => {
    contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    contexto.propiedadesRepository.generarCodigoPublico.mockResolvedValue(
      'VENTA-25',
    );
    contexto.propiedadesRepository.crear.mockResolvedValue({
      id_propiedad: idsPrueba.propiedad,
    });
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        codigo_publico_propiedad: 'VENTA-25',
      }),
    );

    const respuesta = await contexto.propiedadesService.crear({
      id_direccion: 'direccion-id',
      id_propietario: 'propietario-id',
      titulo_propiedad: 'Casa familiar',
      precio_publicado_propiedad: 100000,
      tipo_operacion_propiedad: 'venta',
      id_usuario_captador: idsPrueba.usuarioAsesor,
      id_usuario_colocador: idsPrueba.usuarioAsesor,
      porcentaje_captacion_propiedad: 5,
      porcentaje_colocacion_propiedad: 5,
      porcentaje_ganancia_empresa_propiedad: 20,
    } as never);

    expect(
      contexto.propiedadesRepository.generarCodigoPublico,
    ).toHaveBeenCalledWith('venta');
    expect(respuesta.datos.codigo_publico_propiedad).toBe('VENTA-25');
  });

  it('HU-10-CA-03: debe bloquear usuarios responsables que no sean asesores', async () => {
    contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId.mockResolvedValue(
      {
        id_usuario: idsPrueba.usuarioBroker,
        es_activo_usuario: true,
        deleted_at: null,
        rol: { nombre_rol: 'BROKER' },
      },
    );

    await esperarFalloApi(
      contexto.propiedadesService.crear({
        id_direccion: 'direccion-id',
        id_propietario: 'propietario-id',
        titulo_propiedad: 'Casa familiar',
        precio_publicado_propiedad: 100000,
        tipo_operacion_propiedad: 'venta',
        id_usuario_captador: idsPrueba.usuarioBroker,
      } as never),
      400,
      'Solo se pueden asignar usuarios con rol asesor en la propiedad',
    );
  });

  it('HU-10-CA-05: debe bloquear porcentajes que incumplen regla de negocio', async () => {
    await esperarFalloApi(
      contexto.propiedadesService.crear({
        id_direccion: 'direccion-id',
        id_propietario: 'propietario-id',
        titulo_propiedad: 'Casa familiar',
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
});
