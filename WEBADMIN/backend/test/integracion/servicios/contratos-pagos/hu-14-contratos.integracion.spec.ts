import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  clienteActivoPrueba,
  contratoPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import { crearPagosServiceUnitario } from '../../../soporte/unitarias-prueba';

describe('Prueba de integracion - HU-14. PagosService integrando contratos, propiedad, cliente y colocador', () => {
  let contexto: ReturnType<typeof crearPagosServiceUnitario>;

  beforeEach(() => {
    contexto = crearPagosServiceUnitario();
    contexto.clientesRepository.obtenerPorId.mockResolvedValue(
      clienteActivoPrueba(),
    );
    contexto.usuariosRepository.obtenerPorId.mockResolvedValue({
      id_usuario: idsPrueba.usuarioAsesor,
      es_activo_usuario: true,
      deleted_at: null,
    });
  });

  it('HU-14-CA-01: debe crear contrato sobre propiedad activa y actualizar su estado', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ tipo_operacion_propiedad: 'venta' }),
    );
    contexto.contratosRepository.existeContratoPorPropiedad.mockResolvedValue(
      false,
    );
    contexto.contratosRepository.crear.mockResolvedValue({
      id_contrato_operacion: idsPrueba.contrato,
    });
    contexto.contratosRepository.obtenerCompletoPorId.mockResolvedValue(
      contratoPrueba(),
    );
    contexto.pagosRepository.listarPorContrato.mockResolvedValue([]);

    const respuesta = await contexto.pagosService.crearContrato({
      id_propiedad: idsPrueba.propiedad,
      id_cliente: idsPrueba.cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 120000,
      fecha_inicio_contrato: fechaHoyLaPazPrueba(),
    });

    expect(contexto.contratosRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        tipo_operacion_contrato: 'venta',
        modalidad_pago_contrato: 'contado',
        estado_contrato: 'vigente',
      }),
    );
    expect(contexto.propiedadesRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.propiedad,
      expect.objectContaining({ estado_propiedad: 'vendida' }),
    );
    expect(respuesta.datos.id_contrato_operacion).toBe(idsPrueba.contrato);
  });

  it('HU-14-CA-02: debe bloquear propiedad con contrato operativo existente', async () => {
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
  });

  it('HU-14-CA-04: debe rechazar modalidad incompatible con la operacion', async () => {
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba({ tipo_operacion_propiedad: 'alquiler' }),
    );
    contexto.contratosRepository.existeContratoPorPropiedad.mockResolvedValue(
      false,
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
  });
});
