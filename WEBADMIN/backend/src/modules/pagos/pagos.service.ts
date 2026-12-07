import { Injectable } from '@nestjs/common';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import { obtenerFechaHoyLaPaz } from '../../common/utils/fechas.util';
import { normalizarTextoEspacios } from '../../common/utils/textos.util';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import { ClientesRepository } from '../clientes/clientes.repository';
import { TipoOperacionPropiedad } from '../propiedades/interfaces/propiedad.interface';
import { PropiedadesRepository } from '../propiedades/propiedades.repository';
import { UsuariosRepository } from '../usuarios/usuarios.repository';
import { ContratosRepository } from './contratos.repository';
import { ActualizarContratoDto } from './dto/actualizar-contrato.dto';
import { BuscarPropiedadesContratoDto } from './dto/buscar-propiedades-contrato.dto';
import { CrearContratoDto } from './dto/crear-contrato.dto';
import { RegistrarPagoDto } from './dto/registrar-pago.dto';
import {
  ActualizarContratoOperacion,
  EstadoPago,
  ModalidadPagoContrato,
  PagoRegistro,
} from './interfaces/pago.interface';
import { PagosRepository } from './pagos.repository';

const DIAS_RETROACTIVOS_CONTRATO = 5;

@Injectable()
export class PagosService {
  constructor(
    private readonly contratosRepository: ContratosRepository,
    private readonly pagosRepository: PagosRepository,
    private readonly propiedadesRepository: PropiedadesRepository,
    private readonly clientesRepository: ClientesRepository,
    private readonly usuariosRepository: UsuariosRepository,
  ) {}

  async listarContratos(paginacion: PaginacionQueryDto) {
    const respuesta =
      await this.contratosRepository.listarContratos(paginacion);
    const resumenes =
      await this.contratosRepository.listarResumenPagosPorContratos(
        respuesta.registros.map((registro) => registro.id_contrato_operacion),
      );
    const resumenPorContrato = new Map<
      string,
      { total: number; pagados: number }
    >();

    resumenes.forEach((resumen) => {
      const actual = resumenPorContrato.get(resumen.id_contrato_operacion) ?? {
        total: 0,
        pagados: 0,
      };
      actual.total += 1;
      if (resumen.estado_pago === 'pagado') {
        actual.pagados += 1;
      }
      resumenPorContrato.set(resumen.id_contrato_operacion, actual);
    });

    return {
      ...respuesta,
      registros: respuesta.registros.map((registro) => {
        const resumen = resumenPorContrato.get(registro.id_contrato_operacion);

        return {
          ...registro,
          total_pagos_registrados: resumen?.total ?? 0,
          total_pagos_pagados: resumen?.pagados ?? 0,
        };
      }),
    };
  }

  async obtenerContrato(idContrato: string) {
    const contrato =
      await this.contratosRepository.obtenerCompletoPorId(idContrato);
    const pagos = await this.pagosRepository.listarPorContrato(idContrato);

    return this.completarResumenContrato(contrato, pagos);
  }

  buscarPropiedadesDisponibles(consulta: BuscarPropiedadesContratoDto) {
    return this.contratosRepository.buscarPropiedadesDisponibles(consulta);
  }

