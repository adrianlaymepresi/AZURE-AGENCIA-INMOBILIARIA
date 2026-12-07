'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  MapPinned,
  Pencil,
  Plus,
  Search,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { CheckboxCampo } from '@/src/components/comunes/CheckboxCampo';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { TextareaCampo } from '@/src/components/comunes/TextareaCampo';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { SelectorDireccionModal } from '@/src/components/seleccion/SelectorDireccionModal';
import { SelectorPropiedadBaseModal } from '@/src/components/seleccion/SelectorPropiedadBaseModal';
import { SelectorPropietarioModal } from '@/src/components/seleccion/SelectorPropietarioModal';
import { SelectorUsuarioModal } from '@/src/components/seleccion/SelectorUsuarioModal';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  CARACTERISTICAS_BOOLEANAS_PROPIEDAD,
  ESTADOS_CONSTRUCCION_PROPIEDAD,
  PATRON_CODIGO_CATASTRAL,
  PATRON_UNIDAD_PROPIEDAD,
  TIPOS_OPERACION_PROPIEDAD,
} from '@/src/lib/constants/propiedades';
import { obtenerFechaActualZonaHoraria } from '@/src/lib/utils/fechas';
import {
  normalizarDecimalNoNegativo,
  normalizarEntero,
} from '@/src/lib/utils/formularios';
import {
  construirResumenDireccion,
  construirResumenPropietario,
  construirResumenUsuario,
  formatearEstadoPropiedad,
  normalizarCodigoCatastral,
  normalizarDescripcionPropiedad,
  normalizarNumeroPropiedad,
  normalizarTextoUnidad,
  normalizarTituloPropiedad,
} from '@/src/lib/utils/propiedades';
import { ApiError } from '@/src/types/api.types';
import { DireccionReferenciaMapa } from '@/src/types/direcciones.types';
import { Propietario } from '@/src/types/propietarios.types';
import {
  ActualizarDetallePropiedadPayload,
  ActualizarPropiedadPayload,
  CrearDetallePropiedadPayload,
  CrearPropiedadPayload,
  DetallePropiedad,
  DireccionPropiedad,
  EstadoPropiedad,
  Propiedad,
  PropietarioPropiedad,
  TipoOperacionPropiedad,
  UsuarioPropiedad,
} from '@/src/types/propiedades.types';
import { Usuario } from '@/src/types/usuarios.types';

type PasoFormularioPropiedad = 'principal' | 'detalle';

interface FormularioPrincipalPropiedad {
  codigo_publico_propiedad: string;
  codigo_catastral_propiedad: string;
  titulo_propiedad: string;
  descripcion_propiedad: string;
  precio_publicado_propiedad: string;
  superficie_propiedad: string;
  tipo_operacion_propiedad: TipoOperacionPropiedad;
  estado_propiedad: EstadoPropiedad;
  fecha_captacion_propiedad: string;
  fecha_publicacion_propiedad: string;
  porcentaje_captacion_propiedad: string;
  porcentaje_colocacion_propiedad: string;
  porcentaje_ganancia_empresa_propiedad: string;
}

interface FormularioDetallePropiedad {
  num_dormitorios: string;
  num_banos: string;
  num_ambientes: string;
  num_pisos: string;
  piso_propiedad: string;
  numero_unidad_propiedad: string;
  capacidad_estacionamiento: string;
  superficie_construida: string;
  antiguedad_anios: string;
  estado_construccion: string;
  tiene_jardin: boolean;
  tiene_piscina: boolean;
  tiene_garaje: boolean;
  tiene_garaje_techado: boolean;
  tiene_ascensor: boolean;
  tiene_balcon: boolean;
  tiene_terraza: boolean;
  tiene_sala_estar: boolean;
  tiene_cocina_equipada: boolean;
  tiene_lavanderia: boolean;
  tiene_deposito: boolean;
  tiene_escritorio: boolean;
  tiene_parrillero: boolean;
  tiene_gas_domiciliario: boolean;
  tiene_agua_domiciliaria: boolean;
  tiene_electricidad_domiciliaria: boolean;
  tiene_internet: boolean;
  tiene_amoblado: boolean;
  acepta_mascotas: boolean;
}

interface DireccionAsignada {
  id_direccion: string;
  departamento_direccion: string | null;
  ciudad_direccion: string;
  zona_direccion: string | null;
  calle_direccion: string;
  latitud_direccion: number | null;
  longitud_direccion: number | null;
}

interface PropietarioAsignado {
  id_propietario: string;
  ci_propietario: string;
  nombres_completo_propietario: string;
  apellidos_completo_propietario: string;
  telefono_propietario: string | null;
  correo_electronico_propietario: string | null;
}

interface UsuarioAsignado {
  id_usuario: string;
  nombre_usuario: string;
  empleado?: Usuario['empleado'] | UsuarioPropiedad['empleado'];
  rol?: Usuario['rol'] | UsuarioPropiedad['rol'];
}

interface FormularioPropiedadProps {
  propiedadEdicion?: Propiedad | null;
  alCrear: (datos: CrearPropiedadPayload) => Promise<Propiedad>;
  alActualizar: (
    idPropiedad: string,
    datos: ActualizarPropiedadPayload,
  ) => Promise<Propiedad>;
  alCrearDetalle: (
    idPropiedad: string,
    datos: CrearDetallePropiedadPayload,
  ) => Promise<Propiedad>;
  alActualizarDetalle: (
    idPropiedad: string,
    datos: ActualizarDetallePropiedadPayload,
  ) => Promise<Propiedad>;
  alCancelarEdicion: () => void;
}

const FECHA_MINIMA = '1900-01-01';
const PORCENTAJE_CAPTACION_SUGERIDO = '5';
const PORCENTAJE_COLOCACION_SUGERIDO = '5';
const PORCENTAJE_EMPRESA_SUGERIDO = '20';

function obtenerFechaMaxima() {
  return obtenerFechaActualZonaHoraria();
}

