import { SeccionDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { SesionActiva } from '@/src/types/auth.types';
import { formatearRolPorSexo } from '@/src/lib/utils/roles';

export interface ReporteCredenciales {
  titulo: string;
  nombreArchivo: string;
  secciones: SeccionDetalleRegistro[];
}

export interface EntregaCredenciales {
  reporte: ReporteCredenciales;
  telefonoDestino: string | null;
  mensajeWhatsapp: string;
}

function construirSeccionWhatsapp(
  telefonoDestino: string | null,
  mensajeWhatsapp: string,
): SeccionDetalleRegistro {
  return {
    titulo: 'Mensaje preparado para WhatsApp',
    items: [
      {
        etiqueta: 'Telefono destino',
        valor: telefonoDestino ?? 'Sin numero registrado',
      },
      {
        etiqueta: 'Mensaje',
        valor: mensajeWhatsapp,
      },
    ],
  };
}

export function construirEntregaContraseniaPropia(
  sesion: SesionActiva,
  contraseniaAnterior: string,
  contraseniaNueva: string,
): EntregaCredenciales {
  const rolVisible = formatearRolPorSexo(sesion.rol, sesion.sexo_empleado);
  const mensajeWhatsapp = [
    `Hola ${sesion.nombre_completo}.`,
    '',
    'Se registro un cambio de contraseña en tu cuenta de WEBADMIN.',
    `Usuario: ${sesion.nombre_usuario}`,
    `Rol: ${rolVisible}`,
    `Contraseña anterior: ${contraseniaAnterior}`,
    `Contraseña nueva: ${contraseniaNueva}`,
    '',
    'Guarda esta informacion en un lugar seguro y no la compartas.',
  ].join('\n');

  return {
    telefonoDestino: sesion.telefono_empleado,
    mensajeWhatsapp,
    reporte: {
      titulo: `Credenciales de ${sesion.nombre_usuario}`,
      nombreArchivo: `credenciales-${sesion.nombre_usuario.toLowerCase()}`,
      secciones: [
        {
          titulo: 'Cuenta',
          items: [
            { etiqueta: 'Usuario', valor: sesion.nombre_usuario },
            { etiqueta: 'Rol', valor: rolVisible },
            { etiqueta: 'Nombre', valor: sesion.nombre_completo },
          ],
        },
        {
          titulo: 'Cambio de contraseña',
          items: [
            {
              etiqueta: 'Contraseña anterior',
              valor: contraseniaAnterior,
            },
            {
              etiqueta: 'Contraseña nueva',
              valor: contraseniaNueva,
            },
          ],
        },
        construirSeccionWhatsapp(sesion.telefono_empleado, mensajeWhatsapp),
      ],
    },
  };
}

export function construirEntregaRestablecimientoContrasenia(
  sesionActor: SesionActiva,
  sesionObjetivo: SesionActiva,
  contraseniaNueva: string,
): EntregaCredenciales {
  const rolActorVisible = formatearRolPorSexo(
    sesionActor.rol,
    sesionActor.sexo_empleado,
  );
  const rolObjetivoVisible = formatearRolPorSexo(
    sesionObjetivo.rol,
    sesionObjetivo.sexo_empleado,
  );
  const mensajeWhatsapp = [
    `Hola ${sesionObjetivo.nombre_completo}.`,
    '',
    `${sesionActor.nombre_completo} (${rolActorVisible}) ha actualizado las credenciales de tu cuenta de WEBADMIN.`,
    `Usuario: ${sesionObjetivo.nombre_usuario}`,
    `Rol: ${rolObjetivoVisible}`,
    `Nueva contraseña: ${contraseniaNueva}`,
    '',
    'Por seguridad, cambia esta contraseña por una propia apenas ingreses al sistema.',
  ].join('\n');

  return {
    telefonoDestino: sesionObjetivo.telefono_empleado,
    mensajeWhatsapp,
    reporte: {
      titulo: `Credenciales de ${sesionObjetivo.nombre_usuario}`,
      nombreArchivo: `credenciales-${sesionObjetivo.nombre_usuario.toLowerCase()}`,
      secciones: [
        {
          titulo: 'Cuenta',
          items: [
            { etiqueta: 'Usuario', valor: sesionObjetivo.nombre_usuario },
            { etiqueta: 'Rol', valor: rolObjetivoVisible },
            { etiqueta: 'Nombre', valor: sesionObjetivo.nombre_completo },
          ],
        },
        {
          titulo: 'Cambio gestionado',
          items: [
            {
              etiqueta: 'Gestionado por',
              valor: `${sesionActor.nombre_completo} (${sesionActor.nombre_usuario})`,
            },
            {
              etiqueta: 'Nueva contraseña',
              valor: contraseniaNueva,
            },
          ],
        },
        construirSeccionWhatsapp(
          sesionObjetivo.telefono_empleado,
          mensajeWhatsapp,
        ),
      ],
    },
  };
}