  async crearContrato(crearContratoDto: CrearContratoDto) {
    const propiedad = await this.validarPropiedadElegible(
      crearContratoDto.id_propiedad,
    );
    const cliente = await this.clientesRepository.obtenerPorId(
      crearContratoDto.id_cliente,
    );

    if (!cliente.es_activo_cliente) {
      throw ApiException.solicitudInvalida(
        'El cliente seleccionado no se encuentra activo',
        crearErrorCampo(
          'id_cliente',
          'El cliente seleccionado no se encuentra activo',
        ),
      );
    }

    await this.validarUnicidadContratoPropiedad(crearContratoDto.id_propiedad);
    const colocador = await this.validarColocadorPropiedad(
      propiedad.id_usuario_colocador,
    );
    const tipoOperacion = propiedad.tipo_operacion_propiedad;
    const modalidad = this.validarModalidadSegunOperacion(
      tipoOperacion,
      crearContratoDto.modalidad_pago_contrato,
    );
    this.validarFechaInicioContrato(crearContratoDto.fecha_inicio_contrato);

    const numeroCuotas = this.obtenerNumeroCuotas(modalidad);
    const fechaFin = this.calcularFechaFinContrato(
      crearContratoDto.fecha_inicio_contrato,
      numeroCuotas,
    );

    const contrato = await this.contratosRepository.crear({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: crearContratoDto.id_cliente,
      id_usuario_colocador: colocador.id_usuario,
      tipo_operacion_contrato: tipoOperacion,
      modalidad_pago_contrato: modalidad,
      numero_cuotas_contrato: numeroCuotas,
      precio_cierre_contrato: crearContratoDto.precio_cierre_contrato,
      fecha_inicio_contrato: crearContratoDto.fecha_inicio_contrato,
      fecha_fin_contrato: fechaFin,
      fecha_cierre_contrato: null,
      estado_contrato: 'vigente',
      observaciones_contrato: this.normalizarTextoOpcional(
        crearContratoDto.observaciones_contrato,
      ),
    });

    await this.propiedadesRepository.actualizar(propiedad.id_propiedad, {
      estado_propiedad: this.obtenerEstadoPropiedadPorContrato(tipoOperacion),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: 'Contrato creado correctamente',
      datos: await this.obtenerContrato(contrato.id_contrato_operacion),
    };
  }

  async actualizarContrato(
    idContrato: string,
    actualizarContratoDto: ActualizarContratoDto,
  ) {
    const contratoActual =
      await this.contratosRepository.obtenerCompletoPorId(idContrato);
    const pagos = await this.pagosRepository.listarPorContrato(idContrato);
    const tienePagosPagados = pagos.some(
      (pago) => pago.estado_pago === 'pagado',
    );
    const modalidadSolicitada =
      actualizarContratoDto.modalidad_pago_contrato ??
      contratoActual.modalidad_pago_contrato;

    if (
      tienePagosPagados &&
      modalidadSolicitada !== contratoActual.modalidad_pago_contrato
    ) {
      throw ApiException.solicitudInvalida(
        'La modalidad de pago ya no se puede modificar porque el contrato tiene pagos realizados',
        crearErrorCampo(
          'modalidad_pago_contrato',
          'Si el contrato ya tiene al menos un pago pagado, la modalidad queda bloqueada',
        ),
      );
    }

    const cliente = await this.clientesRepository.obtenerPorId(
      actualizarContratoDto.id_cliente ?? contratoActual.id_cliente,
    );

    if (!cliente.es_activo_cliente) {
      throw ApiException.solicitudInvalida(
        'El cliente seleccionado no se encuentra activo',
        crearErrorCampo(
          'id_cliente',
          'El cliente seleccionado no se encuentra activo',
        ),
      );
    }

    const propiedad = await this.validarPropiedadElegible(
      contratoActual.id_propiedad,
      idContrato,
    );
    const colocador = await this.validarColocadorPropiedad(
      propiedad.id_usuario_colocador,
    );
    const modalidad = this.validarModalidadSegunOperacion(
      contratoActual.tipo_operacion_contrato,
      modalidadSolicitada,
    );
    const numeroCuotas = this.obtenerNumeroCuotas(modalidad);
    const fechaFin = this.calcularFechaFinContrato(
      contratoActual.fecha_inicio_contrato,
      numeroCuotas,
    );

    const cambios: ActualizarContratoOperacion = {
      id_cliente: actualizarContratoDto.id_cliente ?? contratoActual.id_cliente,
      id_usuario_colocador: colocador.id_usuario,
      modalidad_pago_contrato: modalidad,
      numero_cuotas_contrato: numeroCuotas,
      precio_cierre_contrato:
        actualizarContratoDto.precio_cierre_contrato ??
        contratoActual.precio_cierre_contrato,
      fecha_fin_contrato: fechaFin,
      observaciones_contrato:
        actualizarContratoDto.observaciones_contrato !== undefined
          ? this.normalizarTextoOpcional(
              actualizarContratoDto.observaciones_contrato,
            )
          : contratoActual.observaciones_contrato,
      updated_at: new Date().toISOString(),
    };

    await this.contratosRepository.actualizar(idContrato, cambios);

    return {
      mensaje: 'Contrato actualizado correctamente',
      datos: await this.obtenerContrato(idContrato),
    };
  }

  async eliminarContrato(idContrato: string) {
    const contrato =
      await this.contratosRepository.obtenerCompletoPorId(idContrato);
    const pagos = await this.pagosRepository.listarPorContrato(idContrato);
    const tienePagosPagados = pagos.some(
      (pago) => pago.estado_pago === 'pagado',
    );

    if (tienePagosPagados) {
      throw ApiException.solicitudInvalida(
        'No se puede eliminar el contrato porque ya tiene pagos realizados',
        crearErrorCampo(
          'id_contrato_operacion',
          'Solo puedes eliminar contratos que nunca hayan tenido pagos con estado pagado',
        ),
      );
    }

    await this.contratosRepository.eliminarFisico(idContrato);
    await this.propiedadesRepository.actualizar(contrato.id_propiedad, {
      estado_propiedad: 'disponible',
      fecha_cierre_propiedad: null,
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: 'Contrato eliminado correctamente',
      datos: { id_contrato_operacion: idContrato },
    };
  }

  async obtenerCronogramaPagos(idContrato: string) {
    const contrato =
      await this.contratosRepository.obtenerCompletoPorId(idContrato);
    const pagos = await this.pagosRepository.listarPorContrato(idContrato);

    return {
      contrato: this.completarResumenContrato(contrato, pagos),
      cuotas: this.construirCronogramaPagos(contrato, pagos),
    };
  }

  async registrarPago(idContrato: string, registrarPagoDto: RegistrarPagoDto) {
    const contrato =
      await this.contratosRepository.obtenerCompletoPorId(idContrato);
    const pagos = await this.pagosRepository.listarPorContrato(idContrato);

    if (contrato.estado_contrato === 'anulado') {
      throw ApiException.solicitudInvalida(
        'No se puede registrar pagos sobre un contrato anulado',
        crearErrorCampo(
          'estado_contrato',
          'No se puede registrar pagos sobre un contrato anulado',
        ),
      );
    }

    const numeroCuota = this.obtenerSiguienteNumeroCuota(contrato, pagos);

    if (numeroCuota > contrato.numero_cuotas_contrato) {
      throw ApiException.solicitudInvalida(
        'El contrato ya completo todas las cuotas programadas',
        crearErrorCampo(
          'numero_cuota_pago',
          'El contrato ya completo todas las cuotas programadas',
        ),
      );
    }

    const fechaHoy = obtenerFechaHoyLaPaz();
    const fechaProgramada = this.calcularFechaProgramadaCuota(
      contrato.fecha_inicio_contrato,
      numeroCuota,
    );

    if (fechaHoy < fechaProgramada) {
      throw ApiException.solicitudInvalida(
        'La cuota aun no se encuentra habilitada para pago',
        crearErrorCampo(
          'fecha_programada_pago',
          'La cuota solo se habilita desde su fecha programada',
        ),
      );
    }

    const montoPago = this.calcularMontoCuota(
      contrato.precio_cierre_contrato,
      contrato.numero_cuotas_contrato,
      numeroCuota,
    );
    const pagoExistente = await this.pagosRepository.obtenerPorContratoYCuota(
      idContrato,
      numeroCuota,
    );

    if (pagoExistente && pagoExistente.estado_pago !== 'anulado') {
      throw ApiException.conflicto(
        'La cuota seleccionada ya fue registrada',
        crearErrorCampo(
          'numero_cuota_pago',
          'La cuota seleccionada ya fue registrada',
        ),
      );
    }

    if (pagoExistente?.estado_pago === 'anulado') {
      await this.pagosRepository.actualizar(pagoExistente.id_pago, {
        numero_cuota_pago: numeroCuota,
        monto_pago: montoPago,
        fecha_programada_pago: fechaProgramada,
        fecha_realizada_pago: fechaHoy,
        estado_pago: 'pagado',
        observaciones_pago: this.normalizarTextoOpcional(
          registrarPagoDto.observaciones_pago,
        ),
        updated_at: new Date().toISOString(),
      });
    } else {
      await this.pagosRepository.crear({
        id_contrato_operacion: idContrato,
        numero_cuota_pago: numeroCuota,
        monto_pago: montoPago,
        fecha_programada_pago: fechaProgramada,
        fecha_realizada_pago: fechaHoy,
        estado_pago: 'pagado',
        observaciones_pago: this.normalizarTextoOpcional(
          registrarPagoDto.observaciones_pago,
        ),
      });
    }

    await this.sincronizarCierreContrato(idContrato);

    return {
      mensaje: 'Pago registrado correctamente',
      datos: await this.obtenerCronogramaPagos(idContrato),
    };
  }

  async anularPago(idContrato: string, idPago: string) {
    const contrato =
      await this.contratosRepository.obtenerCompletoPorId(idContrato);
    const pago = await this.pagosRepository.obtenerPorIdYContrato(
      idContrato,
      idPago,
    );
    const pagos = await this.pagosRepository.listarPorContrato(idContrato);
    const ultimoPagoPagado = pagos
      .filter((item) => item.estado_pago === 'pagado')
      .sort((a, b) => b.numero_cuota_pago - a.numero_cuota_pago)[0];

    if (!ultimoPagoPagado || ultimoPagoPagado.id_pago !== pago.id_pago) {
      throw ApiException.solicitudInvalida(
        'Solo puedes anular el ultimo pago registrado',
        crearErrorCampo(
          'id_pago',
          'Solo puedes anular el ultimo pago registrado',
        ),
      );
    }

    if (pago.estado_pago !== 'pagado') {
      throw ApiException.solicitudInvalida(
        'Solo los pagos marcados como pagados se pueden anular',
        crearErrorCampo(
          'estado_pago',
          'Solo los pagos marcados como pagados se pueden anular',
        ),
      );
    }

    const fechaHoy = obtenerFechaHoyLaPaz();
    if (pago.fecha_realizada_pago !== fechaHoy) {
      throw ApiException.solicitudInvalida(
        'El pago solo se puede anular el mismo dia en que fue registrado',
        crearErrorCampo(
          'fecha_realizada_pago',
          'El pago solo se puede anular el mismo dia en que fue registrado',
        ),
      );
    }

    await this.pagosRepository.actualizar(idPago, {
      estado_pago: 'anulado',
      updated_at: new Date().toISOString(),
    });

    if (contrato.estado_contrato === 'cerrado') {
      await this.contratosRepository.actualizar(idContrato, {
        estado_contrato: 'vigente',
        fecha_cierre_contrato: null,
        updated_at: new Date().toISOString(),
      });

      await this.propiedadesRepository.actualizar(contrato.id_propiedad, {
        fecha_cierre_propiedad: null,
        updated_at: new Date().toISOString(),
      });
    }

    return {
      mensaje: 'Pago anulado correctamente',
      datos: await this.obtenerCronogramaPagos(idContrato),
    };
  }

  private async validarPropiedadElegible(
    idPropiedad: string,
    idContratoExcluir?: string,
  ) {
    const propiedad =
      await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);

    if (!propiedad.es_activo_propiedad) {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no se encuentra activa',
        crearErrorCampo(
          'id_propiedad',
          'La propiedad seleccionada no se encuentra activa',
        ),
      );
    }

    await this.validarUnicidadContratoPropiedad(idPropiedad, idContratoExcluir);

    return propiedad;
  }

