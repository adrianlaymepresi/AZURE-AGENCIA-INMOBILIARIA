import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../soporte/datos-prueba';
import { crearImagenesPropiedadServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-12. Gestion de imagenes de propiedad', () => {
  let contexto: ReturnType<typeof crearImagenesPropiedadServiceUnitario>;

  beforeEach(() => {
    contexto = crearImagenesPropiedadServiceUnitario();
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    contexto.imagenesPropiedadRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      {
        id_imagen: 'img-2',
        id_propiedad: idsPrueba.propiedad,
      },
    );
    contexto.imagenesPropiedadRepository.listarTodasPorPropiedad.mockResolvedValue(
      [
        { id_imagen: 'img-1', es_portada_imagen: true, orden_imagen: 0 },
        { id_imagen: 'img-2', es_portada_imagen: false, orden_imagen: 1 },
        { id_imagen: 'img-3', es_portada_imagen: false, orden_imagen: 2 },
      ],
    );
    contexto.imagenesPropiedadRepository.actualizarOrdenes.mockResolvedValue(
      undefined,
    );
  });

  it('HU-12-CA-04 / RF-27: debe mantener una sola imagen como portada con orden cero', async () => {
    await contexto.imagenesPropiedadService.marcarPortada(
      idsPrueba.propiedad,
      'img-2',
    );

    expect(
      contexto.imagenesPropiedadRepository.actualizarOrdenes,
    ).toHaveBeenCalledWith([
      {
        id_imagen: 'img-2',
        es_portada_imagen: true,
        orden_imagen: 0,
      },
      {
        id_imagen: 'img-1',
        es_portada_imagen: false,
        orden_imagen: 1,
      },
      {
        id_imagen: 'img-3',
        es_portada_imagen: false,
        orden_imagen: 2,
      },
    ]);
  });
});
