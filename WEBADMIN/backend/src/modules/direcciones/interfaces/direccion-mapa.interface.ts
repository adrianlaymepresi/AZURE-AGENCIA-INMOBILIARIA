import type { DepartamentoDireccion } from '../direcciones.constant';
import type { DireccionExistenteResumen } from './direccion.interface';

export interface ResultadoMapaDireccion {
  direccion_formateada: string;
  departamento_direccion: DepartamentoDireccion | null;
  ciudad_direccion: string | null;
  zona_direccion: string | null;
  calle_direccion: string | null;
  latitud_direccion: number;
  longitud_direccion: number;
  place_id: string | null;
  ya_registrada: boolean;
  direccion_existente: DireccionExistenteResumen | null;
  requiere_completar_manualmente: boolean;
}
