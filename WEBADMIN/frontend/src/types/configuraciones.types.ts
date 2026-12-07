export interface ConfiguracionSistema {
  id: 'tipo_cambio_usd_bob';
  nombre: string;
  descripcion: string;
  valor_numerico: number;
  unidad: string;
  ayuda: string;
  updated_at: string;
}

export interface TipoCambioSistema {
  valor: number;
  updated_at: string;
}

export interface ActualizarTipoCambioPayload {
  valor: number;
}
