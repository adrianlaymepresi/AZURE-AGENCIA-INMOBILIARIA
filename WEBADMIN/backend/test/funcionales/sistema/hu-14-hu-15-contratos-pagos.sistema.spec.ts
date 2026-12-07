import { beforeEach, describe, expect, it } from '@jest/globals';
import { PagosService } from '../../../src/modules/pagos/pagos.service';
import {
  clienteActivoPrueba,
  contratoPrueba,
  fechaHoyLaPazPrueba,
  idsPrueba,
  pagoPrueba,
  propiedadDisponiblePrueba,
} from '../../soporte/datos-prueba';
import {
  crearMockClientesRepository,
  crearMockContratosRepository,
  crearMockPagosRepository,
  crearMockPropiedadesRepository,
  crearMockUsuariosRepository,
} from '../../soporte/mocks-prueba';

describe('Prueba funcional de sistema - HU-14/HU-15 contratos y pagos', () => {
  let service: PagosService;
  let contratosRepository: ReturnType<typeof crearMockContratosRepository>;
  let pagosRepository: ReturnType<typeof crearMockPagosRepository>;
  let propiedadesRepository: ReturnType<typeof crearMockPropiedadesRepository>;
  let clientesRepository: ReturnType<typeof crearMockClientesRepository>;
  let usuariosRepository: ReturnType<typeof crearMockUsuariosRepository>;

  beforeEach(() => {
    contratosRepository = crearMockContratosRepository();
    pagosRepository = crearMockPagosRepository();
    propiedadesRepository = crearMockPropiedadesRepository();
    clientesRepository = crearMockClientesRepository();
    usuariosRepository = crearMockUsuariosRepository();

    service = new PagosService(
      contratosRepository as never,
      pagosRepository as never,
      propiedadesRepository as never,
      clientesRepository as never,
      usuariosRepository as never,
    );
  });

  it('HU-14-CA-01/HU-15-CA-01/HU-15-CA-02/HU-15-CA-04: debe crear contrato, consultar cronograma, pagar cuota habilitada y cerrar contrato', async () => {
    let propiedad = propiedadDisponiblePrueba();
    let contrato = contratoPrueba();
    const pagosRegistrados: ReturnType<typeof pagoPrueba>[] = [];

    propiedadesRepository.obtenerCompletaPorId.mockImplementation(
      async () => propiedad,
    );
    propiedadesRepository.actualizar.mockImplementation(
      async (_id, cambios) => {
        propiedad = {
          ...propiedad,
          ...cambios,
        };
        return propiedad;
      },
    );
    clientesRepository.obtenerPorId.mockResolvedValue(clienteActivoPrueba());
    usuariosRepository.obtenerPorId.mockResolvedValue({
      id_usuario: idsPrueba.usuarioAsesor,
      es_activo_usuario: true,
      deleted_at: null,
    });
    contratosRepository.existeContratoPorPropiedad.mockResolvedValue(false);
    contratosRepository.crear.mockImplementation(async (datos) => {
      contrato = contratoPrueba({
        ...datos,
        id_contrato_operacion: idsPrueba.contrato,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      return contrato;
    });
    contratosRepository.obtenerCompletoPorId.mockImplementation(
      async () => contrato,
    );
    contratosRepository.actualizar.mockImplementation(async (_id, cambios) => {
      contrato = {
        ...contrato,
        ...cambios,
      };
      return contrato;
    });
    pagosRepository.listarPorContrato.mockImplementation(
      async () => pagosRegistrados,
    );
    pagosRepository.obtenerPorContratoYCuota.mockResolvedValue(null);
    pagosRepository.crear.mockImplementation(async (datos) => {
      const pago = pagoPrueba({
        ...datos,
        id_pago: idsPrueba.pago,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      pagosRegistrados.push(pago);
      return pago;
    });

    const contratoCreado = await service.crearContrato({
      id_propiedad: idsPrueba.propiedad,
      id_cliente: idsPrueba.cliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 120000,
      fecha_inicio_contrato: fechaHoyLaPazPrueba(),
      observaciones_contrato: 'Operacion validada desde prueba funcional',
    });

    expect(contratoCreado.datos.estado_contrato).toBe('vigente');
    expect(propiedad.estado_propiedad).toBe('vendida');

    const cronogramaInicial = await service.obtenerCronogramaPagos(
      idsPrueba.contrato,
    );

    expect(cronogramaInicial.cuotas).toHaveLength(1);
    expect(cronogramaInicial.cuotas[0]).toMatchObject({
      numero_cuota_pago: 1,
      estado_pago: 'pendiente',
      puede_pagar: true,
    });

    const resultadoPago = await service.registrarPago(idsPrueba.contrato, {
      observaciones_pago: 'Pago recibido en caja',
    });

    expect(resultadoPago.datos.cuotas[0]).toMatchObject({
      numero_cuota_pago: 1,
      estado_pago: 'pagado',
      puede_pagar: false,
    });
    expect(contrato.estado_contrato).toBe('cerrado');
    expect(contrato.fecha_cierre_contrato).toBe(fechaHoyLaPazPrueba());
    expect(propiedad.fecha_cierre_propiedad).toBe(fechaHoyLaPazPrueba());
  });
});
