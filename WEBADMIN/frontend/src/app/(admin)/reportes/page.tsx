'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Building2,
  DollarSign,
  RefreshCcw,
  Search,
  TrendingUp,
  UsersRound,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import {
  formatearFechaHoraZonaHoraria,
  formatearFechaSimpleZonaHoraria,
} from '@/src/lib/utils/fechas';
import { formatearMontoUsd } from '@/src/lib/utils/monedas';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { obtenerReporteVentas } from '@/src/services/reportes.service';
import type {
  PuntoReporteMensual,
  ReporteVentaPropiedad,
  ReporteVentas,
} from '@/src/types/reportes.types';

const reportesDisponibles = [
  {
    titulo: 'Ventas por propiedad',
    descripcion:
      'Muestra el acumulado cobrado de cada propiedad que ya tiene pagos registrados.',
  },
  {
    titulo: 'Ventas acumuladas en el tiempo',
    descripcion:
      'Resume el crecimiento mensual de los cobros pagados por contratos.',
  },
  {
    titulo: 'Ganancias y comisiones',
    descripcion:
      'Calcula ganancia de empresa y comisiones de captador y colocador sobre pagos cobrados.',
  },
];

function normalizarTexto(valor: string) {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

function formatearPorcentaje(valor: number) {
  return `${valor.toFixed(1)}%`;
}

function GraficoAcumulado({ puntos }: { puntos: PuntoReporteMensual[] }) {
  if (!puntos.length) {
    return (
      <div className="reportes-vacio">
        Aun no existen pagos realizados para construir el grafico mensual.
      </div>
    );
  }

  const ancho = 720;
  const alto = 260;
  const margen = 34;
  const maximo = Math.max(
    ...puntos.map((punto) => punto.total_pagado_acumulado),
    ...puntos.map((punto) => punto.ganancia_empresa_acumulada),
    1,
  );
  const coordenadas = puntos.map((punto, indice) => {
    const x =
      puntos.length === 1
        ? ancho / 2
        : margen + (indice * (ancho - margen * 2)) / (puntos.length - 1);
    const yVentas =
      alto -
      margen -
      (punto.total_pagado_acumulado / maximo) * (alto - margen * 2);
    const yGanancia =
      alto -
      margen -
      (punto.ganancia_empresa_acumulada / maximo) * (alto - margen * 2);

    return { x, yVentas, yGanancia, punto };
  });
  const trayectoriaVentas = coordenadas
    .map((coordenada, indice) =>
      `${indice === 0 ? 'M' : 'L'} ${coordenada.x} ${coordenada.yVentas}`,
    )
    .join(' ');
  const trayectoriaGanancia = coordenadas
    .map((coordenada, indice) =>
      `${indice === 0 ? 'M' : 'L'} ${coordenada.x} ${coordenada.yGanancia}`,
    )
    .join(' ');

  return (
    <div className="grafico-reportes" aria-label="Grafico de ventas acumuladas">
      <div className="grafico-reportes__leyenda">
        <span>
          <i className="grafico-reportes__marca grafico-reportes__marca--ventas" />
          Ventas cobradas
        </span>
        <span>
          <i className="grafico-reportes__marca grafico-reportes__marca--ganancia" />
          Ganancia empresa
        </span>
      </div>
      <svg viewBox={`0 0 ${ancho} ${alto}`} role="img">
        <line
          x1={margen}
          x2={ancho - margen}
          y1={alto - margen}
          y2={alto - margen}
          className="grafico-reportes__eje"
        />
        <line
          x1={margen}
          x2={margen}
          y1={margen}
          y2={alto - margen}
          className="grafico-reportes__eje"
        />
        <path d={trayectoriaVentas} className="grafico-reportes__linea" />
        <path
          d={trayectoriaGanancia}
          className="grafico-reportes__linea grafico-reportes__linea--ganancia"
        />
        {coordenadas.map(({ x, yVentas, yGanancia, punto }) => (
          <g key={punto.periodo}>
            <circle
              cx={x}
              cy={yVentas}
              r="7"
              className="grafico-reportes__punto"
            />
            <circle
              cx={x}
              cy={yGanancia}
              r="5"
              className="grafico-reportes__punto grafico-reportes__punto--ganancia"
            />
            <text x={x} y={alto - 10} textAnchor="middle">
              {punto.etiqueta}
            </text>
            <title>{`${punto.etiqueta}: ventas ${formatearMontoUsd(
              punto.total_pagado_acumulado,
            )} / ganancia ${formatearMontoUsd(
              punto.ganancia_empresa_acumulada,
            )}`}</title>
          </g>
        ))}
      </svg>
    </div>
  );
}

function TarjetaResumen({
  titulo,
  valor,
  detalle,
  icono,
}: {
  titulo: string;
  valor: string;
  detalle: string;
  icono: ReactNode;
}) {
  return (
    <article className="tarjeta-reporte-resumen">
      <div className="tarjeta-reporte-resumen__icono">{icono}</div>
      <div>
        <span>{titulo}</span>
        <strong>{valor}</strong>
        <p>{detalle}</p>
      </div>
    </article>
  );
}

function TarjetaPropiedad({ propiedad }: { propiedad: ReporteVentaPropiedad }) {
  return (
    <article className="tarjeta-reporte-propiedad">
      <div>
        <span className="reporte-etiqueta">
          {propiedad.codigo_publico_propiedad} /{' '}
          {propiedad.tipo_operacion_contrato}
        </span>
        <h3>{propiedad.titulo_propiedad}</h3>
        <p>{propiedad.cliente}</p>
      </div>
      <div className="tarjeta-reporte-propiedad__metricas">
        <div>
          <span>Cobrado</span>
          <strong>{formatearMontoUsd(propiedad.total_pagado_propiedad)}</strong>
        </div>
        <div>
          <span>Ganancia empresa</span>
          <strong>{formatearMontoUsd(propiedad.ganancia_empresa_acumulada)}</strong>
        </div>
        <div>
          <span>Avance</span>
          <strong>{formatearPorcentaje(propiedad.porcentaje_avance_pago)}</strong>
        </div>
      </div>
      <div className="tarjeta-reporte-propiedad__barra">
        <span style={{ width: `${propiedad.porcentaje_avance_pago}%` }} />
      </div>
      <dl className="tarjeta-reporte-propiedad__detalle">
        <div>
          <dt>Captador</dt>
          <dd>{propiedad.captador}</dd>
        </div>
        <div>
          <dt>Colocador</dt>
          <dd>{propiedad.colocador}</dd>
        </div>
        <div>
          <dt>Pagos</dt>
          <dd>{propiedad.pagos_realizados}</dd>
        </div>
        <div>
          <dt>Ultimo pago</dt>
          <dd>{formatearFechaSimpleZonaHoraria(propiedad.ultima_fecha_pago)}</dd>
        </div>
      </dl>
    </article>
  );
}

export default function ReportesPage() {
  const [reporte, setReporte] = useState<ReporteVentas | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function cargarReporte() {
    setCargando(true);
    setError(null);

    try {
      const datos = await obtenerReporteVentas();
      setReporte(datos);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo cargar el reporte de ventas',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargarReporte();
  }, []);

  const textoBusqueda = normalizarTexto(busqueda.trim());
  const reportesFiltrados = useMemo(() => {
    if (!textoBusqueda) {
      return reportesDisponibles;
    }

    return reportesDisponibles.filter((item) =>
      normalizarTexto(`${item.titulo} ${item.descripcion}`).includes(
        textoBusqueda,
      ),
    );
  }, [textoBusqueda]);
  const propiedadesFiltradas = useMemo(() => {
    const propiedades = reporte?.propiedades ?? [];

    if (!textoBusqueda) {
      return propiedades;
    }

    return propiedades.filter((propiedad) =>
      normalizarTexto(
        [
          propiedad.codigo_publico_propiedad,
          propiedad.codigo_catastral_propiedad ?? '',
          propiedad.titulo_propiedad,
          propiedad.cliente,
          propiedad.captador,
          propiedad.colocador,
          propiedad.tipo_operacion_contrato,
        ].join(' '),
      ).includes(textoBusqueda),
    );
  }, [reporte, textoBusqueda]);

  return (
    <ContenedorPagina
      titulo="Reportes"
      descripcion="Analisis de ventas cobradas, ganancias y propiedades en proceso de pago."
      acciones={
        <Boton
          variante="secundario"
          icono={<RefreshCcw size={17} />}
          onClick={() => void cargarReporte()}
          type="button"
          cargando={cargando}
        >
          Actualizar
        </Boton>
      }
    >
      <section className="buscador-reportes">
        <div>
          <span className="reporte-etiqueta">Buscador de reportes</span>
          <h3>Encuentra reportes o propiedades</h3>
        </div>
        <label className="buscador-reportes__campo">
          <Search size={18} />
          <input
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            placeholder="Buscar por reporte, propiedad, asesor, cliente u operacion"
          />
        </label>
      </section>

      {error ? <MensajeError mensaje={error} /> : null}
      {cargando ? (
        <SpinnerCarga texto="Cargando reportes de ventas" />
      ) : reporte ? (
        <>
          <section className="grid-reportes-resumen">
            <TarjetaResumen
              titulo="Ventas cobradas"
              valor={formatearMontoUsd(reporte.resumen.total_pagado)}
              detalle={`${reporte.resumen.pagos_pagados} pagos registrados como pagados`}
              icono={<DollarSign size={24} />}
            />
            <TarjetaResumen
              titulo="Ganancia empresa"
              valor={formatearMontoUsd(reporte.resumen.ganancia_empresa_total)}
              detalle="Calculada sobre los porcentajes de cada propiedad"
              icono={<TrendingUp size={24} />}
            />
            <TarjetaResumen
              titulo="Comisiones asesores"
              valor={formatearMontoUsd(
                reporte.resumen.comision_captacion_total +
                  reporte.resumen.comision_colocacion_total,
              )}
              detalle="Suma de captacion y colocacion acumulada"
              icono={<UsersRound size={24} />}
            />
            <TarjetaResumen
              titulo="Propiedades en pago"
              valor={String(reporte.resumen.propiedades_en_pago)}
              detalle={`${reporte.resumen.contratos_en_pago} contratos con pagos cobrados`}
              icono={<Building2 size={24} />}
            />
          </section>

          <section className="grid-reportes-tipos">
            {reportesFiltrados.map((item) => (
              <article className="tarjeta-tipo-reporte" key={item.titulo}>
                <span className="reporte-etiqueta">Reporte disponible</span>
                <h3>{item.titulo}</h3>
                <p>{item.descripcion}</p>
              </article>
            ))}
          </section>

          <section className="panel-reportes">
            <div className="panel-reportes__cabecera">
              <div>
                <span className="reporte-etiqueta">Ventas en el tiempo</span>
                <h3>Acumulado mensual de cobros</h3>
              </div>
              <span>
                Actualizado:{' '}
                {formatearFechaHoraZonaHoraria(reporte.generado_en)}
              </span>
            </div>
            <GraficoAcumulado puntos={reporte.serie_mensual} />
          </section>

          <section className="panel-reportes">
            <div className="panel-reportes__cabecera">
              <div>
                <span className="reporte-etiqueta">Detalle por propiedad</span>
                <h3>Propiedades que ya tienen pagos cobrados</h3>
              </div>
              <span>{propiedadesFiltradas.length} resultado(s)</span>
            </div>
            {propiedadesFiltradas.length ? (
              <div className="lista-reportes-propiedades">
                {propiedadesFiltradas.map((propiedad) => (
                  <TarjetaPropiedad
                    key={`${propiedad.id_propiedad}-${propiedad.id_contrato_operacion}`}
                    propiedad={propiedad}
                  />
                ))}
              </div>
            ) : (
              <div className="reportes-vacio">
                No hay propiedades con pagos cobrados que coincidan con la
                busqueda.
              </div>
            )}
          </section>
        </>
      ) : null}
    </ContenedorPagina>
  );
}
