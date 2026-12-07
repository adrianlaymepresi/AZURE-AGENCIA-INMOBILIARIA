import { idsPrueba } from './datos-prueba';

export function crearPropiedadPublicaPrueba(indice: number) {
  const esVenta = indice % 2 === 0;

  return {
    id_propiedad: `${String(indice).padStart(8, '0')}-7777-4777-8777-777777777777`,
    codigo_publico_propiedad: `${esVenta ? 'VENTA' : 'ALQ'}-${indice}`,
    titulo_propiedad: `Propiedad publica ${indice}`,
    precio_publicado_propiedad: 80000 + indice,
    superficie_propiedad: 120 + (indice % 30),
    tipo_operacion_propiedad: esVenta ? 'venta' : 'alquiler',
    estado_propiedad: 'disponible',
    direccion: {
      departamento_direccion: indice % 3 === 0 ? 'LA PAZ' : 'CHUQUISACA',
      ciudad_direccion: indice % 3 === 0 ? 'La Paz' : 'Sucre',
      zona_direccion: indice % 2 === 0 ? 'Centro' : 'Norte',
      calle_direccion: `Calle publica ${indice}`,
      latitud_direccion: -19.04 - indice / 10000,
      longitud_direccion: -65.25 - indice / 10000,
    },
    detallepropiedad: {
      num_dormitorios: 2 + (indice % 4),
      num_banos: 1 + (indice % 3),
      num_ambientes: 4 + (indice % 5),
      tiene_piscina: indice % 5 === 0,
      tiene_garaje: indice % 2 === 0,
      tiene_jardin: indice % 4 === 0,
      tiene_terraza: indice % 3 === 0,
      tiene_amoblado: indice % 6 === 0,
      acepta_mascotas: indice % 7 === 0,
    },
    portada: {
      url_imagen: `https://imagenes.test/propiedad-${indice}.webp`,
      descripcion_imagen: `Portada ${indice}`,
    },
    colocador: {
      id_usuario: idsPrueba.usuarioAsesor,
      nombre_usuario: 'ASESORPRUEBA',
      es_activo_usuario: true,
      deleted_at: null,
      url_foto_usuario: null,
      empleado: {
        nombres_completo_empleado: 'ASESOR',
        apellidos_completo_empleado: 'PRUEBA',
        correo_electronico_empleado: 'asesor@agencia.com',
        telefono_empleado: '59170000000',
        es_activo_empleado: true,
        deleted_at: null,
      },
      rol: {
        nombre_rol: 'ASESOR',
      },
    },
  };
}

export function crearPropiedadesPublicasPrueba(cantidad: number) {
  return Array.from({ length: cantidad }, (_, indice) =>
    crearPropiedadPublicaPrueba(indice + 1),
  );
}
