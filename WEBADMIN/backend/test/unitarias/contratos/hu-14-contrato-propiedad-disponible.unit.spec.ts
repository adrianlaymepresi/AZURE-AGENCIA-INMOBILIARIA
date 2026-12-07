import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  clienteActivoPrueba,
  contratoPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../soporte/datos-prueba';
import { crearPagosServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-14. Contrato sobre propiedad habilitada', () => {
  let contexto: ReturnType<typeof crearPagosServiceUnitario>;

  beforeEach(() => {
    contexto = crearPagosServiceUnitario();
  });

  it('HU-14-CA-01 / RF-31: debe crear contrato y actualizar estado de propiedad cuando esta habilitada', async () => {
    const contrato = contratoPrueba();

    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    contexto.contratosRepository.existeContratoPorPropiedad.mockResolvedValue(
      false,
    );
    contexto.clientesRepository.obtenerPorId.mockResolvedValue(
      clienteActivoPrueba(),
    );
    contexto.usuariosRepository.obtenerPorId.mockResolvedValue({
      id_usuario: idsPrueba.usuarioAsesor,
      es_activo_usuario: true,
      deleted_at: null,
    });
    contexto.contratosRepository.crear.mockResolvedValue({
      id_contrato_operacion: idsPrueba.contrato,
    });
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contrato,
    );
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([]);

    await contexto.pagosService.crearContrato({
      id_propiedad: idsPrueba.propiedad,
      id_cliente: idsPrueba.cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 120000,
      fecha_inicio_contrato: fechaHoyLaPazPrueba(),
    });

    expect(contexto.contratosRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        modalidad_pago_contrato: 'contado',
        estado_contrato: 'vigente',
      }),
    );
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.propiedad,
      expect.objectContaining({
        estado_propiedad: 'vendida',
      }),
    );
  });

  it('HU-14-CA-02 / RF-32: debe bloquear contrato cuando la propiedad ya tiene contrato operativo', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    contexto.contratosRepository.existeContratoPorPropiedad.mockResolvedValue(
      true,
    );

    await esperarFalloApi(
      contexto.pagosService.crearContrato({
        id_propiedad: idsPrueba.propiedad,
        id_cliente: idsPrueba.cliente,
        modalidad_pago_contrato: 'contado',
        precio_cierre_contrato: 120000,
        fecha_inicio_contrato: fechaHoyLaPazPrueba(),
      }),
      409,
      'La propiedad seleccionada ya tiene un contrato registrado',
    );
    expect(contexto.contratosRepository.crear).not.toHaveBeenCalled();
  });
});
