import Link from 'next/link';
import {
  DEPARTAMENTOS_BOLIVIA,
  obtenerCapitalPorDepartamento,
} from '@/lib/constants/ubicaciones-bolivia';
import { construirQueryStringPropiedades } from '@/lib/utils/filtros-propiedades';
import { FiltrosPropiedadesPublicas } from '@/types/publico.types';

interface FiltrosPropiedadesProps {
  action: string;
  filtros: FiltrosPropiedadesPublicas;
}

export function FiltrosPropiedades({
  action,
  filtros,
}: FiltrosPropiedadesProps) {
  const queryString = construirQueryStringPropiedades(filtros);
  const capitalActual = obtenerCapitalPorDepartamento(filtros.departamento);
  const estaEnMapa = action.includes('/mapa');
  const rutaAlterna = estaEnMapa
    ? `/propiedades${queryString ? `?${queryString}` : ''}`
    : `/propiedades/mapa${queryString ? `?${queryString}` : ''}`;

  return (
    <aside className="filtros-panel">
      <form action={action} className="filtros-panel__formulario">
        <div className="filtros-panel__encabezado">
          <h2>Filtros</h2>
        </div>

        <div className="filtros-panel__grupo">
          <label htmlFor="busqueda">Buscar</label>
          <input
            defaultValue={filtros.busqueda}
            id="busqueda"
            name="busqueda"
            placeholder="Titulo, codigo o zona"
          />
        </div>

        <div className="filtros-panel__grupo">
          <label htmlFor="departamento">Departamento</label>
          <select
            defaultValue={filtros.departamento}
            id="departamento"
            name="departamento"
          >
            <option value="">Todos</option>
            {DEPARTAMENTOS_BOLIVIA.map((departamento) => (
              <option key={departamento.valor} value={departamento.valor}>
                {departamento.etiqueta}
              </option>
            ))}
          </select>
        </div>

        <div className="filtros-panel__grupo">
          <label htmlFor="ciudadSeleccionada">Ciudad o capital</label>
          <select
            defaultValue={filtros.ciudadSeleccionada}
            id="ciudadSeleccionada"
            name="ciudadSeleccionada"
          >
            <option value="">Todas</option>
            <option value="capital">
              {capitalActual
                ? `Capital: ${capitalActual}`
                : 'Capital del departamento'}
            </option>
            <option value="otra">Otra ciudad o provincia</option>
          </select>
        </div>

        <div className="filtros-panel__grupo">
          <label htmlFor="otraCiudad">Otra ciudad</label>
          <input
            defaultValue={filtros.otraCiudad}
            id="otraCiudad"
            name="otraCiudad"
            placeholder="Monteagudo"
          />
        </div>

        <div className="filtros-panel__grupo">
          <label htmlFor="tipoOperacion">Operacion</label>
          <select defaultValue={filtros.tipoOperacion} id="tipoOperacion" name="tipoOperacion">
            <option value="">Todas</option>
            <option value="venta">Venta</option>
            <option value="alquiler">Alquiler</option>
            <option value="anticretico">Anticretico</option>
          </select>
        </div>

        <div className="filtros-panel__doble">
          <div className="filtros-panel__grupo">
            <label htmlFor="precioMin">Precio min.</label>
            <input
              defaultValue={filtros.precioMin}
              id="precioMin"
              name="precioMin"
              placeholder="USD"
              type="number"
            />
          </div>
          <div className="filtros-panel__grupo">
            <label htmlFor="precioMax">Precio max.</label>
            <input
              defaultValue={filtros.precioMax}
              id="precioMax"
              name="precioMax"
              placeholder="USD"
              type="number"
            />
          </div>
        </div>

        <div className="filtros-panel__doble">
          <div className="filtros-panel__grupo">
            <label htmlFor="dormitoriosMin">Dormitorios</label>
            <input
              defaultValue={filtros.dormitoriosMin}
              id="dormitoriosMin"
              min="0"
              name="dormitoriosMin"
              type="number"
            />
          </div>
          <div className="filtros-panel__grupo">
            <label htmlFor="banosMin">Banos</label>
            <input
              defaultValue={filtros.banosMin}
              id="banosMin"
              min="0"
              name="banosMin"
              type="number"
            />
          </div>
        </div>

        <div className="filtros-panel__doble">
          <div className="filtros-panel__grupo">
            <label htmlFor="ambientesMin">Ambientes</label>
            <input
              defaultValue={filtros.ambientesMin}
              id="ambientesMin"
              min="0"
              name="ambientesMin"
              type="number"
            />
          </div>
          <div className="filtros-panel__grupo">
            <label htmlFor="superficieMin">Superficie</label>
            <input
              defaultValue={filtros.superficieMin}
              id="superficieMin"
              min="0"
              name="superficieMin"
              type="number"
            />
          </div>
        </div>

        <div className="filtros-panel__checks">
          <label>
            <input
              defaultChecked={filtros.tienePiscina}
              name="tienePiscina"
              type="checkbox"
              value="true"
            />{' '}
            Piscina
          </label>
          <label>
            <input
              defaultChecked={filtros.tieneGaraje}
              name="tieneGaraje"
              type="checkbox"
              value="true"
            />{' '}
            Garaje
          </label>
          <label>
            <input
              defaultChecked={filtros.tieneJardin}
              name="tieneJardin"
              type="checkbox"
              value="true"
            />{' '}
            Jardin
          </label>
          <label>
            <input
              defaultChecked={filtros.tieneTerraza}
              name="tieneTerraza"
              type="checkbox"
              value="true"
            />{' '}
            Terraza
          </label>
          <label>
            <input
              defaultChecked={filtros.tieneAmoblado}
              name="tieneAmoblado"
              type="checkbox"
              value="true"
            />{' '}
            Amoblado
          </label>
          <label>
            <input
              defaultChecked={filtros.aceptaMascotas}
              name="aceptaMascotas"
              type="checkbox"
              value="true"
            />{' '}
            Mascotas
          </label>
        </div>

        <div className="filtros-panel__acciones">
          <button className="boton boton--primario" type="submit">
            Filtrar
          </button>
          <Link className="boton boton--secundario" href={action}>
            Limpiar
          </Link>
          <Link className="boton boton--terciario" href={rutaAlterna}>
            {estaEnMapa ? 'Ver catalogo' : 'Ver mapa'}
          </Link>
        </div>
      </form>
    </aside>
  );
}
