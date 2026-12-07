import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../common/database/base.repository';
import { SupabaseService } from '../../common/database/supabase.service';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  ActualizarPago,
  CrearPago,
  PagoRegistro,
} from './interfaces/pago.interface';

@Injectable()
export class PagosRepository extends BaseRepository<
  PagoRegistro,
  CrearPago,
  ActualizarPago
> {
  constructor(supabaseService: SupabaseService) {
    super(supabaseService, 'pago', 'id_pago');
  }

  async listarPorContrato(idContrato: string) {
    const { data, error } = await this.tabla()
      .select('*')
      .eq('id_contrato_operacion', idContrato)
      .order('numero_cuota_pago', {
        ascending: true,
      });

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? [];
  }

  async obtenerPorIdYContrato(idContrato: string, idPago: string) {
    const { data, error } = await this.tabla()
      .select('*')
      .eq('id_contrato_operacion', idContrato)
      .eq('id_pago', idPago)
      .single();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data as PagoRegistro;
  }

  async obtenerPorContratoYCuota(idContrato: string, numeroCuota: number) {
    const { data, error } = await this.tabla()
      .select('*')
      .eq('id_contrato_operacion', idContrato)
      .eq('numero_cuota_pago', numeroCuota)
      .limit(1)
      .maybeSingle();

    if (error) {
      throw ApiException.desdeSupabase(error);
    }

    return data ?? null;
  }
}
