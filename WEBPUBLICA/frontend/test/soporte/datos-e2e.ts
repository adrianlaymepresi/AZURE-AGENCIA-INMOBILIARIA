import { readFileSync } from 'node:fs';
import path from 'node:path';

export const ARCHIVO_DATOS_E2E = path.resolve(__dirname, '..', '..', 'test-results', '.qa-e2e', 'datos-webpublica.json');
const RUTA_SEMILLA = path.resolve(__dirname, '..', '..', '..', '..', 'WEBADMIN', 'backend', 'test', 'soporte', 'qa', 'semilla-e2e.cjs');

export interface UsuarioE2E {
  id_usuario: string;
  id_empleado: string;
  nombre_usuario: string;
  contrasenia: string;
  ci_empleado: string;
  nombre_completo: string;
  telefono: string | null;
  rol: 'ADMINISTRADOR' | 'BROKER' | 'SECRETARIA' | 'ASESOR';
}

export interface PropiedadE2E {
  id_propiedad: string;
  codigo_publico_propiedad: string;
  titulo_propiedad: string;
  tipo_operacion_propiedad: string;
  precio_publicado_propiedad: number;
  propietario: { id_propietario: string; ci_propietario: string };
  direccion: { id_direccion: string; calle_direccion: string };
}

export interface DatosE2E {
  marcador: string;
  contrasenia: string;
  supabaseUrl: string;
  usuarios: Record<'administrador' | 'broker' | 'secretaria' | 'asesor' | 'asesorSinTelefono' | 'asesorInactivo', UsuarioE2E>;
  propiedades: Record<string, PropiedadE2E>;
  clienteExistente: { id_cliente: string; ci_cliente: string };
  contratoVigente: { id_contrato_operacion: string };
}

export function cargarSemillaBackend(): {
  prepararDatosE2E: (archivo: string) => Promise<DatosE2E>;
  limpiarDatosE2E: (archivo: string) => Promise<unknown>;
} {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require(RUTA_SEMILLA);
}

let cache: DatosE2E | null = null;

export function datosE2E(): DatosE2E {
  cache ??= JSON.parse(readFileSync(ARCHIVO_DATOS_E2E, 'utf8')) as DatosE2E;
  return cache;
}
