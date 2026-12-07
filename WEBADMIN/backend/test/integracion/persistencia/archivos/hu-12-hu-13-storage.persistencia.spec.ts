import {
  ContextoQa,
  crearContextoQa,
  BUCKETS_QA,
} from '../../../soporte/qa/app-qa';
import { UsuarioQa } from '../../../soporte/qa/datos-qa';
import { iniciarSesionWeb } from '../../../soporte/qa/sesion-qa';

const PNG_MINIMO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const PDF_MINIMO = Buffer.from(
  '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n',
);

describe('Integracion real imagenes y documentos con Supabase Storage QA (HU-12, HU-13)', () => {
  let qa: ContextoQa;
  let administrador: UsuarioQa;
  let cookies: string[];

  const subirImagen = async (
    idPropiedad: string,
    nombre = 'foto.png',
    contenido = PNG_MINIMO,
    tipo = 'image/png',
  ) => {
    const respuesta = await qa
      .http()
      .post(`/api/propiedades/${idPropiedad}/imagenes`)
      .set('Cookie', cookies)
      .field('descripcion_imagen', 'Fachada principal')
      .attach('archivo', contenido, { filename: nombre, contentType: tipo });
    if (respuesta.status === 201) {
      qa.datos.registrarArchivo(
        respuesta.body.datos.nombre_bucket,
        respuesta.body.datos.ruta_archivo,
      );
    }
    return respuesta;
  };

  beforeAll(async () => {
    qa = await crearContextoQa();
    administrador = await qa.datos.crearUsuario('ADMINISTRADOR');
    cookies = await iniciarSesionWeb(qa, administrador);
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-12 POSITIVO: carga una imagen valida, la guarda en el bucket QA y la primera queda como portada', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();

    const respuesta = await subirImagen(propiedad.id_propiedad);
    const descarga = await qa.supabase.storage
      .from(BUCKETS_QA.imagenes.nombre)
      .download(respuesta.body.datos.ruta_archivo);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos).toMatchObject({
      id_propiedad: propiedad.id_propiedad,
      nombre_bucket: BUCKETS_QA.imagenes.nombre,
      es_portada_imagen: true,
      orden_imagen: 0,
      tipo_mime_imagen: 'image/png',
      descripcion_imagen: 'Fachada principal',
    });
    expect(descarga.error).toBeNull();
    expect(
      Buffer.from(await descarga.data!.arrayBuffer()).equals(PNG_MINIMO),
    ).toBe(true);
  });

  it('HU-12 NEGATIVO: rechaza un archivo GIF sin crear registro ni objeto en Storage', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();

    const respuesta = await subirImagen(
      propiedad.id_propiedad,
      'animacion.gif',
      Buffer.from('GIF89a'),
      'image/gif',
    );
    const listado = await qa.supabase.storage
      .from(BUCKETS_QA.imagenes.nombre)
      .list(`propiedades/${propiedad.id_propiedad}`);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.mensaje).toBe(
      'El formato de la imagen no esta permitido',
    );
    expect(
      await qa.datos.contar('imagenpropiedad', {
        id_propiedad: propiedad.id_propiedad,
      }),
    ).toBe(0);
    expect(listado.data ?? []).toHaveLength(0);
  });

  it('HU-12 LIMITE: acepta una imagen de exactamente 300 KB y rechaza 300 KB + 1 byte', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    const limite = 300 * 1024;

    const enLimite = await subirImagen(
      propiedad.id_propiedad,
      'limite.jpg',
      Buffer.alloc(limite, 1),
      'image/jpeg',
    );
    const excedida = await subirImagen(
      propiedad.id_propiedad,
      'excedida.jpg',
      Buffer.alloc(limite + 1, 1),
      'image/jpeg',
    );

    expect(enLimite.status).toBe(201);
    expect(enLimite.body.datos.tamano_bytes_imagen).toBe(limite);
    expect(excedida.status).toBe(400);
    expect(excedida.body.mensaje).toBe('La imagen supera el limite de 300 KB');
    expect(
      await qa.datos.contar('imagenpropiedad', {
        id_propiedad: propiedad.id_propiedad,
      }),
    ).toBe(1);
  });

  it('HU-12 POSITIVO: marca otra portada dejando una sola portada y reordena el resto', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    const primera = await subirImagen(propiedad.id_propiedad, 'a.png');
    const segunda = await subirImagen(propiedad.id_propiedad, 'b.png');
    const tercera = await subirImagen(propiedad.id_propiedad, 'c.png');

    await qa
      .http()
      .patch(
        `/api/propiedades/${propiedad.id_propiedad}/imagenes/${tercera.body.datos.id_imagen}/portada`,
      )
      .set('Cookie', cookies)
      .expect(200);
    const reordenada = await qa
      .http()
      .patch(`/api/propiedades/${propiedad.id_propiedad}/imagenes/reordenar`)
      .set('Cookie', cookies)
      .send({
        ids_imagenes: [
          segunda.body.datos.id_imagen,
          primera.body.datos.id_imagen,
        ],
      })
      .expect(200);

    const { data } = await qa.supabase
      .from('imagenpropiedad')
      .select('id_imagen, es_portada_imagen, orden_imagen')
      .eq('id_propiedad', propiedad.id_propiedad)
      .order('orden_imagen');
    expect(reordenada.body.mensaje).toBe('Imagenes reordenadas correctamente');
    expect(data!.filter((imagen) => imagen.es_portada_imagen)).toHaveLength(1);
    expect(data!.map((imagen) => imagen.id_imagen)).toEqual([
      tercera.body.datos.id_imagen,
      segunda.body.datos.id_imagen,
      primera.body.datos.id_imagen,
    ]);
  });

  it('HU-12 NEGATIVO: rechaza un reordenamiento que no coincide con las imagenes registradas', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    await subirImagen(propiedad.id_propiedad, 'a.png');
    await subirImagen(propiedad.id_propiedad, 'b.png');

    const respuesta = await qa
      .http()
      .patch(`/api/propiedades/${propiedad.id_propiedad}/imagenes/reordenar`)
      .set('Cookie', cookies)
      .send({ ids_imagenes: ['3f1d2c4b-5a6e-4f70-8a91-b2c3d4e5f607'] })
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'El orden enviado no coincide con las imagenes registradas',
    );
  });

  it('HU-12 NEGATIVO (regresion D-04): rechaza un reordenamiento con identificadores repetidos y conserva el orden', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    await subirImagen(propiedad.id_propiedad, 'a.png');
    const segunda = await subirImagen(propiedad.id_propiedad, 'b.png');
    const tercera = await subirImagen(propiedad.id_propiedad, 'c.png');

    const respuesta = await qa
      .http()
      .patch(`/api/propiedades/${propiedad.id_propiedad}/imagenes/reordenar`)
      .set('Cookie', cookies)
      .send({
        ids_imagenes: [
          segunda.body.datos.id_imagen,
          segunda.body.datos.id_imagen,
        ],
      })
      .expect(400);

    const { data } = await qa.supabase
      .from('imagenpropiedad')
      .select('id_imagen, orden_imagen')
      .eq('id_propiedad', propiedad.id_propiedad)
      .order('orden_imagen');
    expect(respuesta.body.mensaje).toBe(
      'El orden enviado no coincide con las imagenes registradas',
    );
    expect(data!.map((fila) => fila.orden_imagen)).toEqual([0, 1, 2]);
    expect(data![2].id_imagen).toBe(tercera.body.datos.id_imagen);
  });

  it('HU-12 POSITIVO: elimina la portada, borra el objeto y promueve la siguiente imagen', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    const portada = await subirImagen(propiedad.id_propiedad, 'a.png');
    const siguiente = await subirImagen(propiedad.id_propiedad, 'b.png');

    await qa
      .http()
      .delete(
        `/api/propiedades/${propiedad.id_propiedad}/imagenes/${portada.body.datos.id_imagen}`,
      )
      .set('Cookie', cookies)
      .expect(200);

    const descarga = await qa.supabase.storage
      .from(BUCKETS_QA.imagenes.nombre)
      .download(portada.body.datos.ruta_archivo);
    const restante = await qa.datos.leer<Record<string, unknown>>(
      'imagenpropiedad',
      'id_imagen',
      siguiente.body.datos.id_imagen,
    );
    expect(descarga.error).not.toBeNull();
    expect(restante).toMatchObject({
      es_portada_imagen: true,
      orden_imagen: 0,
    });
  });

  it('HU-12 POSITIVO: reemplaza el archivo de una imagen y elimina el objeto anterior', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    const original = await subirImagen(propiedad.id_propiedad, 'original.png');

    const actualizada = await qa
      .http()
      .patch(
        `/api/propiedades/${propiedad.id_propiedad}/imagenes/${original.body.datos.id_imagen}`,
      )
      .set('Cookie', cookies)
      .field('descripcion_imagen', 'Vista nueva')
      .attach('archivo', Buffer.from([0xff, 0xd8, 0xff, 0xd9]), {
        filename: 'nueva.jpg',
        contentType: 'image/jpeg',
      })
      .expect(200);
    qa.datos.registrarArchivo(
      actualizada.body.datos.nombre_bucket,
      actualizada.body.datos.ruta_archivo,
    );

    const anterior = await qa.supabase.storage
      .from(BUCKETS_QA.imagenes.nombre)
      .download(original.body.datos.ruta_archivo);
    expect(actualizada.body.datos).toMatchObject({
      descripcion_imagen: 'Vista nueva',
      tipo_mime_imagen: 'image/jpeg',
    });
    expect(actualizada.body.datos.ruta_archivo).not.toBe(
      original.body.datos.ruta_archivo,
    );
    expect(anterior.error).not.toBeNull();
  });

  it('HU-13 POSITIVO: carga un PDF en bucket privado y genera una URL firmada descargable', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();

    const creado = await qa
      .http()
      .post(`/api/propiedades/${propiedad.id_propiedad}/documentos`)
      .set('Cookie', cookies)
      .field('nombre_archivo_original', 'Titulo de propiedad')
      .field('tipo_documento', 'titulo')
      .attach('archivo', PDF_MINIMO, {
        filename: 'titulo.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    qa.datos.registrarArchivo(
      creado.body.datos.nombre_bucket,
      creado.body.datos.ruta_archivo_documento,
    );

    const descarga = await qa
      .http()
      .get(
        `/api/propiedades/${propiedad.id_propiedad}/documentos/${creado.body.datos.id_documento}/descarga`,
      )
      .set('Cookie', cookies)
      .expect(200);
    const contenidoFirmado = await fetch(descarga.body.datos.url_descarga);
    const accesoPublico = await fetch(creado.body.datos.url_publica_documento);

    expect(creado.body.datos).toMatchObject({
      tipo_documento: 'titulo',
      nombre_archivo_original: 'Titulo de propiedad',
      nombre_bucket: BUCKETS_QA.documentos.nombre,
    });
    expect(descarga.body.datos.nombre_descarga).toBe('Titulo de propiedad.pdf');
    expect(contenidoFirmado.status).toBe(200);
    expect(
      Buffer.from(await contenidoFirmado.arrayBuffer()).equals(PDF_MINIMO),
    ).toBe(true);
    expect(accesoPublico.status).not.toBe(200);
  });

  it('HU-13 NEGATIVO: rechaza un documento de texto plano sin registrar nada', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();

    const respuesta = await qa
      .http()
      .post(`/api/propiedades/${propiedad.id_propiedad}/documentos`)
      .set('Cookie', cookies)
      .field('nombre_archivo_original', 'Notas')
      .field('tipo_documento', 'otro')
      .attach('archivo', Buffer.from('texto'), {
        filename: 'notas.txt',
        contentType: 'text/plain',
      })
      .expect(400);

    expect(respuesta.body.mensaje).toBe(
      'El formato del documento no esta permitido',
    );
    expect(
      await qa.datos.contar('documentopropiedad', {
        id_propiedad: propiedad.id_propiedad,
      }),
    ).toBe(0);
  });

  it('HU-13 NEGATIVO: rechaza un tipo de documento fuera del catalogo', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();

    const respuesta = await qa
      .http()
      .post(`/api/propiedades/${propiedad.id_propiedad}/documentos`)
      .set('Cookie', cookies)
      .field('nombre_archivo_original', 'Factura')
      .field('tipo_documento', 'factura')
      .attach('archivo', PDF_MINIMO, {
        filename: 'factura.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);

    expect(respuesta.body.errores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ campo: 'tipo_documento' }),
      ]),
    );
  });

  it('HU-13 POSITIVO: actualiza metadatos del documento y luego lo elimina junto con su archivo', async () => {
    const { propiedad } = await qa.datos.crearPropiedad();
    const creado = await qa
      .http()
      .post(`/api/propiedades/${propiedad.id_propiedad}/documentos`)
      .set('Cookie', cookies)
      .field('nombre_archivo_original', '')
      .field('tipo_documento', 'plano')
      .attach('archivo', PDF_MINIMO, {
        filename: 'plano-general.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    qa.datos.registrarArchivo(
      creado.body.datos.nombre_bucket,
      creado.body.datos.ruta_archivo_documento,
    );
    const ruta = `/api/propiedades/${propiedad.id_propiedad}/documentos/${creado.body.datos.id_documento}`;

    const actualizado = await qa
      .http()
      .patch(ruta)
      .set('Cookie', cookies)
      .send({
        observaciones_documento: 'Plano aprobado',
        tipo_documento: 'contrato',
      })
      .expect(200);
    await qa.http().delete(ruta).set('Cookie', cookies).expect(200);

    const objeto = await qa.supabase.storage
      .from(BUCKETS_QA.documentos.nombre)
      .download(creado.body.datos.ruta_archivo_documento);
    expect(creado.body.datos.nombre_archivo_original).toBe('plano-general');
    expect(actualizado.body.datos).toMatchObject({
      observaciones_documento: 'Plano aprobado',
      tipo_documento: 'contrato',
    });
    expect(
      await qa.datos.leer(
        'documentopropiedad',
        'id_documento',
        creado.body.datos.id_documento,
      ),
    ).toBeNull();
    expect(objeto.error).not.toBeNull();
  });

  it('HU-13 NEGATIVO: devuelve 404 al pedir la descarga de un documento de otra propiedad', async () => {
    const { propiedad: propiedadA } = await qa.datos.crearPropiedad();
    const { propiedad: propiedadB } = await qa.datos.crearPropiedad();
    const creado = await qa
      .http()
      .post(`/api/propiedades/${propiedadA.id_propiedad}/documentos`)
      .set('Cookie', cookies)
      .field('nombre_archivo_original', 'Exclusividad')
      .field('tipo_documento', 'exclusividad')
      .attach('archivo', PDF_MINIMO, {
        filename: 'exclusividad.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    qa.datos.registrarArchivo(
      creado.body.datos.nombre_bucket,
      creado.body.datos.ruta_archivo_documento,
    );

    await qa
      .http()
      .get(
        `/api/propiedades/${propiedadB.id_propiedad}/documentos/${creado.body.datos.id_documento}/descarga`,
      )
      .set('Cookie', cookies)
      .expect(404);
  });
});