  private async validarUnicidadContratoPropiedad(
    idPropiedad: string,
    idContratoExcluir?: string,
  ) {
    const existe = await this.contratosRepository.existeContratoPorPropiedad(
      idPropiedad,
      idContratoExcluir,
    );

    if (!existe) {
      return;
    }

    throw ApiException.conflicto(
      'La propiedad seleccionada ya tiene un contrato registrado',
      crearErrorCampo(
        'id_propiedad',
        'La propiedad seleccionada ya tiene un contrato registrado y debes buscarlo desde el listado',
      ),
    );
  }

  private async validarColocadorPropiedad(idUsuarioColocador: string | null) {
    if (!idUsuarioColocador) {
      throw ApiException.solicitudInvalida(
        'La propiedad seleccionada no tiene usuario colocador asignado',
        crearErrorCampo(
          'id_usuario_colocador',
          'Asigna primero un usuario colocador desde la propiedad',
        ),
      );
    }

    const usuario =
      await this.usuariosRepository.obtenerPorId(idUsuarioColocador);

    if (!usuario.es_activo_usuario || usuario.deleted_at) {
      throw ApiException.solicitudInvalida(
        'El usuario colocador de la propiedad no se encuentra activo',
        crearErrorCampo(
          'id_usuario_colocador',
          'El usuario colocador de la propiedad no se encuentra activo',
        ),
      );
    }

    return usuario;
  }

