import type { SupabaseClient } from '@supabase/supabase-js';
import * as bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';

export type NombreRolQa = 'ADMINISTRADOR' | 'BROKER' | 'SECRETARIA' | 'ASESOR';

interface RecursoRegistrado {
  tabla: string;
  campoId: string;
  id: string | number;
}

interface ArchivoRegistrado {
  bucket: string;
  ruta: string;
}

export interface UsuarioQa {
  id_usuario: string;
  id_empleado: string;
  id_rol: number;
  nombre_usuario: string;
  contrasenia: string;
  ci_empleado: string;
  nombres: string;
  apellidos: string;
  rol: NombreRolQa;
}

const DEPENDENCIAS_POR_TABLA: Record<string, Array<[string, string]>> = {
  propiedad: [
    ['citavisita', 'id_propiedad'],
    ['contratooperacion', 'id_propiedad'],
  ],
  cliente: [
    ['citavisita', 'id_cliente'],
    ['contratooperacion', 'id_cliente'],
  ],
  usuario: [
    ['citavisita', 'id_usuario_asesor'],
    ['contratooperacion', 'id_usuario_colocador'],
    ['cliente', 'id_usuario_registrador'],
  ],
};

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const CONTRASENIA_QA = 'ClaveQa#2026';

export class DatosQa {
  readonly idEjecucion: string;
  private contador = 0;
  private readonly baseCi = randomInt(10_000_000, 80_000_000);
  private readonly recursos: RecursoRegistrado[] = [];
  private readonly archivos: ArchivoRegistrado[] = [];
  private rolesCache: Record<NombreRolQa, number> | null = null;

  constructor(
    readonly supabase: SupabaseClient,
    readonly variables: Record<string, string>,
  ) {
    this.idEjecucion = this.textoUnico(6);
  }

  ciUnico() {
    this.contador += 1;
    return String(this.baseCi + this.contador * 7);
  }

  textoUnico(longitud = 5) {
    let texto = '';
    for (let indice = 0; indice < longitud; indice += 1) {
      texto += LETRAS[randomInt(0, LETRAS.length)];
    }
    return texto;
  }

  registrar(tabla: string, campoId: string, id: string | number) {
    this.recursos.push({ tabla, campoId, id });
  }

  registrarArchivo(bucket: string, ruta: string) {
    this.archivos.push({ bucket, ruta });
  }

  async obtenerRoles(): Promise<Record<NombreRolQa, number>> {
    if (this.rolesCache) {
      return this.rolesCache;
    }

    const nombres: NombreRolQa[] = [
      'ADMINISTRADOR',
      'BROKER',
      'SECRETARIA',
      'ASESOR',
    ];
    const roles = {} as Record<NombreRolQa, number>;

    for (const nombre of nombres) {
      const existente = await this.supabase
        .from('rol')
        .select('id_rol, es_activo_rol')
        .eq('nombre_rol', nombre)
        .maybeSingle();

      if (existente.data) {
        if (!existente.data.es_activo_rol) {
          await this.supabase
            .from('rol')
            .update({ es_activo_rol: true })
            .eq('nombre_rol', nombre);
        }
        roles[nombre] = existente.data.id_rol as number;
        continue;
      }

      const creado = await this.supabase
        .from('rol')
        .insert({
          nombre_rol: nombre,
          descripcion_rol: `Rol base QA ${nombre}`,
        })
        .select('id_rol')
        .single();
      if (creado.error) {
        throw new Error(
          `No se pudo preparar el rol QA ${nombre}: ${creado.error.message}`,
        );
      }
      roles[nombre] = creado.data.id_rol as number;
    }

    this.rolesCache = roles;
    return roles;
  }

  async insertar<T = Record<string, unknown>>(
    tabla: string,
    campoId: string,
    fila: Record<string, unknown>,
  ): Promise<T> {
    const { data, error } = await this.supabase
      .from(tabla)
      .insert(fila)
      .select('*')
      .single();
    if (error) {
      throw new Error(`Semilla QA fallida en ${tabla}: ${error.message}`);
    }
    this.registrar(tabla, campoId, (data as Record<string, string>)[campoId]);
    return data as T;
  }

