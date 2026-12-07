import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import { idsPrueba, asesorDisponiblePrueba } from '../../soporte/datos-prueba';
import { crearPropiedadesServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-10. Asignacion de asesores en propiedad', () => {
  let contexto: ReturnType<typeof crearPropiedadesServiceUnitario>;

  beforeEach(() => {
    contexto = crearPropiedadesServiceUnitario();
  });

  it('HU-10-CA-03 / RF-22: debe bloquear captador o colocador que no tenga rol ASESOR', async () => {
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
        precio_publicado_propiedad: 120000,
        tipo_operacion_propiedad: 'venta',
        id_usuario_captador: idsPrueba.usuarioBroker,
        id_usuario_colocador: idsPrueba.usuarioBroker,
      } as never),
      400,
      'Solo se pueden asignar usuarios con rol asesor en la propiedad',
    );
    expect(contexto.propiedadesRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-10-CA-01 / RF-22: debe permitir crear propiedad cuando captador y colocador son asesores activos', async () => {
    contexto.usuariosRepository.obtenerUsuarioConRelacionesPorId.mockResolvedValue(
      asesorDisponiblePrueba(),
    );
    contexto.propiedadesRepository.generarCodigoPublico.mockResolvedValue(
      'VENTA-10',
    );
    contexto.propiedadesRepository.crear.mockResolvedValue({
      id_propiedad: idsPrueba.propiedad,
    });
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue({
      id_propiedad: idsPrueba.propiedad,
      codigo_publico_propiedad: 'VENTA-10',
    });

    const respuesta = await contexto.propiedadesService.crear({
      id_direccion: 'direccion-id',
      id_propietario: 'propietario-id',
      titulo_propiedad: 'Casa familiar',
      precio_publicado_propiedad: 120000,
      tipo_operacion_propiedad: 'venta',
      id_usuario_captador: idsPrueba.usuarioAsesor,
      id_usuario_colocador: idsPrueba.usuarioAsesor,
    } as never);

    expect(respuesta.datos.codigo_publico_propiedad).toBe('VENTA-10');
    expect(contexto.propiedadesRepository.crear).toHaveBeenCalled();
  });
});