  private validarModalidadSegunOperacion(
    tipoOperacion: TipoOperacionPropiedad,
    modalidad: ModalidadPagoContrato,
  ) {
    const esValida =
      (tipoOperacion === 'anticretico' && modalidad === 'contado') ||
      (tipoOperacion === 'alquiler' && modalidad === 'cuotas') ||
      (tipoOperacion === 'venta' && ['contado', 'cuotas'].includes(modalidad));

    if (!esValida) {
      throw ApiException.solicitudInvalida(
        'La modalidad de pago no corresponde al tipo de operacion',
        [
          crearErrorCampo(
            'modalidad_pago_contrato',
            'La modalidad de pago no corresponde al tipo de operacion de la propiedad',
          )[0],
        ],
      );
    }

    return modalidad;
  }

  private validarFechaInicioContrato(fechaInicioContrato: string) {
    const fechaHoy = this.construirFechaSimple(obtenerFechaHoyLaPaz());
    const fechaInicio = this.construirFechaSimple(fechaInicioContrato);
    const fechaMinima = new Date(fechaHoy);
    fechaMinima.setDate(fechaMinima.getDate() - DIAS_RETROACTIVOS_CONTRATO);

    if (fechaInicio > fechaHoy) {
      throw ApiException.solicitudInvalida(
        'La fecha de inicio no puede ser futura',
        crearErrorCampo(
          'fecha_inicio_contrato',
          'La fecha de inicio debe ser hoy o hasta 5 dias atras',
        ),
      );
    }

    if (fechaInicio < fechaMinima) {
      throw ApiException.solicitudInvalida(
        'La fecha de inicio no puede ser mayor a 5 dias retroactivos',
        crearErrorCampo(
          'fecha_inicio_contrato',
          'La fecha de inicio debe estar entre hoy y un maximo de 5 dias atras',
        ),
      );
    }
  }