function mapearDireccionSeleccionada(
  direccion?: DireccionPropiedad | DireccionReferenciaMapa | null,
): DireccionAsignada | null {
  if (!direccion) {
    return null;
  }

  return {
    id_direccion: direccion.id_direccion,
    departamento_direccion:
      'departamento_direccion' in direccion
        ? (direccion.departamento_direccion ?? null)
        : null,
    ciudad_direccion: direccion.ciudad_direccion,
    zona_direccion:
      'zona_direccion' in direccion ? (direccion.zona_direccion ?? null) : null,
    calle_direccion: direccion.calle_direccion,
    latitud_direccion: direccion.latitud_direccion ?? null,
    longitud_direccion: direccion.longitud_direccion ?? null,
  };
}

function mapearPropietarioSeleccionado(
  propietario?: Propietario | PropietarioPropiedad | null,
): PropietarioAsignado | null {
  if (!propietario) {
    return null;
  }

  return {
    id_propietario: propietario.id_propietario,
    ci_propietario: propietario.ci_propietario,
    nombres_completo_propietario: propietario.nombres_completo_propietario,
    apellidos_completo_propietario: propietario.apellidos_completo_propietario,
    telefono_propietario: propietario.telefono_propietario ?? null,
    correo_electronico_propietario:
      propietario.correo_electronico_propietario ?? null,
  };
}

function mapearUsuarioSeleccionado(
  usuario?: Usuario | UsuarioPropiedad | null,
): UsuarioAsignado | null {
  if (!usuario) {
    return null;
  }

  return {
    id_usuario: usuario.id_usuario,
    nombre_usuario: usuario.nombre_usuario,
    empleado: usuario.empleado ?? null,
    rol: usuario.rol ?? null,
  };
}

function obtenerInicialPrincipal(
  propiedad?: Propiedad | null,
): FormularioPrincipalPropiedad {
  return {
    codigo_publico_propiedad: propiedad?.codigo_publico_propiedad ?? '',
    codigo_catastral_propiedad: propiedad?.codigo_catastral_propiedad ?? '',
    titulo_propiedad: propiedad?.titulo_propiedad ?? '',
    descripcion_propiedad: propiedad?.descripcion_propiedad ?? '',
    precio_publicado_propiedad:
      propiedad?.precio_publicado_propiedad !== undefined
        ? String(propiedad.precio_publicado_propiedad)
        : '',
    superficie_propiedad:
      propiedad?.superficie_propiedad !== null &&
      propiedad?.superficie_propiedad !== undefined
        ? String(propiedad.superficie_propiedad)
        : '',
    tipo_operacion_propiedad:
      propiedad?.tipo_operacion_propiedad ?? 'venta',
    estado_propiedad: propiedad?.estado_propiedad ?? 'disponible',
    fecha_captacion_propiedad: propiedad?.fecha_captacion_propiedad ?? '',
    fecha_publicacion_propiedad: propiedad?.fecha_publicacion_propiedad ?? '',
    porcentaje_captacion_propiedad:
      propiedad?.porcentaje_captacion_propiedad !== undefined
        ? String(propiedad.porcentaje_captacion_propiedad)
        : PORCENTAJE_CAPTACION_SUGERIDO,
    porcentaje_colocacion_propiedad:
      propiedad?.porcentaje_colocacion_propiedad !== undefined
        ? String(propiedad.porcentaje_colocacion_propiedad)
        : PORCENTAJE_COLOCACION_SUGERIDO,
    porcentaje_ganancia_empresa_propiedad:
      propiedad?.porcentaje_ganancia_empresa_propiedad !== undefined
        ? String(propiedad.porcentaje_ganancia_empresa_propiedad)
        : PORCENTAJE_EMPRESA_SUGERIDO,
  };
}

function obtenerInicialDetalle(
  detalle?: DetallePropiedad | null,
): FormularioDetallePropiedad {
  return {
    num_dormitorios: String(detalle?.num_dormitorios ?? 0),
    num_banos: String(detalle?.num_banos ?? 0),
    num_ambientes: String(detalle?.num_ambientes ?? 0),
    num_pisos:
      detalle?.num_pisos !== null && detalle?.num_pisos !== undefined
        ? String(detalle.num_pisos)
        : '',
    piso_propiedad: detalle?.piso_propiedad ?? '',
    numero_unidad_propiedad: detalle?.numero_unidad_propiedad ?? '',
    capacidad_estacionamiento: String(detalle?.capacidad_estacionamiento ?? 0),
    superficie_construida:
      detalle?.superficie_construida !== null &&
      detalle?.superficie_construida !== undefined
        ? String(detalle.superficie_construida)
        : '',
    antiguedad_anios:
      detalle?.antiguedad_anios !== null &&
      detalle?.antiguedad_anios !== undefined
        ? String(detalle.antiguedad_anios)
        : '',
    estado_construccion: detalle?.estado_construccion ?? '',
    tiene_jardin: detalle?.tiene_jardin ?? false,
    tiene_piscina: detalle?.tiene_piscina ?? false,
    tiene_garaje: detalle?.tiene_garaje ?? false,
    tiene_garaje_techado: detalle?.tiene_garaje_techado ?? false,
    tiene_ascensor: detalle?.tiene_ascensor ?? false,
    tiene_balcon: detalle?.tiene_balcon ?? false,
    tiene_terraza: detalle?.tiene_terraza ?? false,
    tiene_sala_estar: detalle?.tiene_sala_estar ?? false,
    tiene_cocina_equipada: detalle?.tiene_cocina_equipada ?? false,
    tiene_lavanderia: detalle?.tiene_lavanderia ?? false,
    tiene_deposito: detalle?.tiene_deposito ?? false,
    tiene_escritorio: detalle?.tiene_escritorio ?? false,
    tiene_parrillero: detalle?.tiene_parrillero ?? false,
    tiene_gas_domiciliario: detalle?.tiene_gas_domiciliario ?? false,
    tiene_agua_domiciliaria: detalle?.tiene_agua_domiciliaria ?? false,
    tiene_electricidad_domiciliaria:
      detalle?.tiene_electricidad_domiciliaria ?? false,
    tiene_internet: detalle?.tiene_internet ?? false,
    tiene_amoblado: detalle?.tiene_amoblado ?? false,
    acepta_mascotas: detalle?.acepta_mascotas ?? false,
  };
}

