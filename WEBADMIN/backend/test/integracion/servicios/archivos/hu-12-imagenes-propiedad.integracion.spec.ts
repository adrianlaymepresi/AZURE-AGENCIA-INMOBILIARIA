import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import {
  crearArchivoImagenPrueba,
  crearImagenesPropiedadIntegracion,
} from '../../../soporte/integracion-prueba';

describe('Prueba de integracion - HU-12. ImagenesPropiedadService + repository + Storage mockeado', () => {
  let contexto: ReturnType<typeof crearImagenesPropiedadIntegracion>;

  beforeEach(() => {
    contexto = crearImagenesPropiedadIntegracion();
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
  });

  it('HU-12-CA-01: debe cargar imagen valida y asociarla a la propiedad', async () => {
    let imagenGuardada: Record<string, any> | undefined;

    contexto.imagenesPropiedadRepository.listarTodasPorPropiedad.mockImplementation(
      () =>
        Promise.resolve(
          imagenGuardada
            ? [
                {
                  id_imagen: imagenGuardada.id_imagen,
                  es_portada_imagen: false,
                  orden_imagen: 1,
                },
              ]
            : [],
        ),
    );
    contexto.imagenesPropiedadRepository.crear.mockImplementation(
      (datos: Record<string, any>) => {
        imagenGuardada = datos;
        return Promise.resolve(datos);
      },
    );
    contexto.imagenesPropiedadRepository.obtenerPorIdYPropiedad.mockImplementation(
      () => Promise.resolve(imagenGuardada),
    );
    contexto.imagenesPropiedadRepository.actualizarOrdenes.mockResolvedValue(
      undefined,
    );

    const respuesta = await contexto.imagenesPropiedadService.crear(
      idsPrueba.propiedad,
      { descripcion_imagen: 'Portada principal' },
      crearArchivoImagenPrueba(),
    );

    expect(contexto.storage.upload).toHaveBeenCalled();
    expect(contexto.imagenesPropiedadRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        nombre_bucket: 'imagenes-propiedades',
        descripcion_imagen: 'Portada principal',
      }),
    );
    expect(respuesta.datos?.id_propiedad).toBe(idsPrueba.propiedad);
  });

  it('HU-12-CA-04: debe mantener una sola portada al marcar una imagen', async () => {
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
      ],
    );
    contexto.imagenesPropiedadRepository.actualizarOrdenes.mockResolvedValue(
      undefined,
    );

    await contexto.imagenesPropiedadService.marcarPortada(
      idsPrueba.propiedad,
      'img-2',
    );

    expect(
      contexto.imagenesPropiedadRepository.actualizarOrdenes,
    ).toHaveBeenCalledWith([
      { id_imagen: 'img-2', es_portada_imagen: true, orden_imagen: 0 },
      { id_imagen: 'img-1', es_portada_imagen: false, orden_imagen: 1 },
    ]);
  });

  it('HU-12-CA-02: debe rechazar imagen con tipo o tamano no permitido antes de Storage', async () => {
    await esperarFalloApi(
      contexto.imagenesPropiedadService.crear(
        idsPrueba.propiedad,
        { descripcion_imagen: 'Archivo invalido' },
        crearArchivoImagenPrueba({
          mimetype: 'text/plain',
          originalname: 'archivo.txt',
        }),
      ),
      400,
      'El formato de la imagen no esta permitido',
    );
    expect(contexto.storage.upload).not.toHaveBeenCalled();
  });

  it('HU-12-CA-05: debe eliminar registro y archivo asociado con mocks', async () => {
    contexto.imagenesPropiedadRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      {
        id_imagen: 'img-1',
        nombre_bucket: 'imagenes-propiedades',
        ruta_archivo: 'propiedades/1/img-1.webp',
      },
    );
    contexto.imagenesPropiedadRepository.eliminarFisico.mockResolvedValue(
      undefined,
    );
    contexto.imagenesPropiedadRepository.listarTodasPorPropiedad.mockResolvedValue(
      [],
    );

    const respuesta = await contexto.imagenesPropiedadService.eliminar(
      idsPrueba.propiedad,
      'img-1',
    );

    expect(contexto.storage.remove).toHaveBeenCalledWith([
      'propiedades/1/img-1.webp',
    ]);
    expect(respuesta.datos.id_imagen).toBe('img-1');
  });
});
