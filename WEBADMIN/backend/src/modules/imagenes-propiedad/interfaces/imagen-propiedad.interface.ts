export interface ImagenPropiedadRegistro {
  id_imagen: string;
  id_propiedad: string;
  nombre_bucket: string;
  ruta_archivo: string;
  url_imagen: string | null;
  descripcion_imagen: string | null;
  es_portada_imagen: boolean;
  orden_imagen: number;
  tipo_mime_imagen: string | null;
  tamano_bytes_imagen: number | null;
  created_at: string;
  updated_at: string;
}

export type CrearImagenPropiedad = Omit<
  ImagenPropiedadRegistro,
  'created_at' | 'updated_at'
>;

export type ActualizarImagenPropiedad = Partial<CrearImagenPropiedad> & {
  updated_at: string;
};