  private obtenerNumeroCuotas(modalidad: ModalidadPagoContrato) {
    return modalidad === 'contado' ? 1 : 12;
  }

  private obtenerEstadoPropiedadPorContrato(
    tipoOperacion: TipoOperacionPropiedad,
  ) {
    if (tipoOperacion === 'venta') {
      return 'vendida';
    }

    if (tipoOperacion === 'alquiler') {
      return 'alquilada';
    }

    return 'anticretada';
  }

  private calcularFechaFinContrato(
    fechaInicioContrato: string,
    numeroCuotas: number,
  ) {
    return this.formatearFechaSimple(
      this.agregarMesesAFecha(
        this.construirFechaSimple(fechaInicioContrato),
        numeroCuotas,
      ),
    );
  }

  private completarResumenContrato(
    contrato: Awaited<ReturnType<ContratosRepository['obtenerCompletoPorId']>>,
    pagos: PagoRegistro[],
  ) {
    const pagados = pagos.filter(
      (pago) => pago.estado_pago === 'pagado',
    ).length;

    return {
      ...contrato,
      total_pagos_registrados: pagos.length,
      total_pagos_pagados: pagados,
    };
  }

  private construirCronogramaPagos(
    contrato: Awaited<ReturnType<ContratosRepository['obtenerCompletoPorId']>>,
    pagos: PagoRegistro[],
  ) {
    const fechaHoy = obtenerFechaHoyLaPaz();
    const pagosPagados = pagos.filter((pago) => pago.estado_pago === 'pagado');
    const siguienteCuota = pagosPagados.length + 1;
    const ultimoPagoPagado = pagosPagados.sort(
      (a, b) => b.numero_cuota_pago - a.numero_cuota_pago,
    )[0];

    return Array.from(
      { length: contrato.numero_cuotas_contrato },
      (_, indice) => {
        const numeroCuota = indice + 1;
        const fechaProgramada = this.calcularFechaProgramadaCuota(
          contrato.fecha_inicio_contrato,
          numeroCuota,
        );
        const pagoRegistrado =
          pagos.find((pago) => pago.numero_cuota_pago === numeroCuota) ?? null;
        const montoCuota = this.calcularMontoCuota(
          contrato.precio_cierre_contrato,
          contrato.numero_cuotas_contrato,
          numeroCuota,
        );
        const estadoInformativo: EstadoPago = pagoRegistrado
          ? pagoRegistrado.estado_pago
          : fechaHoy > fechaProgramada
            ? 'vencido'
            : 'pendiente';

        return {
          id_pago: pagoRegistrado?.id_pago ?? null,
          numero_cuota_pago: numeroCuota,
          monto_pago: montoCuota,
          fecha_programada_pago: fechaProgramada,
          fecha_realizada_pago: pagoRegistrado?.fecha_realizada_pago ?? null,
          estado_pago: estadoInformativo,
          observaciones_pago: pagoRegistrado?.observaciones_pago ?? null,
          puede_pagar:
            numeroCuota === siguienteCuota &&
            fechaHoy >= fechaProgramada &&
            estadoInformativo !== 'pagado',
          puede_anular:
            pagoRegistrado?.estado_pago === 'pagado' &&
            ultimoPagoPagado?.id_pago === pagoRegistrado.id_pago &&
            pagoRegistrado.fecha_realizada_pago === fechaHoy,
        };
      },
    );
  }

