export interface ArchivoConfiguracionSistema {
  tipo_cambio_usd_bob: number;
  updated_at: string;
}

export interface ConfiguracionSistemaResumen {
  id: 'tipo_cambio_usd_bob';
  nombre: string;
  descripcion: string;
  valor_numerico: number;
  unidad: string;
  ayuda: string;
  updated_at: string;
}