  async leer<T = Record<string, unknown>>(
    tabla: string,
    campoId: string,
    id: string | number,
  ) {
    const { data, error } = await this.supabase
      .from(tabla)
      .select('*')
      .eq(campoId, id)
      .maybeSingle();
    if (error) {
      throw new Error(`Lectura QA fallida en ${tabla}: ${error.message}`);
    }
    return data as T | null;
  }

  async contar(
    tabla: string,
    filtros: Record<string, string | number | boolean>,
  ) {
    let consulta = this.supabase
      .from(tabla)
      .select('*', { count: 'exact', head: true });
    for (const [campo, valor] of Object.entries(filtros)) {
      consulta = consulta.eq(campo, valor);
    }
    const { count, error } = await consulta;
    if (error) {
      throw new Error(`Conteo QA fallido en ${tabla}: ${error.message}`);
    }
    return count ?? 0;
  }

  async crearEmpleado(sobrescritura: Record<string, unknown> = {}) {
    const nombres = `QA ${this.textoUnico()}`;
    const apellidos = `PRUEBA ${this.textoUnico()}`;
    const ci = this.ciUnico();
    return this.insertar<Record<string, string>>('empleado', 'id_empleado', {
      ci_empleado: ci,
      nombres_completo_empleado: nombres,
      apellidos_completo_empleado: apellidos,
      correo_electronico_empleado: `qa.${ci}@legacy-prime-qa.test`,
      sexo_empleado: '0',
      telefono_empleado: `+5917${ci.slice(0, 7)}`,
      ...sobrescritura,
    });
  }

  async crearUsuario(
    rol: NombreRolQa,
    opciones: {
      activo?: boolean;
      empleado?: Record<string, unknown>;
      contrasenia?: string;
    } = {},
  ): Promise<UsuarioQa> {
    const roles = await this.obtenerRoles();
    const empleado = await this.crearEmpleado(opciones.empleado);
    const contrasenia = opciones.contrasenia ?? CONTRASENIA_QA;
    const nombreUsuario = `QA${this.idEjecucion}${empleado.ci_empleado}`;
    const usuario = await this.insertar<Record<string, string>>(
      'usuario',
      'id_usuario',
      {
        id_empleado: empleado.id_empleado,
        id_rol: roles[rol],
        nombre_usuario: nombreUsuario,
        contrasenia_usuario: await bcrypt.hash(contrasenia, 4),
        es_activo_usuario: opciones.activo ?? true,
        deleted_at: opciones.activo === false ? new Date().toISOString() : null,
      },
    );

    return {
      id_usuario: usuario.id_usuario,
      id_empleado: empleado.id_empleado,
      id_rol: roles[rol],
      nombre_usuario: nombreUsuario,
      contrasenia,
      ci_empleado: empleado.ci_empleado,
      nombres: empleado.nombres_completo_empleado,
      apellidos: empleado.apellidos_completo_empleado,
      rol,
    };
  }

  async crearCliente(sobrescritura: Record<string, unknown> = {}) {
    return this.insertar<Record<string, string>>('cliente', 'id_cliente', {
      ci_cliente: this.ciUnico(),
      nombres_completo_cliente: `CLIENTE ${this.textoUnico()}`,
      apellidos_completo_cliente: `QA ${this.textoUnico()}`,
      telefono_cliente: '+59170000001',
      ...sobrescritura,
    });
  }

  async crearPropietario(sobrescritura: Record<string, unknown> = {}) {
    return this.insertar<Record<string, string>>(
      'propietario',
      'id_propietario',
      {
        ci_propietario: this.ciUnico(),
        nombres_completo_propietario: `PROPIETARIO ${this.textoUnico()}`,
        apellidos_completo_propietario: `QA ${this.textoUnico()}`,
        ...sobrescritura,
      },
    );
  }

