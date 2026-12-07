import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { RolesService } from '../../../../src/modules/roles/roles.service';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';

describe('Prueba de integracion - HU-04. RolesService + RolesRepository mockeado', () => {
  let rolesRepository: Record<string, any>;
  let rolesService: RolesService;

  beforeEach(() => {
    rolesRepository = {
      buscarPorNombre: jest.fn(),
      crear: jest.fn(),
      obtenerPorId: jest.fn(),
      actualizar: jest.fn(),
    };
    rolesService = new RolesService(rolesRepository as never);
  });

  it('HU-04-CA-01: debe crear rol valido integrando validacion de duplicado y persistencia', async () => {
    rolesRepository.buscarPorNombre.mockResolvedValue(null);
    rolesRepository.crear.mockImplementation((datos: Record<string, unknown>) =>
      Promise.resolve({ id_rol: 9, ...datos }),
    );

    const respuesta = await rolesService.crear({
      nombre_rol: '  SUPERVISOR  ',
      descripcion_rol: '  Control comercial  ',
    });

    expect(respuesta.datos).toMatchObject({
      id_rol: 9,
      nombre_rol: 'SUPERVISOR',
      descripcion_rol: 'Control comercial',
      es_activo_rol: true,
    });
  });

  it('HU-04-CA-02: debe bloquear rol duplicado antes de persistir', async () => {
    rolesRepository.buscarPorNombre.mockResolvedValue({
      id_rol: 2,
      nombre_rol: 'BROKER',
    });

    await esperarFalloApi(
      rolesService.crear({ nombre_rol: 'BROKER' }),
      409,
      'Ya existe un rol con ese nombre',
    );
    expect(rolesRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-04-CA-04: debe desactivar rol sin eliminar fisicamente', async () => {
    rolesRepository.obtenerPorId.mockResolvedValue({
      id_rol: 8,
      nombre_rol: 'TEMPORAL',
    });
    rolesRepository.actualizar.mockResolvedValue({
      id_rol: 8,
      nombre_rol: 'TEMPORAL',
      es_activo_rol: false,
    });

    const respuesta = await rolesService.desactivar(8);

    expect(respuesta.datos.es_activo_rol).toBe(false);
    expect(rolesRepository.actualizar).toHaveBeenCalledWith(
      8,
      expect.objectContaining({ es_activo_rol: false }),
    );
  });
});
