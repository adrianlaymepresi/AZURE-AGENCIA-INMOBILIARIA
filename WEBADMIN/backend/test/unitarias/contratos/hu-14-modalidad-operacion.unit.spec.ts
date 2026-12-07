import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  clienteActivoPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../soporte/datos-prueba';
import { crearPagosServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-14. Modalidad de pago por tipo de operacion', () => {
  let contexto: ReturnType<typeof crearPagosServiceUnitario>;

  beforeEach(() => {
    contexto = crearPagosServiceUnitario();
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
  });

  it('HU-14-CA-04 / RF-33: debe rechazar modalidad contado para alquiler', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        tipo_operacion_propiedad: 'alquiler',
      }),
    );

    await esperarFalloApi(
      contexto.pagosService.crearContrato({
        id_propiedad: idsPrueba.propiedad,
        id_cliente: idsPrueba.cliente,
        modalidad_pago_contrato: 'contado',
        precio_cierre_contrato: 2000,
        fecha_inicio_contrato: fechaHoyLaPazPrueba(),
      }),
      400,
      'La modalidad de pago no corresponde al tipo de operacion',
    );
    expect(contexto.contratosRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-14-CA-05 / RF-33: debe rechazar modalidad cuotas para anticretico', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({
        tipo_operacion_propiedad: 'anticretico',
      }),
    );

    await esperarFalloApi(
      contexto.pagosService.crearContrato({
        id_propiedad: idsPrueba.propiedad,
        id_cliente: idsPrueba.cliente,
        modalidad_pago_contrato: 'cuotas',
        precio_cierre_contrato: 20000,
        fecha_inicio_contrato: fechaHoyLaPazPrueba(),
      }),
      400,
      'La modalidad de pago no corresponde al tipo de operacion',
    );
  });
});
