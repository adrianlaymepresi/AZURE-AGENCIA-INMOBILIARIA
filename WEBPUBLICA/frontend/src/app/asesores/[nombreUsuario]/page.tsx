import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EstadoVacio } from '@/components/comunes/EstadoVacio';
import { EstadoNoDisponible } from '@/components/comunes/EstadoNoDisponible';
import { cargarDatosPublicos } from '@/lib/api/cargar-datos-publicos';
import { FotoPerfilPublica } from '@/components/comunes/FotoPerfilPublica';
import { TarjetaPropiedadPublica } from '@/components/propiedades/TarjetaPropiedadPublica';
import { construirEnlaceWhatsappGenerico } from '@/lib/utils/contacto';
import { formatearRolPublicoPorSexo } from '@/lib/utils/roles';
import {
  obtenerAsesorPublicoPorNombreUsuario,
  obtenerInicioPublico,
} from '@/services/publico.service';

export const dynamic = 'force-dynamic';

interface AsesorPageProps {
  params: Promise<{
    nombreUsuario: string;
  }>;
}

export default async function AsesorPage({ params }: AsesorPageProps) {
  const { nombreUsuario } = await params;

  const [resultadoAsesor, resultadoInicio] = await Promise.all([
    cargarDatosPublicos(() => obtenerAsesorPublicoPorNombreUsuario(nombreUsuario)),
    cargarDatosPublicos(obtenerInicioPublico),
  ]);

  if (!resultadoAsesor.disponible) {
    if (resultadoAsesor.status === 404) {
      notFound();
    }

    return (
      <main className="pagina-asesor">
        <section className="pagina-bloque">
          <div className="contenedor pagina-asesor__contenido">
            <Link className="link-volver" href="/">
              Volver al inicio
            </Link>
            <div className="bloque-encabezado"><h1>Asesor</h1></div>
            <EstadoNoDisponible
              titulo="Asesor temporalmente no disponible"
              hrefReintentar={`/asesores/${encodeURIComponent(nombreUsuario)}`}
            />
          </div>
        </section>
      </main>
    );
  }

  const asesor = resultadoAsesor.datos;
  const tipoCambio = resultadoInicio.disponible ? resultadoInicio.datos.tipo_cambio : null;
  const enlaceWhatsapp = asesor.telefono
    ? construirEnlaceWhatsappGenerico(asesor.telefono, asesor.nombre_completo)
    : null;
  const rolVisible = formatearRolPublicoPorSexo(
    'ASESOR',
    asesor.sexo_empleado,
    { inmobiliario: true },
  );

  return (
    <main className="pagina-asesor">
      <section className="pagina-bloque">
        <div className="contenedor pagina-asesor__contenido">
          <Link className="link-volver" href="/">
            Volver al inicio
          </Link>

          <div className="perfil-asesor">
            <div className="perfil-asesor__principal">
              <div className="perfil-asesor__cabecera">
                <div className="perfil-asesor__datos">
                  <span>{rolVisible}</span>
                  <h1>{asesor.nombre_completo}</h1>
                  {asesor.ciudad_referencia ? <p>{asesor.ciudad_referencia}</p> : null}
                </div>

                <FotoPerfilPublica
                  className="foto-perfil-publica foto-perfil-publica--detalle"
                  nombreCompleto={asesor.nombre_completo}
                  urlFoto={asesor.url_foto_usuario}
                />
              </div>

              <div className="perfil-asesor__meta">
                {asesor.correo_electronico ? (
                  <div>
                    <span>Correo</span>
                    <strong>{asesor.correo_electronico}</strong>
                  </div>
                ) : null}
                {asesor.telefono ? (
                  <div>
                    <span>Telefono</span>
                    <strong>{asesor.telefono}</strong>
                  </div>
                ) : null}
                <div>
                  <span>Inventario</span>
                  <strong>{asesor.total_propiedades_publicas} propiedad(es)</strong>
                </div>
              </div>
            </div>

            {enlaceWhatsapp ? (
              <Link
                className="boton boton--primario perfil-asesor__whatsapp"
                href={enlaceWhatsapp}
                rel="noreferrer"
                target="_blank"
              >
                WhatsApp
              </Link>
            ) : null}
          </div>

          <div className="bloque-encabezado bloque-encabezado--compacto">
            <h2>Propiedades asignadas</h2>
          </div>

          {!tipoCambio && asesor.propiedades.length > 0 ? (
            <p role="status">
              La conversión a bolivianos no está disponible. Los precios se muestran en USD.
            </p>
          ) : null}

          {asesor.propiedades.length ? (
            <div className="propiedades-grid">
              {asesor.propiedades.map((propiedad) => (
                <TarjetaPropiedadPublica
                  key={propiedad.codigo_publico_propiedad}
                  propiedad={propiedad}
                  tipoCambio={tipoCambio}
                />
              ))}
            </div>
          ) : (
            <EstadoVacio
              descripcion="Este asesor todavia no tiene propiedades publicas visibles."
              titulo="Sin propiedades"
            />
          )}
        </div>
      </section>
    </main>
  );
}
