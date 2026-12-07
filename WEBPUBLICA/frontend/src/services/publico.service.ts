import 'server-only';

import { solicitarApi } from '@/lib/api/cliente-api';
import { construirParametrosPropiedades } from '@/lib/utils/filtros-propiedades';
import { ApiError } from '@/types/api.types';
import {
  AsesorPublicoDetalle,
  EquipoPublicoInicio,
  FiltrosPropiedadesPublicas,
  ListadoPropiedadesPublicas,
  PropiedadesMapaPublicas,
  RespuestaPropiedadPublicaDetalle,
} from '@/types/publico.types';

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esTexto(valor: unknown) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

function esTextoOpcional(valor: unknown) {
  return valor == null || typeof valor === 'string';
}

function esMiembro(valor: unknown) {
  return esObjeto(valor) && esTexto(valor.nombre_usuario) &&
    esTexto(valor.nombre_completo) && esTextoOpcional(valor.telefono);
}

function esPropiedadBase(valor: unknown) {
  return esObjeto(valor) && esTexto(valor.codigo_publico_propiedad) &&
    esTexto(valor.titulo_propiedad) &&
    typeof valor.precio_publicado_propiedad === 'number' &&
    Number.isFinite(valor.precio_publicado_propiedad);
}

function esResumenPropiedad(valor: unknown) {
  return esObjeto(valor) && esPropiedadBase(valor) &&
    (valor.asesor_responsable == null || esMiembro(valor.asesor_responsable));
}

function esTipoCambio(valor: unknown) {
  return esObjeto(valor) && typeof valor.valor === 'number' &&
    Number.isFinite(valor.valor) && valor.valor > 0;
}

// Solo se comprueba la estructura necesaria para renderizar; no se exponen datos del error.
function validarDatos<TDatos>(datos: TDatos, valido: boolean): TDatos {
  if (!valido) {
    throw new ApiError('La información pública recibida no es válida.', 502);
  }

  return datos;
}

export async function obtenerInicioPublico() {
  const datos = await solicitarApi<EquipoPublicoInicio>('/publico/inicio');
  return validarDatos(datos, esObjeto(datos) &&
    Array.isArray(datos.gerencia) && datos.gerencia.every(esMiembro) &&
    Array.isArray(datos.asesores) && datos.asesores.every(esMiembro) &&
    esTipoCambio(datos.tipo_cambio));
}

export async function obtenerAsesorPublicoPorNombreUsuario(nombreUsuario: string) {
  const datos = await solicitarApi<AsesorPublicoDetalle>(
    `/publico/asesores/${encodeURIComponent(nombreUsuario)}`,
  );
  return validarDatos(datos, esObjeto(datos) && esMiembro(datos) &&
    Array.isArray(datos.propiedades) && datos.propiedades.every(esResumenPropiedad));
}

export async function obtenerPropiedadesPublicas(
  filtros: FiltrosPropiedadesPublicas,
  pagina = 1,
  limite = 12,
) {
  const datos = await solicitarApi<ListadoPropiedadesPublicas>('/publico/propiedades', {
    parametros: construirParametrosPropiedades(filtros, {
      pagina,
      limite,
    }),
  });
  return validarDatos(datos, esObjeto(datos) &&
    Array.isArray(datos.registros) && datos.registros.every(esResumenPropiedad) &&
    esObjeto(datos.paginacion) && Number.isInteger(datos.paginacion.total) &&
    datos.paginacion.total >= 0 && esTipoCambio(datos.tipo_cambio));
}

export async function obtenerPropiedadesMapaPublicas(
  filtros: FiltrosPropiedadesPublicas,
) {
  const datos = await solicitarApi<PropiedadesMapaPublicas>('/publico/propiedades/mapa', {
    parametros: construirParametrosPropiedades(filtros, {
      limite: 200,
      soloConCoordenadas: true,
    }),
  });
  return validarDatos(datos, esObjeto(datos) &&
    Array.isArray(datos.propiedades) && datos.propiedades.every((propiedad) =>
      esObjeto(propiedad) && esPropiedadBase(propiedad) &&
      typeof propiedad.latitud_direccion === 'number' &&
      Number.isFinite(propiedad.latitud_direccion) &&
      typeof propiedad.longitud_direccion === 'number' &&
      Number.isFinite(propiedad.longitud_direccion)) &&
    esTipoCambio(datos.tipo_cambio));
}

export async function obtenerPropiedadPublicaPorCodigo(codigoPublico: string) {
  const datos = await solicitarApi<RespuestaPropiedadPublicaDetalle>(
    `/publico/propiedades/${encodeURIComponent(codigoPublico)}`,
  );
  return validarDatos(datos, esObjeto(datos) && esObjeto(datos.propiedad) &&
    esResumenPropiedad(datos.propiedad) &&
    Array.isArray(datos.propiedad.galeria) && datos.propiedad.galeria.every((imagen) =>
      esObjeto(imagen) && esTextoOpcional(imagen.url_imagen) &&
      esTextoOpcional(imagen.descripcion_imagen)) &&
    esTipoCambio(datos.tipo_cambio));
}
