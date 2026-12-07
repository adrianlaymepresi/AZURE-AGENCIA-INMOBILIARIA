'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { MapaSelectorDireccion } from '@/src/components/mapa/MapaSelectorDireccion';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { listarReferenciasDireccionesMapa } from '@/src/services/direcciones.service';
import { DireccionReferenciaMapa } from '@/src/types/direcciones.types';

interface SelectorDireccionModalProps {
  abierto: boolean;
  idDireccionSeleccionada?: string | null;
  alCerrar: () => void;
  alSeleccionar: (direccion: DireccionReferenciaMapa) => void;
}

export function SelectorDireccionModal({
  abierto,
  idDireccionSeleccionada,
  alCerrar,
  alSeleccionar,
}: SelectorDireccionModalProps) {
  const [direcciones, setDirecciones] = useState<DireccionReferenciaMapa[]>([]);
  const [direccionTemporal, setDireccionTemporal] =
    useState<DireccionReferenciaMapa | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    async function cargarDirecciones() {
      if (!abierto) {
        return;
      }

      setCargando(true);
      setError(null);

      try {
        const respuesta = await listarReferenciasDireccionesMapa();

        if (!activo) {
          return;
        }

        setDirecciones(respuesta);
        setDireccionTemporal(
          respuesta.find(
            (direccion) => direccion.id_direccion === idDireccionSeleccionada,
          ) ?? null,
        );
      } catch (errorDesconocido) {
        if (activo) {
          setDirecciones([]);
          setError(
            obtenerMensajeError(
              errorDesconocido,
              'No se pudieron cargar las direcciones registradas',
            ),
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void cargarDirecciones();

    return () => {
      activo = false;
    };
  }, [abierto, idDireccionSeleccionada]);

  const latitud = useMemo(
    () => direccionTemporal?.latitud_direccion ?? null,
    [direccionTemporal],
  );
  const longitud = useMemo(
    () => direccionTemporal?.longitud_direccion ?? null,
    [direccionTemporal],
  );

  return (
    <ModalFormulario
      abierto={abierto}
      titulo="Asignar direccion"
      descripcion="Haz clic en una direccion ya registrada del mapa y confirma la asignacion."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <MapaSelectorDireccion
          latitud={latitud}
          longitud={longitud}
          referencias={direcciones}
          referenciaSeleccionadaId={direccionTemporal?.id_direccion ?? null}
          direccionFormateada={
            direccionTemporal
              ? `${direccionTemporal.calle_direccion} / ${direccionTemporal.ciudad_direccion}`
              : null
          }
          descripcion="Selecciona una de las direcciones registradas. El mapa no crea una nueva ubicacion aqui."
          permitirSeleccionLibre={false}
          cargandoUbicacion={cargando}
          alSeleccionarReferencia={setDireccionTemporal}
          alSeleccionarCoordenadas={() => undefined}
        />
        <div className="selector-relacion__resumen">
          {direccionTemporal ? (
            <>
              <strong>Direccion seleccionada</strong>
              <span>{direccionTemporal.calle_direccion}</span>
              <span>{direccionTemporal.ciudad_direccion}</span>
            </>
          ) : (
            <span>Selecciona una etiqueta del mapa para asignar la direccion.</span>
          )}
        </div>
        <div className="formulario__acciones">
          <Boton
            type="button"
            icono={<Check size={17} />}
            disabled={!direccionTemporal}
            onClick={() => {
              if (direccionTemporal) {
                alSeleccionar(direccionTemporal);
              }
            }}
          >
            Usar direccion
          </Boton>
        </div>
      </div>
    </ModalFormulario>
  );
}
