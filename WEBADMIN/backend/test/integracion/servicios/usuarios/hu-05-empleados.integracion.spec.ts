import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { EmpleadosService } from '../../../../src/modules/empleados/empleados.service';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import { idsPrueba } from '../../../soporte/datos-prueba';

describe('Prueba de integracion - HU-05. EmpleadosService + repositorios mockeados', () => {
  let empleadosRepository: Record<string, any>;
  let empleadosService: EmpleadosService;

  beforeEach(() => {
    empleadosRepository = {
      existeCi: jest.fn(),
      existeCorreo: jest.fn(),
      crear: jest.fn(),
      obtenerPorId: jest.fn(),
      actualizar: jest.fn(),
    };
    empleadosService = new EmpleadosService(
      empleadosRepository as never,
      { contarPorCampo: jest.fn() } as never,
    );
  });

  it('HU-05-CA-01: debe registrar empleado valido normalizando nombres y correo', async () => {
    empleadosRepository.existeCi.mockResolvedValue(false);
    empleadosRepository.existeCorreo.mockResolvedValue(false);
    empleadosRepository.crear.mockImplementation(
      (datos: Record<string, unknown>) =>
        Promise.resolve({ id_empleado: idsPrueba.empleadoAsesor, ...datos }),
    );

    const respuesta = await empleadosService.crear({
      ci_empleado: '20202020',
      nombres_completo_empleado: 'jesus wilfredo',
      apellidos_completo_empleado: 'arancibia alfaro',
      correo_electronico_empleado: 'ASESOR@AGENCIA.COM',
      telefono_empleado: '59170000000',
    });

    expect(respuesta.datos).toMatchObject({
      nombres_completo_empleado: 'JESUS WILFREDO',
      apellidos_completo_empleado: 'ARANCIBIA ALFARO',
      correo_electronico_empleado: 'asesor@agencia.com',
      es_activo_empleado: true,
    });
  });

  it('HU-05-CA-03: debe bloquear duplicidad por CI o correo antes de crear', async () => {
    empleadosRepository.existeCi.mockResolvedValue(false);
    empleadosRepository.existeCorreo.mockResolvedValue(true);

    await esperarFalloApi(
      empleadosService.crear({
        ci_empleado: '30303030',
        nombres_completo_empleado: 'NICOLAS',
        apellidos_completo_empleado: 'VARGAS',
        correo_electronico_empleado: 'repetido@agencia.com',
      }),
      409,
      'Ya existe un empleado con ese correo',
    );
    expect(empleadosRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-05-CA-05: debe archivar y reactivar empleado con soft delete', async () => {
    empleadosRepository.obtenerPorId.mockResolvedValue({
      id_empleado: idsPrueba.empleadoAsesor,
    });
    empleadosRepository.actualizar
      .mockResolvedValueOnce({
        id_empleado: idsPrueba.empleadoAsesor,
        es_activo_empleado: false,
        deleted_at: '2026-05-27T00:00:00.000Z',
      })
      .mockResolvedValueOnce({
        id_empleado: idsPrueba.empleadoAsesor,
        es_activo_empleado: true,
        deleted_at: null,
      });

    const archivado = await empleadosService.archivar(idsPrueba.empleadoAsesor);
    const reactivado = await empleadosService.reactivar(
      idsPrueba.empleadoAsesor,
    );

    expect(archivado.datos.es_activo_empleado).toBe(false);
    expect(reactivado.datos.deleted_at).toBeNull();
  });
});
