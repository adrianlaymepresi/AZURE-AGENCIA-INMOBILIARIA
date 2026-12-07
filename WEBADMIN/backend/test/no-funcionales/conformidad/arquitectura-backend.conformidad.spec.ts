import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from '@jest/globals';

const raizBackend = process.cwd();
const raizModulos = join(raizBackend, 'src', 'modules');

function listarArchivosRecursivo(ruta: string): string[] {
  return readdirSync(ruta, {
    withFileTypes: true,
  }).flatMap((entrada) => {
    const rutaCompleta = join(ruta, entrada.name);

    if (entrada.isDirectory()) {
      return listarArchivosRecursivo(rutaCompleta);
    }

    return [rutaCompleta];
  });
}

describe('Prueba no funcional de conformidad - RNF-16/RNF-19/RNF-25 arquitectura backend', () => {
  it('RNF-16/RNF-19: debe conservar capas principales en modulos criticos reales', () => {
    const modulos = [
      {
        nombre: 'auth',
        archivos: [
          'auth.controller.ts',
          'auth.service.ts',
          'auth.repository.ts',
          join('dto', 'iniciar-sesion.dto.ts'),
        ],
      },
      {
        nombre: 'usuarios',
        archivos: [
          'usuarios.controller.ts',
          'usuarios.service.ts',
          'usuarios.repository.ts',
          join('dto', 'crear-usuario.dto.ts'),
        ],
      },
      {
        nombre: 'propiedades',
        archivos: [
          'propiedades.controller.ts',
          'propiedades.service.ts',
          'propiedades.repository.ts',
          join('dto', 'crear-propiedad.dto.ts'),
        ],
      },
      {
        nombre: 'pagos',
        archivos: [
          'pagos.controller.ts',
          'pagos.service.ts',
          'pagos.repository.ts',
          'contratos.repository.ts',
          join('dto', 'crear-contrato.dto.ts'),
        ],
      },
      {
        nombre: 'visitas',
        archivos: [
          'visitas.controller.ts',
          'visitas.service.ts',
          'visitas.repository.ts',
          join('dto', 'crear-visita.dto.ts'),
        ],
      },
      {
        nombre: 'publico',
        archivos: [
          'publico.controller.ts',
          'publico.service.ts',
          'publico.repository.ts',
          join('dto', 'listar-propiedades-publicas.dto.ts'),
        ],
      },
    ];

    modulos.forEach((modulo) => {
      modulo.archivos.forEach((archivo) => {
        expect(existsSync(join(raizModulos, modulo.nombre, archivo))).toBe(
          true,
        );
      });
    });
  });

  it('RNF-16/RNF-25: los controllers no deben acceder directamente a Supabase ni Storage', () => {
    const controladores = listarArchivosRecursivo(raizModulos).filter(
      (archivo) => archivo.endsWith('.controller.ts'),
    );

    expect(controladores.length).toBeGreaterThan(0);

    controladores.forEach((controlador) => {
      const contenido = readFileSync(controlador, 'utf8');

      expect(contenido).not.toContain('SupabaseService');
      expect(contenido).not.toContain('.from(');
      expect(contenido).not.toContain('.storage');
    });
  });
});