  async crearDireccion(sobrescritura: Record<string, unknown> = {}) {
    return this.insertar<Record<string, string>>('direccion', 'id_direccion', {
      departamento_direccion: 'LA PAZ',
      ciudad_direccion: 'LA PAZ',
      zona_direccion: `ZONA QA ${this.textoUnico()}`,
      calle_direccion: `CALLE QA ${this.textoUnico()} ${this.ciUnico()}`,
      latitud_direccion: -16.5 + randomInt(0, 9999) / 100000,
      longitud_direccion: -68.15 + randomInt(0, 9999) / 100000,
      ...sobrescritura,
    });
  }

  async crearPropiedad(
    opciones: {
      captador?: UsuarioQa;
      colocador?: UsuarioQa;
      tipo?: 'venta' | 'alquiler' | 'anticretico';
      estado?: string;
      precio?: number;
      activa?: boolean;
      direccion?: Record<string, unknown>;
      sobrescritura?: Record<string, unknown>;
    } = {},
  ) {
    const propietario = await this.crearPropietario();
    const direccion = await this.crearDireccion(opciones.direccion);
    const tipo = opciones.tipo ?? 'venta';
    const propiedad = await this.insertar<Record<string, string>>(
      'propiedad',
      'id_propiedad',
      {
        id_direccion: direccion.id_direccion,
        id_propietario: propietario.id_propietario,
        codigo_publico_propiedad: `QA-${this.idEjecucion}-${this.ciUnico()}`,
        titulo_propiedad: `Propiedad QA ${this.textoUnico()}`,
        descripcion_propiedad:
          'Inmueble sintetico generado para pruebas automatizadas',
        precio_publicado_propiedad: opciones.precio ?? 150000,
        superficie_propiedad: 120,
        tipo_operacion_propiedad: tipo,
        estado_propiedad: opciones.estado ?? 'disponible',
        id_usuario_captador: opciones.captador?.id_usuario ?? null,
        id_usuario_colocador: opciones.colocador?.id_usuario ?? null,
        porcentaje_captacion_propiedad: 5,
        porcentaje_colocacion_propiedad: 5,
        porcentaje_ganancia_empresa_propiedad: 20,
        es_activo_propiedad: opciones.activa ?? true,
        deleted_at: opciones.activa === false ? new Date().toISOString() : null,
        fecha_publicacion_propiedad: '2026-01-15',
        ...opciones.sobrescritura,
      },
    );
    return { propiedad, propietario, direccion };
  }

  private async eliminarDependientes(
    tabla: string,
    id: string | number,
    errores: string[],
  ) {
    for (const [tablaDependiente, campo] of DEPENDENCIAS_POR_TABLA[tabla] ??
      []) {
      if (tablaDependiente === 'contratooperacion') {
        const contratos = await this.supabase
          .from('contratooperacion')
          .select('id_contrato_operacion')
          .eq(campo, id);
        const idsContrato = (contratos.data ?? []).map(
          (fila) => fila.id_contrato_operacion as string,
        );
        if (idsContrato.length > 0) {
          const pagos = await this.supabase
            .from('pago')
            .delete()
            .in('id_contrato_operacion', idsContrato);
          if (pagos.error) {
            errores.push(`pago(${tabla}): ${pagos.error.message}`);
          }
        }
      }
      const { error } = await this.supabase
        .from(tablaDependiente)
        .delete()
        .eq(campo, id);
      if (error) {
        errores.push(`${tablaDependiente}(${tabla}): ${error.message}`);
      }
    }
  }

  async limpiar() {
    const errores: string[] = [];

    for (const archivo of [...this.archivos].reverse()) {
      await this.supabase.storage.from(archivo.bucket).remove([archivo.ruta]);
    }
    this.archivos.length = 0;

    for (const recurso of [...this.recursos].reverse()) {
      await this.eliminarDependientes(recurso.tabla, recurso.id, errores);
      const { error } = await this.supabase
        .from(recurso.tabla)
        .delete()
        .eq(recurso.campoId, recurso.id);
      if (error) {
        errores.push(`${recurso.tabla}: ${error.message}`);
      }
    }
    this.recursos.length = 0;

    if (errores.length > 0) {
      throw new Error(`Limpieza QA incompleta: ${errores.join(' | ')}`);
    }
  }
}