export function FormularioPropiedad({
  propiedadEdicion,
  alCrear,
  alActualizar,
  alCrearDetalle,
  alActualizarDetalle,
  alCancelarEdicion,
}: FormularioPropiedadProps) {
  const [paso, setPaso] = useState<PasoFormularioPropiedad>('principal');
  const [propiedadGuardada, setPropiedadGuardada] = useState<Propiedad | null>(
    propiedadEdicion ?? null,
  );
  const [formularioPrincipal, setFormularioPrincipal] = useState(
    obtenerInicialPrincipal(propiedadEdicion),
  );
  const [formularioDetalle, setFormularioDetalle] = useState(
    obtenerInicialDetalle(propiedadEdicion?.detallepropiedad),
  );
  const [direccionSeleccionada, setDireccionSeleccionada] =
    useState<DireccionAsignada | null>(
      mapearDireccionSeleccionada(propiedadEdicion?.direccion),
    );
  const [propietarioSeleccionado, setPropietarioSeleccionado] =
    useState<PropietarioAsignado | null>(
      mapearPropietarioSeleccionado(propiedadEdicion?.propietario),
    );
  const [captadorSeleccionado, setCaptadorSeleccionado] =
    useState<UsuarioAsignado | null>(
      mapearUsuarioSeleccionado(propiedadEdicion?.captador),
    );
  const [colocadorSeleccionado, setColocadorSeleccionado] =
    useState<UsuarioAsignado | null>(
      mapearUsuarioSeleccionado(propiedadEdicion?.colocador),
    );
  const [selectorDireccionAbierto, setSelectorDireccionAbierto] =
    useState(false);
  const [selectorPropietarioAbierto, setSelectorPropietarioAbierto] =
    useState(false);
  const [selectorCaptadorAbierto, setSelectorCaptadorAbierto] = useState(false);
  const [selectorColocadorAbierto, setSelectorColocadorAbierto] =
    useState(false);
  const [selectorBaseAbierto, setSelectorBaseAbierto] = useState(false);
  const [enviandoPrincipal, setEnviandoPrincipal] = useState(false);
  const [enviandoDetalle, setEnviandoDetalle] = useState(false);
  const [confirmacionCambioOperacionAbierta, setConfirmacionCambioOperacionAbierta] =
    useState(false);
  const [datosPendientesCambioOperacion, setDatosPendientesCambioOperacion] =
    useState<ActualizarPropiedadPayload | null>(null);
  const estaEditando = Boolean(propiedadEdicion);
  const tieneDetalleGuardado = Boolean(propiedadGuardada?.detallepropiedad);
  const erroresLocales = useErroresFormulario();

  const resumenDireccion = useMemo(
    () =>
      construirResumenDireccion(
        direccionSeleccionada
          ? {
              ...direccionSeleccionada,
              departamento_direccion:
                direccionSeleccionada.departamento_direccion,
            }
          : null,
      ),
    [direccionSeleccionada],
  );
  const resumenPropietario = useMemo(
    () =>
      construirResumenPropietario(
        propietarioSeleccionado
          ? {
              ...propietarioSeleccionado,
              telefono_propietario: propietarioSeleccionado.telefono_propietario,
              correo_electronico_propietario:
                propietarioSeleccionado.correo_electronico_propietario,
            }
          : null,
      ),
    [propietarioSeleccionado],
  );
  const resumenCaptador = useMemo(
    () => construirResumenUsuario(captadorSeleccionado ?? null),
    [captadorSeleccionado],
  );
  const resumenColocador = useMemo(
    () => construirResumenUsuario(colocadorSeleccionado ?? null),
    [colocadorSeleccionado],
  );

  function aplicarPropiedadBase(propiedadBase: Propiedad) {
    setFormularioPrincipal({
      codigo_publico_propiedad: propiedadGuardada?.codigo_publico_propiedad ?? '',
      codigo_catastral_propiedad:
        propiedadBase.codigo_catastral_propiedad ?? '',
      titulo_propiedad: propiedadBase.titulo_propiedad,
      descripcion_propiedad: propiedadBase.descripcion_propiedad ?? '',
      precio_publicado_propiedad: String(
        propiedadBase.precio_publicado_propiedad,
      ),
      superficie_propiedad:
        propiedadBase.superficie_propiedad !== null
          ? String(propiedadBase.superficie_propiedad)
          : '',
      tipo_operacion_propiedad:
        propiedadBase.tipo_operacion_propiedad ?? 'venta',
      estado_propiedad: propiedadGuardada
        ? formularioPrincipal.estado_propiedad
        : 'disponible',
      fecha_captacion_propiedad:
        propiedadBase.fecha_captacion_propiedad ?? '',
      fecha_publicacion_propiedad:
        propiedadGuardada?.fecha_publicacion_propiedad ?? '',
      porcentaje_captacion_propiedad: String(
        propiedadBase.porcentaje_captacion_propiedad ?? 5,
      ),
      porcentaje_colocacion_propiedad: String(
        propiedadBase.porcentaje_colocacion_propiedad ?? 5,
      ),
      porcentaje_ganancia_empresa_propiedad: String(
        propiedadBase.porcentaje_ganancia_empresa_propiedad ?? 20,
      ),
    });
    setDireccionSeleccionada(mapearDireccionSeleccionada(propiedadBase.direccion));
    setPropietarioSeleccionado(
      mapearPropietarioSeleccionado(propiedadBase.propietario),
    );
    setCaptadorSeleccionado(mapearUsuarioSeleccionado(propiedadBase.captador));
    setColocadorSeleccionado(mapearUsuarioSeleccionado(propiedadBase.colocador));
    setFormularioDetalle(obtenerInicialDetalle(propiedadBase.detallepropiedad));
    setSelectorBaseAbierto(false);
  }

  function sincronizarConPropiedad(propiedad: Propiedad) {
    setPropiedadGuardada(propiedad);
    setFormularioPrincipal(obtenerInicialPrincipal(propiedad));
    setDireccionSeleccionada(mapearDireccionSeleccionada(propiedad.direccion));
    setPropietarioSeleccionado(
      mapearPropietarioSeleccionado(propiedad.propietario),
    );
    setCaptadorSeleccionado(mapearUsuarioSeleccionado(propiedad.captador));
    setColocadorSeleccionado(mapearUsuarioSeleccionado(propiedad.colocador));

    if (propiedad.detallepropiedad) {
      setFormularioDetalle(obtenerInicialDetalle(propiedad.detallepropiedad));
    }
  }

  function construirPayloadPrincipal():
    | CrearPropiedadPayload
    | ActualizarPropiedadPayload {
    return {
      id_direccion: direccionSeleccionada?.id_direccion ?? '',
      id_propietario: propietarioSeleccionado?.id_propietario ?? '',
      codigo_catastral_propiedad:
        formularioPrincipal.codigo_catastral_propiedad || undefined,
      titulo_propiedad: formularioPrincipal.titulo_propiedad,
      descripcion_propiedad: formularioPrincipal.descripcion_propiedad || undefined,
      precio_publicado_propiedad: Number(formularioPrincipal.precio_publicado_propiedad),
      superficie_propiedad: formularioPrincipal.superficie_propiedad
        ? Number(formularioPrincipal.superficie_propiedad)
        : undefined,
      tipo_operacion_propiedad: formularioPrincipal.tipo_operacion_propiedad,
      id_usuario_captador: captadorSeleccionado?.id_usuario || undefined,
      id_usuario_colocador: colocadorSeleccionado?.id_usuario || undefined,
      fecha_captacion_propiedad:
        formularioPrincipal.fecha_captacion_propiedad || undefined,
      porcentaje_captacion_propiedad: formularioPrincipal.porcentaje_captacion_propiedad
        ? Number(formularioPrincipal.porcentaje_captacion_propiedad)
        : 5,
      porcentaje_colocacion_propiedad:
        formularioPrincipal.porcentaje_colocacion_propiedad
          ? Number(formularioPrincipal.porcentaje_colocacion_propiedad)
          : 5,
      porcentaje_ganancia_empresa_propiedad:
        formularioPrincipal.porcentaje_ganancia_empresa_propiedad
          ? Number(formularioPrincipal.porcentaje_ganancia_empresa_propiedad)
          : 20,
    };
  }

  function mostrarErroresLocales(
    mensaje: string,
    errores: Array<{ campo: string; mensajes: string[] }>,
  ) {
    erroresLocales.mostrar(new ApiError(mensaje, 400, errores), mensaje);
  }

  function validarFormularioPrincipal() {
    const errores: Array<{ campo: string; mensajes: string[] }> = [];
    const porcentajeCaptacion = formularioPrincipal.porcentaje_captacion_propiedad
      ? Number(formularioPrincipal.porcentaje_captacion_propiedad)
      : 5;
    const porcentajeColocacion =
      formularioPrincipal.porcentaje_colocacion_propiedad
        ? Number(formularioPrincipal.porcentaje_colocacion_propiedad)
        : 5;
    const porcentajeEmpresa =
      formularioPrincipal.porcentaje_ganancia_empresa_propiedad
        ? Number(formularioPrincipal.porcentaje_ganancia_empresa_propiedad)
        : 20;
    const sumaTotal =
      porcentajeCaptacion + porcentajeColocacion + porcentajeEmpresa;
    const sumaAsesores = porcentajeCaptacion + porcentajeColocacion;

    if (!direccionSeleccionada?.id_direccion) {
      errores.push({
        campo: 'id_direccion',
        mensajes: ['Debes asignar una direccion registrada antes de guardar'],
      });
    }

    if (!propietarioSeleccionado?.id_propietario) {
      errores.push({
        campo: 'id_propietario',
        mensajes: ['Debes asignar un propietario antes de guardar'],
      });
    }

    if (sumaTotal > 49) {
      const mensaje =
        'La suma de captacion, colocacion y empresa no puede superar el 49%';
      errores.push(
        { campo: 'porcentaje_captacion_propiedad', mensajes: [mensaje] },
        { campo: 'porcentaje_colocacion_propiedad', mensajes: [mensaje] },
        {
          campo: 'porcentaje_ganancia_empresa_propiedad',
          mensajes: [mensaje],
        },
      );
    }

    if (porcentajeEmpresa <= sumaAsesores) {
      errores.push({
        campo: 'porcentaje_ganancia_empresa_propiedad',
        mensajes: [
          'El porcentaje de la empresa debe ser mayor a la suma de captacion y colocacion',
        ],
      });
    }

    return errores;
  }

  async function ejecutarActualizacionPrincipal(
    datos: ActualizarPropiedadPayload,
  ) {
    if (!propiedadGuardada?.id_propiedad) {
      return;
    }

    const actualizada = await alActualizar(propiedadGuardada.id_propiedad, datos);
    sincronizarConPropiedad(actualizada);
    setPaso('detalle');
  }

  function construirPayloadDetalle():
    | CrearDetallePropiedadPayload
    | ActualizarDetallePropiedadPayload {
    return {
      num_dormitorios: Number(formularioDetalle.num_dormitorios),
      num_banos: Number(formularioDetalle.num_banos),
      num_ambientes: Number(formularioDetalle.num_ambientes),
      num_pisos: formularioDetalle.num_pisos
        ? Number(formularioDetalle.num_pisos)
        : undefined,
      piso_propiedad: formularioDetalle.piso_propiedad || undefined,
      numero_unidad_propiedad: formularioDetalle.numero_unidad_propiedad || undefined,
      capacidad_estacionamiento: Number(
        formularioDetalle.capacidad_estacionamiento,
      ),
      superficie_construida: formularioDetalle.superficie_construida
        ? Number(formularioDetalle.superficie_construida)
        : undefined,
      antiguedad_anios: formularioDetalle.antiguedad_anios
        ? Number(formularioDetalle.antiguedad_anios)
        : undefined,
      estado_construccion:
        (formularioDetalle.estado_construccion as
          | CrearDetallePropiedadPayload['estado_construccion']
          | undefined) || undefined,
      tiene_jardin: formularioDetalle.tiene_jardin,
      tiene_piscina: formularioDetalle.tiene_piscina,
      tiene_garaje: formularioDetalle.tiene_garaje,
      tiene_garaje_techado: formularioDetalle.tiene_garaje_techado,
      tiene_ascensor: formularioDetalle.tiene_ascensor,
      tiene_balcon: formularioDetalle.tiene_balcon,
      tiene_terraza: formularioDetalle.tiene_terraza,
      tiene_sala_estar: formularioDetalle.tiene_sala_estar,
      tiene_cocina_equipada: formularioDetalle.tiene_cocina_equipada,
      tiene_lavanderia: formularioDetalle.tiene_lavanderia,
      tiene_deposito: formularioDetalle.tiene_deposito,
      tiene_escritorio: formularioDetalle.tiene_escritorio,
      tiene_parrillero: formularioDetalle.tiene_parrillero,
      tiene_gas_domiciliario: formularioDetalle.tiene_gas_domiciliario,
      tiene_agua_domiciliaria: formularioDetalle.tiene_agua_domiciliaria,
      tiene_electricidad_domiciliaria:
        formularioDetalle.tiene_electricidad_domiciliaria,
      tiene_internet: formularioDetalle.tiene_internet,
      tiene_amoblado: formularioDetalle.tiene_amoblado,
      acepta_mascotas: formularioDetalle.acepta_mascotas,
    };
  }

  async function manejarEnvioPrincipal(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    const errores = validarFormularioPrincipal();
    if (errores.length > 0) {
      mostrarErroresLocales(
        'Corrige la informacion principal de la propiedad antes de continuar',
        errores,
      );
      return;
    }

    setEnviandoPrincipal(true);

    try {
      const datos = construirPayloadPrincipal();

      if (propiedadGuardada?.id_propiedad) {
        const datosActualizacion: ActualizarPropiedadPayload = {
          ...datos,
          id_usuario_captador: captadorSeleccionado?.id_usuario ?? null,
          id_usuario_colocador: colocadorSeleccionado?.id_usuario ?? null,
        };

        if (
          datosActualizacion.tipo_operacion_propiedad &&
          datosActualizacion.tipo_operacion_propiedad !==
            propiedadGuardada.tipo_operacion_propiedad
        ) {
          setDatosPendientesCambioOperacion(datosActualizacion);
          setConfirmacionCambioOperacionAbierta(true);
          return;
        }

        await ejecutarActualizacionPrincipal(datosActualizacion);
        return;
      }

      const creada = await alCrear(datos as CrearPropiedadPayload);
      sincronizarConPropiedad(creada);
      setPaso('detalle');
    } finally {
      setEnviandoPrincipal(false);
    }
  }

  async function confirmarCambioTipoOperacion() {
    if (!datosPendientesCambioOperacion) {
      return;
    }

    setConfirmacionCambioOperacionAbierta(false);
    setEnviandoPrincipal(true);

    try {
      await ejecutarActualizacionPrincipal(datosPendientesCambioOperacion);
      setDatosPendientesCambioOperacion(null);
    } finally {
      setEnviandoPrincipal(false);
    }
  }

  async function manejarEnvioDetalle(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (!propiedadGuardada?.id_propiedad) {
      return;
    }

    setEnviandoDetalle(true);

    try {
      const datos = construirPayloadDetalle();
      const respuesta = tieneDetalleGuardado
        ? await alActualizarDetalle(
            propiedadGuardada.id_propiedad,
            datos as ActualizarDetallePropiedadPayload,
          )
        : await alCrearDetalle(
            propiedadGuardada.id_propiedad,
            datos as CrearDetallePropiedadPayload,
          );

      sincronizarConPropiedad(respuesta);
      alCancelarEdicion();
    } finally {
      setEnviandoDetalle(false);
    }
  }

  return (
    <>
      <div className="pasos-formulario">
        <button
          className={`pasos-formulario__paso ${
            paso === 'principal' ? 'pasos-formulario__paso--activo' : ''
          }`}
          type="button"
          onClick={() => setPaso('principal')}
        >
          <span>1</span>
          <strong>Propiedad principal</strong>
        </button>
        <button
          className={`pasos-formulario__paso ${
            paso === 'detalle' ? 'pasos-formulario__paso--activo' : ''
          }`}
          type="button"
          disabled={!propiedadGuardada?.id_propiedad}
          onClick={() => {
            if (propiedadGuardada?.id_propiedad) {
              setPaso('detalle');
            }
          }}
        >
          <span>2</span>
          <strong>Detalle propiedad</strong>
        </button>
      </div>

      {paso === 'principal' ? (
        <form className="formulario formulario-grid" onSubmit={manejarEnvioPrincipal}>
          <div className="formulario__bloque formulario__bloque--amplio">
            <div className="formulario__bloque-cabecera">
              <div>
                <h4>Copiar base existente</h4>
                <p>
                  Busca por codigo publico o catastral para copiar datos de una
                  propiedad similar.
                </p>
              </div>
              <span className="formulario__bloque-icono">
                <Copy size={18} aria-hidden="true" />
              </span>
            </div>
            <div className="formulario__acciones">
              <Boton
                type="button"
                variante="secundario"
                icono={<Search size={17} />}
                onClick={() => setSelectorBaseAbierto(true)}
              >
                Buscar propiedad base
              </Boton>
            </div>
          </div>

          <InputTexto
            etiqueta="Codigo publico"
            ayuda="Se genera automaticamente al guardar la propiedad principal."
            value={
              formularioPrincipal.codigo_publico_propiedad || 'Se generara al crear'
            }
            readOnly
          />
          <InputTexto
            etiqueta="Codigo catastral"
            ayuda="Opcional. Codigo manual para impuestos. Puede repetirse en propiedades del mismo edificio."
            value={formularioPrincipal.codigo_catastral_propiedad}
            minLength={3}
            maxLength={50}
            pattern={PATRON_CODIGO_CATASTRAL}
            placeholder="CAT-001-ABC"
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                codigo_catastral_propiedad: normalizarCodigoCatastral(
                  evento.target.value,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Titulo"
            ayuda="Obligatorio. Ejemplo: Departamento amoblado en Sopocachi"
            value={formularioPrincipal.titulo_propiedad}
            minLength={5}
            maxLength={160}
            placeholder="Departamento amoblado en Sopocachi"
            required
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                titulo_propiedad: normalizarTituloPropiedad(evento.target.value),
              }))
            }
          />
          <TextareaCampo
            etiqueta="Descripcion"
            ayuda="Opcional. Resume la propiedad y sus puntos mas importantes."
            value={formularioPrincipal.descripcion_propiedad}
            maxLength={1000}
            rows={4}
            placeholder="Vista abierta, buena iluminacion y acceso inmediato al transporte."
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                descripcion_propiedad: normalizarDescripcionPropiedad(
                  evento.target.value,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Precio publicado"
            ayuda="Obligatorio. Solo numeros y un decimal opcional."
            value={formularioPrincipal.precio_publicado_propiedad}
            placeholder="350000.00"
            inputMode="decimal"
            required
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                precio_publicado_propiedad: normalizarNumeroPropiedad(
                  evento.target.value,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Superficie del terreno"
            ayuda="Opcional. Ejemplo: 120.50"
            value={formularioPrincipal.superficie_propiedad}
            placeholder="120.50"
            inputMode="decimal"
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                superficie_propiedad: normalizarNumeroPropiedad(
                  evento.target.value,
                ),
              }))
            }
          />
          <SelectCampo
            etiqueta="Tipo de operacion"
            ayuda={
              estaEditando
                ? 'Obligatorio. Si lo cambias, el sistema regenerara el codigo publico y el codigo anterior ya no se reutilizara.'
                : 'Obligatorio. Define el codigo publico interno.'
            }
            value={formularioPrincipal.tipo_operacion_propiedad}
            required
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                tipo_operacion_propiedad:
                  evento.target.value as TipoOperacionPropiedad,
              }))
            }
          >
            {TIPOS_OPERACION_PROPIEDAD.map((tipo) => (
              <option key={tipo.valor} value={tipo.valor}>
                {tipo.etiqueta}
              </option>
            ))}
          </SelectCampo>
          <InputTexto
            etiqueta="Estado de la propiedad"
            ayuda={
              estaEditando
                ? 'Informativo. El estado actual se muestra aqui y se actualiza segun el flujo operativo del sistema.'
                : 'Se crea automaticamente como disponible.'
            }
            value={
              estaEditando
                ? formatearEstadoPropiedad(formularioPrincipal.estado_propiedad)
                : 'Disponible'
            }
            readOnly
          />
          <InputTexto
            etiqueta="Fecha de captacion"
            ayuda="Opcional. Debe estar entre 1900 y hoy."
            type="date"
            value={formularioPrincipal.fecha_captacion_propiedad}
            min={FECHA_MINIMA}
            max={obtenerFechaMaxima()}
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                fecha_captacion_propiedad: evento.target.value,
              }))
            }
          />
          <InputTexto
            etiqueta="Fecha de publicacion"
            ayuda={
              estaEditando
                ? 'Informativo. Es la fecha en la que se registro la propiedad y no se puede modificar.'
                : 'Se asignara automaticamente cuando registres la propiedad principal.'
            }
            value={
              formularioPrincipal.fecha_publicacion_propiedad ||
              'Se asignara al registrar'
            }
            readOnly
          />
          <InputTexto
            etiqueta="Porcentaje captacion"
            ayuda="Obligatorio. Sugerido: 5. La suma de los tres porcentajes no debe superar el 49%."
            value={formularioPrincipal.porcentaje_captacion_propiedad}
            placeholder={PORCENTAJE_CAPTACION_SUGERIDO}
            inputMode="decimal"
            required
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                porcentaje_captacion_propiedad: normalizarDecimalNoNegativo(
                  evento.target.value,
                  3,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Porcentaje colocacion"
            ayuda="Obligatorio. Sugerido: 5. La empresa debe quedar por encima de la suma de captacion y colocacion."
            value={formularioPrincipal.porcentaje_colocacion_propiedad}
            placeholder={PORCENTAJE_COLOCACION_SUGERIDO}
            inputMode="decimal"
            required
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                porcentaje_colocacion_propiedad: normalizarDecimalNoNegativo(
                  evento.target.value,
                  3,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Porcentaje ganancia empresa"
            ayuda="Obligatorio. Sugerido: 20. Debe ser mayor a la suma de captacion y colocacion."
            value={formularioPrincipal.porcentaje_ganancia_empresa_propiedad}
            placeholder={PORCENTAJE_EMPRESA_SUGERIDO}
            inputMode="decimal"
            required
            onChange={(evento) =>
              setFormularioPrincipal((actual) => ({
                ...actual,
                porcentaje_ganancia_empresa_propiedad:
                  normalizarDecimalNoNegativo(evento.target.value, 3),
              }))
            }
          />
          <InputTexto
            etiqueta="Fecha de cierre"
            ayuda="Se asignara cuando finalice el contrato con la propiedad."
            value="Bloqueada hasta el cierre"
            readOnly
          />

          <div className="formulario__bloque formulario__bloque--amplio">
            <div className="formulario__bloque-cabecera">
              <div>
                <h4>Relaciones obligatorias</h4>
                <p>
                  Asigna primero la direccion registrada y luego el propietario
                  responsable.
                </p>
              </div>
              <span className="formulario__bloque-icono">
                <MapPinned size={18} aria-hidden="true" />
              </span>
            </div>
            <InputTexto
              etiqueta="Direccion asignada"
              ayuda="Obligatorio. Se selecciona desde el mapa de direcciones registradas."
              value={resumenDireccion}
              readOnly
              required
            />
            <div className="formulario__acciones">
              <Boton
                type="button"
                variante="secundario"
                icono={<MapPinned size={17} />}
                onClick={() => setSelectorDireccionAbierto(true)}
              >
                {direccionSeleccionada ? 'Cambiar direccion' : 'Asignar direccion'}
              </Boton>
            </div>
            <InputTexto
              etiqueta="Propietario asignado"
              ayuda="Obligatorio. Busca por carnet o nombre para evitar errores de asignacion."
              value={resumenPropietario}
              readOnly
              required
            />
            <div className="formulario__acciones">
              <Boton
                type="button"
                variante="secundario"
                icono={<UserRound size={17} />}
                onClick={() => setSelectorPropietarioAbierto(true)}
              >
                {propietarioSeleccionado
                  ? 'Cambiar propietario'
                  : 'Asignar propietario'}
              </Boton>
            </div>
          </div>

          <div className="formulario__bloque formulario__bloque--amplio">
            <div className="formulario__bloque-cabecera">
              <div>
                <h4>Usuarios responsables</h4>
                <p>
                  Estos campos son opcionales y solo admiten usuarios con rol
                  asesor o asesora para captacion y colocacion dentro del equipo.
                </p>
              </div>
              <span className="formulario__bloque-icono">
                <Users size={18} aria-hidden="true" />
              </span>
            </div>
            <InputTexto
              etiqueta="Usuario captador"
              ayuda="Opcional. Solo puedes asignar usuarios con rol asesor o asesora."
              value={resumenCaptador}
              readOnly
            />
            <div className="formulario__acciones">
              <Boton
                type="button"
                variante="secundario"
                icono={<Users size={17} />}
                onClick={() => setSelectorCaptadorAbierto(true)}
              >
                {captadorSeleccionado ? 'Cambiar captador' : 'Asignar captador'}
              </Boton>
              {captadorSeleccionado ? (
                <Boton
                  type="button"
                  variante="fantasma"
                  icono={<X size={17} />}
                  onClick={() => setCaptadorSeleccionado(null)}
                >
                  Quitar captador
                </Boton>
              ) : null}
            </div>
            <InputTexto
              etiqueta="Usuario colocador"
              ayuda="Opcional. Solo puedes asignar usuarios con rol asesor o asesora."
              value={resumenColocador}
              readOnly
            />
            <div className="formulario__acciones">
              <Boton
                type="button"
                variante="secundario"
                icono={<Users size={17} />}
                onClick={() => setSelectorColocadorAbierto(true)}
              >
                {colocadorSeleccionado
                  ? 'Cambiar colocador'
                  : 'Asignar colocador'}
              </Boton>
              {colocadorSeleccionado ? (
                <Boton
                  type="button"
                  variante="fantasma"
                  icono={<X size={17} />}
                  onClick={() => setColocadorSeleccionado(null)}
                >
                  Quitar colocador
                </Boton>
              ) : null}
            </div>
          </div>

          <div className="formulario__acciones">
            <Boton
              type="submit"
              icono={estaEditando ? <Pencil size={18} /> : <Plus size={18} />}
              cargando={enviandoPrincipal}
            >
              {estaEditando
                ? 'Guardar propiedad y seguir'
                : 'Crear propiedad y seguir'}
            </Boton>
            <Boton
              variante="fantasma"
              type="button"
              icono={<X size={18} />}
              onClick={alCancelarEdicion}
            >
              Cancelar
            </Boton>
          </div>
        </form>
      ) : (
        <form className="formulario formulario-grid" onSubmit={manejarEnvioDetalle}>
          <div className="formulario__bloque formulario__bloque--amplio">
            <div className="formulario__bloque-cabecera">
              <div>
                <h4>Detalle de la propiedad</h4>
                <p>
                  Ya tienes el registro principal guardado. Ahora completa la
                  informacion fisica y las caracteristicas.
                </p>
              </div>
              <span className="formulario__bloque-icono">
                <Check size={18} aria-hidden="true" />
              </span>
            </div>
            <InputTexto
              etiqueta="Codigo publico actual"
              ayuda="Informativo. Este identificador ya fue generado por el sistema."
              value={propiedadGuardada?.codigo_publico_propiedad ?? 'Pendiente'}
              readOnly
            />
          </div>

          <InputTexto
            etiqueta="Numero de dormitorios"
            ayuda="Obligatorio. Enteros entre 0 y 100000."
            value={formularioDetalle.num_dormitorios}
            placeholder="2"
            inputMode="numeric"
            required
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                num_dormitorios: normalizarEntero(evento.target.value),
              }))
            }
          />
          <InputTexto
            etiqueta="Numero de banos"
            ayuda="Obligatorio. Enteros entre 0 y 100000."
            value={formularioDetalle.num_banos}
            placeholder="1"
            inputMode="numeric"
            required
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                num_banos: normalizarEntero(evento.target.value),
              }))
            }
          />
          <InputTexto
            etiqueta="Numero de ambientes"
            ayuda="Obligatorio. Debe ser igual o mayor al numero de dormitorios."
            value={formularioDetalle.num_ambientes}
            placeholder="4"
            inputMode="numeric"
            required
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                num_ambientes: normalizarEntero(evento.target.value),
              }))
            }
          />
          <InputTexto
            etiqueta="Numero de pisos"
            ayuda="Opcional. 0 significa planta baja."
            value={formularioDetalle.num_pisos}
            placeholder="0"
            inputMode="numeric"
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                num_pisos: normalizarEntero(evento.target.value),
              }))
            }
          />
          <InputTexto
            etiqueta="Piso o ubicacion interna"
            ayuda="Opcional. Ejemplo: PB FONDO o PISO 3."
            value={formularioDetalle.piso_propiedad}
            minLength={1}
            maxLength={30}
            pattern={PATRON_UNIDAD_PROPIEDAD}
            placeholder="PISO 3"
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                piso_propiedad: normalizarTextoUnidad(evento.target.value),
              }))
            }
          />
          <InputTexto
            etiqueta="Numero de unidad"
            ayuda="Opcional. Ejemplo: 300B o DEP-2."
            value={formularioDetalle.numero_unidad_propiedad}
            minLength={1}
            maxLength={30}
            pattern={PATRON_UNIDAD_PROPIEDAD}
            placeholder="300B"
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                numero_unidad_propiedad: normalizarTextoUnidad(
                  evento.target.value,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Capacidad de estacionamiento"
            ayuda="Obligatorio. Enteros entre 0 y 100000."
            value={formularioDetalle.capacidad_estacionamiento}
            placeholder="1"
            inputMode="numeric"
            required
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                capacidad_estacionamiento: normalizarEntero(
                  evento.target.value,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Superficie construida"
            ayuda="Opcional. Ejemplo: 85.75"
            value={formularioDetalle.superficie_construida}
            placeholder="85.75"
            inputMode="decimal"
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                superficie_construida: normalizarNumeroPropiedad(
                  evento.target.value,
                ),
              }))
            }
          />
          <InputTexto
            etiqueta="Antiguedad en anios"
            ayuda="Opcional. Enteros entre 0 y 100000."
            value={formularioDetalle.antiguedad_anios}
            placeholder="10"
            inputMode="numeric"
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                antiguedad_anios: normalizarEntero(evento.target.value),
              }))
            }
          />
          <SelectCampo
            etiqueta="Estado de construccion"
            ayuda="Opcional. Selecciona el estado actual de la construccion."
            value={formularioDetalle.estado_construccion}
            onChange={(evento) =>
              setFormularioDetalle((actual) => ({
                ...actual,
                estado_construccion: evento.target.value,
              }))
            }
          >
            <option value="">Selecciona un estado</option>
            {ESTADOS_CONSTRUCCION_PROPIEDAD.map((estado) => (
              <option key={estado.valor} value={estado.valor}>
                {estado.etiqueta}
              </option>
            ))}
          </SelectCampo>

          <div className="formulario__bloque formulario__bloque--amplio">
            <div className="formulario__bloque-cabecera">
              <div>
                <h4>Caracteristicas y servicios</h4>
                <p>
                  Marca solo lo que la propiedad realmente tiene disponible.
                </p>
              </div>
              <span className="formulario__bloque-icono">
                <Check size={18} aria-hidden="true" />
              </span>
            </div>
            <div className="checkbox-grid">
              {CARACTERISTICAS_BOOLEANAS_PROPIEDAD.map((caracteristica) => (
                <CheckboxCampo
                  key={caracteristica.campo}
                  etiqueta={caracteristica.etiqueta}
                  checked={
                    formularioDetalle[
                      caracteristica.campo as keyof FormularioDetallePropiedad
                    ] as boolean
                  }
                  onChange={(evento) =>
                    setFormularioDetalle((actual) => ({
                      ...actual,
                      [caracteristica.campo]: evento.target.checked,
                    }))
                  }
                />
              ))}
            </div>
          </div>

          <div className="formulario__acciones">
            <Boton
              type="submit"
              icono={tieneDetalleGuardado ? <Pencil size={18} /> : <Plus size={18} />}
              cargando={enviandoDetalle}
            >
              {tieneDetalleGuardado
                ? 'Guardar detalle y finalizar'
                : 'Crear detalle y finalizar'}
            </Boton>
            <Boton
              variante="fantasma"
              type="button"
              icono={<ArrowLeft size={18} />}
              onClick={() => setPaso('principal')}
            >
              Volver a propiedad
            </Boton>
          </div>
        </form>
      )}

      <SelectorDireccionModal
        abierto={selectorDireccionAbierto}
        idDireccionSeleccionada={direccionSeleccionada?.id_direccion}
        alCerrar={() => setSelectorDireccionAbierto(false)}
        alSeleccionar={(direccion) => {
          setDireccionSeleccionada(mapearDireccionSeleccionada(direccion));
          setSelectorDireccionAbierto(false);
        }}
      />
      <SelectorPropietarioModal
        abierto={selectorPropietarioAbierto}
        alCerrar={() => setSelectorPropietarioAbierto(false)}
        alSeleccionar={(propietario) => {
          setPropietarioSeleccionado(mapearPropietarioSeleccionado(propietario));
          setSelectorPropietarioAbierto(false);
        }}
      />
      <SelectorUsuarioModal
        abierto={selectorCaptadorAbierto}
        titulo="Asignar usuario captador"
        descripcion="Busca un usuario con rol asesor o asesora responsable de la captacion de la propiedad."
        nombreRol="ASESOR"
        alCerrar={() => setSelectorCaptadorAbierto(false)}
        alSeleccionar={(usuario) => {
          setCaptadorSeleccionado(mapearUsuarioSeleccionado(usuario));
          setSelectorCaptadorAbierto(false);
        }}
      />
      <SelectorUsuarioModal
        abierto={selectorColocadorAbierto}
        titulo="Asignar usuario colocador"
        descripcion="Busca un usuario con rol asesor o asesora responsable de la colocacion de la propiedad."
        nombreRol="ASESOR"
        alCerrar={() => setSelectorColocadorAbierto(false)}
        alSeleccionar={(usuario) => {
          setColocadorSeleccionado(mapearUsuarioSeleccionado(usuario));
          setSelectorColocadorAbierto(false);
        }}
      />
      <SelectorPropiedadBaseModal
        abierto={selectorBaseAbierto}
        alCerrar={() => setSelectorBaseAbierto(false)}
        alSeleccionar={aplicarPropiedadBase}
      />
      <ModalErroresFormulario
        abierto={erroresLocales.abierto}
        mensaje={erroresLocales.mensaje}
        errores={erroresLocales.errores}
        alCerrar={erroresLocales.limpiar}
      />
      <ModalConfirmacion
        abierto={confirmacionCambioOperacionAbierta}
        titulo="Cambiar tipo de operacion"
        mensaje="Seguro que deseas cambiar el tipo de operacion? El sistema generara un nuevo codigo publico y el codigo actual dejara de usarse."
        textoConfirmar="Cambiar y regenerar codigo"
        variante="secundario"
        cargando={enviandoPrincipal}
        alCancelar={() => {
          setConfirmacionCambioOperacionAbierta(false);
          setDatosPendientesCambioOperacion(null);
        }}
        alConfirmar={() => void confirmarCambioTipoOperacion()}
      />
    </>
  );
}