  private calcularFechaProgramadaCuota(
    fechaInicioContrato: string,
    numeroCuota: number,
  ) {
    return this.formatearFechaSimple(
      this.agregarMesesAFecha(
        this.construirFechaSimple(fechaInicioContrato),
        numeroCuota - 1,
      ),
    );
  }

  private obtenerSiguienteNumeroCuota(
    contrato: Awaited<ReturnType<ContratosRepository['obtenerCompletoPorId']>>,
    pagos: PagoRegistro[],
  ) {
    const pagados = pagos.filter(
      (pago) => pago.estado_pago === 'pagado',
    ).length;
    return Math.min(pagados + 1, contrato.numero_cuotas_contrato + 1);
  }

  private calcularMontoCuota(
    precioTotalContrato: number,
    numeroCuotas: number,
    numeroCuota: number,
  ) {
    if (numeroCuotas === 1) {
      return Number(precioTotalContrato.toFixed(2));
    }

    const totalCentavos = Math.round(precioTotalContrato * 100);
    const cuotaBase = Math.floor(totalCentavos / numeroCuotas);
    const residuo = totalCentavos - cuotaBase * numeroCuotas;
    const cuotaCentavos =
      numeroCuota === numeroCuotas ? cuotaBase + residuo : cuotaBase;

    return Number((cuotaCentavos / 100).toFixed(2));
  }

  private async sincronizarCierreContrato(idContrato: string) {
    const contrato =
      await this.contratosRepository.obtenerCompletoPorId(idContrato);
    const pagos = await this.pagosRepository.listarPorContrato(idContrato);
    const totalPagados = pagos.filter(
      (pago) => pago.estado_pago === 'pagado',
    ).length;

    if (totalPagados < contrato.numero_cuotas_contrato) {
      if (contrato.estado_contrato === 'cerrado') {
        await this.contratosRepository.actualizar(idContrato, {
          estado_contrato: 'vigente',
          fecha_cierre_contrato: null,
          updated_at: new Date().toISOString(),
        });
        await this.propiedadesRepository.actualizar(contrato.id_propiedad, {
          fecha_cierre_propiedad: null,
          updated_at: new Date().toISOString(),
        });
      }

      return;
    }

    const fechaHoy = obtenerFechaHoyLaPaz();
    await this.contratosRepository.actualizar(idContrato, {
      estado_contrato: 'cerrado',
      fecha_cierre_contrato: fechaHoy,
      updated_at: new Date().toISOString(),
    });

    await this.propiedadesRepository.actualizar(contrato.id_propiedad, {
      fecha_cierre_propiedad: fechaHoy,
      updated_at: new Date().toISOString(),
    });
  }

  private construirFechaSimple(valor: string) {
    const [anio, mes, dia] = valor.split('-').map(Number);
    return new Date(Date.UTC(anio, mes - 1, dia));
  }

  private agregarMesesAFecha(fechaBase: Date, cantidadMeses: number) {
    const anioBase = fechaBase.getUTCFullYear();
    const mesBase = fechaBase.getUTCMonth();
    const diaBase = fechaBase.getUTCDate();
    const primerDiaObjetivo = new Date(
      Date.UTC(anioBase, mesBase + cantidadMeses, 1),
    );
    const ultimoDiaMesObjetivo = new Date(
      Date.UTC(
        primerDiaObjetivo.getUTCFullYear(),
        primerDiaObjetivo.getUTCMonth() + 1,
        0,
      ),
    ).getUTCDate();
    const diaFinal = Math.min(diaBase, ultimoDiaMesObjetivo);

    return new Date(
      Date.UTC(
        primerDiaObjetivo.getUTCFullYear(),
        primerDiaObjetivo.getUTCMonth(),
        diaFinal,
      ),
    );
  }

  private formatearFechaSimple(fecha: Date) {
    const anio = fecha.getUTCFullYear();
    const mes = String(fecha.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getUTCDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }

  private normalizarTextoOpcional(valor?: string | null) {
    if (!valor) {
      return null;
    }

    const texto = normalizarTextoEspacios(valor);
    return texto || null;
  }
}
