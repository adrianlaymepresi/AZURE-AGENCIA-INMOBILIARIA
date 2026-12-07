import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { RolesService } from '../../../src/modules/roles/roles.service';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

describe('Prueba unitaria - HU-04. Administracion de roles operativos', () => {
  let rolesRepository: Record<string, any>;
  let rolesService: RolesService;

  beforeEach(() => {
    rolesRepository = {
      buscarPorNombre: jest.fn(),
      crear: jest.fn(),
    };
    rolesService = new RolesService(rolesRepository as never);
  });

  it('HU-04-CA-02 / RF-08: debe bloquear nombre de rol duplicado al crear', async () => {
    rolesRepository.buscarPorNombre.mockResolvedValue({
      id_rol: 10,
      nombre_rol: 'BROKER',
    });

    await esperarFalloApi(
      rolesService.crear({
        nombre_rol: 'BROKER',
        descripcion_rol: 'Rol duplicado',
      }),
      409,
      'Ya existe un rol con ese nombre',
    );
    expect(rolesRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-04-CA-01 / RF-08: debe crear rol normalizando espacios cuando el nombre esta disponible', async () => {
    rolesRepository.buscarPorNombre.mockResolvedValue(null);
    rolesRepository.crear.mockImplementation((datos: Record<string, unknown>) =>
      Promise.resolve({
        id_rol: 20,
        ...datos,
      }),
    );

    const respuesta = await rolesService.crear({
      nombre_rol: '  COORDINADOR  ',
      descripcion_rol: '  Apoyo operativo  ',
    });

    expect(respuesta.datos).toMatchObject({
      nombre_rol: 'COORDINADOR',
      descripcion_rol: 'Apoyo operativo',
      es_activo_rol: true,
    });
  });
});
