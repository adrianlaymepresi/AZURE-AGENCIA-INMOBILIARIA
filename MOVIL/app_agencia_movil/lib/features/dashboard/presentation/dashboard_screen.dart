import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/date_utils.dart';
import '../../../core/widgets/app_empty_state.dart';
import '../../auth/domain/usuario_sesion.dart';
import '../../configuraciones/presentation/configuraciones_screen.dart';
import '../../notificaciones/data/servicio_notificaciones_citas.dart';
import '../../perfil/data/perfil_repository.dart';
import '../../perfil/presentation/perfil_screen.dart';
import '../../propiedades/data/propiedades_repository.dart';
import '../../propiedades/presentation/propiedades_screen.dart';
import '../../visitas/data/visitas_repository.dart';
import '../../visitas/domain/reglas_asistencia.dart';
import '../../visitas/domain/visita.dart';
import '../../visitas/presentation/calendario_visitas_screen.dart';
import '../../visitas/presentation/detalle_visita_screen.dart';
import '../../visitas/presentation/visitas_screen.dart';
import '../../visitas/presentation/visitas_ui_utils.dart';
import 'widgets/asistencia_visita_dialog.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({
    super.key,
    required this.sesion,
    required this.visitasRepository,
    required this.propiedadesRepository,
    required this.perfilRepository,
    required this.onSessionUpdated,
    required this.onLogout,
  });

  final UsuarioSesion? sesion;
  final VisitasRepository visitasRepository;
  final PropiedadesRepository propiedadesRepository;
  final PerfilRepository perfilRepository;
  final ValueChanged<UsuarioSesion> onSessionUpdated;
  final Future<void> Function() onLogout;

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  late Future<List<Visita>> _visitasHoyFuture;

  @override
  void initState() {
    super.initState();
    _visitasHoyFuture = widget.sesion == null
        ? Future.value([])
        : widget.visitasRepository.listarVisitasHoyAsesor();
  }

  void _recargarVisitas() {
    setState(() {
      _visitasHoyFuture = widget.visitasRepository.listarVisitasHoyAsesor();
    });
  }

  Future<void> _sincronizarRecordatoriosProximos() async {
    try {
      final hoy = DateTime.parse(AppDateUtils.todayLaPazIsoDate());
      final hasta = hoy.add(const Duration(days: 7));
      final visitas = await widget.visitasRepository.listarCalendarioMovil(
        fechaDesde: fechaIso(hoy),
        fechaHasta: fechaIso(hasta),
      );
      await ServicioNotificacionesCitas.instancia.sincronizarRecordatorios(
        visitas,
      );
    } catch (_) {
      return;
    }
  }

  Future<void> _cerrarSesion() async {
    Navigator.of(context).maybePop();
    await widget.onLogout();
  }

  Future<void> _abrirAsistencia(Visita visita) async {
    final marcada = await AsistenciaVisitaDialog.show(
      context,
      visita: visita,
      visitasRepository: widget.visitasRepository,
    );

    if (marcada != true || !mounted) {
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Asistencia marcada correctamente.')),
    );
    await ServicioNotificacionesCitas.instancia.cancelarRecordatoriosDeCita(
      visita.idCita,
    );
    _recargarVisitas();
  }

  void _abrirDetalle(Visita visita) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => DetalleVisitaScreen(visita: visita),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final sesion = widget.sesion;

    if (sesion == null) {
      return const Scaffold(
        body: Center(
          child: AppEmptyState(
            icon: Icons.lock_outline_rounded,
            title: 'No hay una sesion activa',
            message: 'Inicia sesion otra vez para volver al panel principal.',
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Inicio'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
        actions: [
          IconButton(
            onPressed: () {
              _recargarVisitas();
              unawaited(_sincronizarRecordatoriosProximos());
            },
            tooltip: 'Actualizar',
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      drawer: _DashboardDrawer(
        sesion: sesion,
        visitasRepository: widget.visitasRepository,
        propiedadesRepository: widget.propiedadesRepository,
        perfilRepository: widget.perfilRepository,
        onSessionUpdated: widget.onSessionUpdated,
        onLogout: _cerrarSesion,
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            _recargarVisitas();
            try {
              await _visitasHoyFuture;
              await _sincronizarRecordatoriosProximos();
            } catch (_) {
              return;
            }
          },
          child: FutureBuilder<List<Visita>>(
            future: _visitasHoyFuture,
            builder: (context, snapshot) {
              if (snapshot.connectionState == ConnectionState.waiting) {
                return const Center(
                  child: CircularProgressIndicator(),
                );
              }

              if (snapshot.hasError) {
                final message = snapshot.error is ApiException
                    ? (snapshot.error as ApiException).message
                    : 'No se pudieron cargar tus visitas de hoy.';

                return ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    _DashboardHeader(sesion: sesion),
                    const SizedBox(height: 18),
                    _DashboardMessage(
                      icon: Icons.wifi_off_rounded,
                      title: 'No se pudo cargar la agenda',
                      message: message,
                    ),
                  ],
                );
              }

              final visitas = snapshot.data ?? [];

              return ListView.separated(
                padding: const EdgeInsets.all(20),
                itemBuilder: (context, index) {
                  if (index == 0) {
                    return _DashboardHeader(sesion: sesion);
                  }

                  if (visitas.isEmpty) {
                    return const _DashboardMessage(
                      icon: Icons.event_available_rounded,
                      title: 'Sin visitas para hoy',
                      message:
                          'No tienes citas programadas para propiedades donde figuras como colocador.',
                    );
                  }

                  final visita = visitas[index - 1];

                  return _VisitaCard(
                    visita: visita,
                    onOpen: () => _abrirDetalle(visita),
                    onMarkAttendance: () => _abrirAsistencia(visita),
                  );
                },
                separatorBuilder: (_, _) => const SizedBox(height: 14),
                itemCount: visitas.isEmpty ? 2 : visitas.length + 1,
              );
            },
          ),
        ),
      ),
    );
  }
}

class _DashboardDrawer extends StatelessWidget {
  const _DashboardDrawer({
    required this.sesion,
    required this.visitasRepository,
    required this.propiedadesRepository,
    required this.perfilRepository,
    required this.onSessionUpdated,
    required this.onLogout,
  });

  final UsuarioSesion sesion;
  final VisitasRepository visitasRepository;
  final PropiedadesRepository propiedadesRepository;
  final PerfilRepository perfilRepository;
  final ValueChanged<UsuarioSesion> onSessionUpdated;
  final Future<void> Function() onLogout;

  void _abrirPerfil(BuildContext context) {
    Navigator.of(context).pop();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PerfilScreen(
          sesion: sesion,
          perfilRepository: perfilRepository,
          onSessionUpdated: onSessionUpdated,
        ),
      ),
    );
  }

  void _abrirVisitas(BuildContext context) {
    Navigator.of(context).pop();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => VisitasScreen(
          visitasRepository: visitasRepository,
        ),
      ),
    );
  }

  void _abrirCalendario(BuildContext context) {
    Navigator.of(context).pop();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => CalendarioVisitasScreen(
          visitasRepository: visitasRepository,
        ),
      ),
    );
  }

  void _abrirPropiedades(BuildContext context) {
    Navigator.of(context).pop();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => PropiedadesScreen(
          propiedadesRepository: propiedadesRepository,
        ),
      ),
    );
  }

  void _abrirConfiguraciones(BuildContext context) {
    Navigator.of(context).pop();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => const ConfiguracionesScreen(),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Drawer(
      backgroundColor: AppColors.greenDark,
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.all(20),
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.greenPrimary,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(color: AppColors.greenSoft),
                ),
                child: Row(
                  children: [
                    _DrawerProfilePhoto(imageUrl: sesion.urlFotoUsuario),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _DrawerProfileLabel(
                            label: 'Nombre',
                            value: sesion.nombreCompleto,
                          ),
                          const SizedBox(height: 8),
                          _DrawerProfileLabel(
                            label: 'Usuario',
                            value: sesion.nombreUsuario,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const Divider(color: AppColors.greenSoft),
            ListTile(
              leading: const Icon(
                Icons.dashboard_rounded,
                color: AppColors.cream,
              ),
              title: const Text(
                'Inicio',
                style: TextStyle(color: AppColors.cream),
              ),
              onTap: () => Navigator.of(context).pop(),
            ),
            ListTile(
              leading: const Icon(
                Icons.person_rounded,
                color: AppColors.cream,
              ),
              title: const Text(
                'Perfil',
                style: TextStyle(color: AppColors.cream),
              ),
              onTap: () => _abrirPerfil(context),
            ),
            ListTile(
              leading: const Icon(
                Icons.event_note_rounded,
                color: AppColors.cream,
              ),
              title: const Text(
                'Visitas',
                style: TextStyle(color: AppColors.cream),
              ),
              onTap: () => _abrirVisitas(context),
            ),
            ListTile(
              leading: const Icon(
                Icons.home_work_rounded,
                color: AppColors.cream,
              ),
              title: const Text(
                'Propiedades',
                style: TextStyle(color: AppColors.cream),
              ),
              onTap: () => _abrirPropiedades(context),
            ),
            ListTile(
              leading: const Icon(
                Icons.calendar_month_rounded,
                color: AppColors.cream,
              ),
              title: const Text(
                'Calendario',
                style: TextStyle(color: AppColors.cream),
              ),
              onTap: () => _abrirCalendario(context),
            ),
            ListTile(
              leading: const Icon(
                Icons.tune_rounded,
                color: AppColors.cream,
              ),
              title: const Text(
                'Configuraciones',
                style: TextStyle(color: AppColors.cream),
              ),
              onTap: () => _abrirConfiguraciones(context),
            ),
            const Spacer(),
            ListTile(
              leading: const Icon(
                Icons.logout_rounded,
                color: AppColors.cream,
              ),
              title: const Text(
                'Cerrar sesion',
                style: TextStyle(color: AppColors.cream),
              ),
              onTap: onLogout,
            ),
          ],
        ),
      ),
    );
  }
}

class _DrawerProfilePhoto extends StatelessWidget {
  const _DrawerProfilePhoto({
    required this.imageUrl,
  });

  final String? imageUrl;

  @override
  Widget build(BuildContext context) {
    Widget child = Container(
      color: AppColors.creamStrong,
      child: const Icon(
        Icons.real_estate_agent_rounded,
        color: AppColors.greenPrimary,
        size: 32,
      ),
    );

    if (imageUrl != null && imageUrl!.isNotEmpty) {
      child = Image.network(
        imageUrl!,
        fit: BoxFit.cover,
        errorBuilder: (_, __, ___) => Container(
          color: AppColors.creamStrong,
          child: const Icon(
            Icons.real_estate_agent_rounded,
            color: AppColors.greenPrimary,
            size: 32,
          ),
        ),
      );
    }

    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: SizedBox(
        width: 76,
        height: 76,
        child: child,
      ),
    );
  }
}

class _DrawerProfileLabel extends StatelessWidget {
  const _DrawerProfileLabel({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: AppColors.skyStrong,
                fontWeight: FontWeight.w800,
              ),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppColors.cream,
                fontWeight: FontWeight.w800,
              ),
        ),
      ],
    );
  }
}

class _DashboardHeader extends StatelessWidget {
  const _DashboardHeader({
    required this.sesion,
  });

  final UsuarioSesion sesion;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.greenPrimary,
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'LEGACY PRIME',
            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: AppColors.creamStrong,
                  fontWeight: FontWeight.w800,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'Visitas de hoy',
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  color: AppColors.cream,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            sesion.nombreCompleto,
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: AppColors.sky,
                ),
          ),
        ],
      ),
    );
  }
}

class _VisitaCard extends StatelessWidget {
  const _VisitaCard({
    required this.visita,
    required this.onOpen,
    required this.onMarkAttendance,
  });

  final Visita visita;
  final VoidCallback onOpen;
  final VoidCallback onMarkAttendance;

  @override
  Widget build(BuildContext context) {
    final horaInicio = AppDateUtils.formatDateTime(
      visita.fechaInicioCita,
      pattern: 'HH:mm',
    );
    final horaFin = AppDateUtils.formatDateTime(
      visita.fechaFinCita,
      pattern: 'HH:mm',
    );
    final estadoVentana = obtenerEstadoVentanaAsistencia(visita);
    final asistenciaHabilitada = puedeMarcarAsistenciaVisita(visita);

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
        boxShadow: const [
          BoxShadow(
            color: AppColors.shadow,
            blurRadius: 18,
            offset: Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 68,
                padding: const EdgeInsets.symmetric(vertical: 10),
                decoration: BoxDecoration(
                  color: AppColors.skyStrong,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      horaInicio,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            color: AppColors.greenDark,
                            fontWeight: FontWeight.w900,
                          ),
                    ),
                    Text(
                      horaFin,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      visita.tituloPropiedad,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            color: AppColors.textPrimary,
                            fontWeight: FontWeight.w800,
                          ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      visita.codigoPropiedad,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.greenPrimary,
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          _CardInfo(
            icon: Icons.person_rounded,
            text: visita.nombreCliente,
          ),
          const SizedBox(height: 8),
          _CardInfo(
            icon: Icons.place_rounded,
            text: visita.lugarEncuentro ?? visita.direccion,
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              _EstadoChip(estado: visita.estadoCita),
              IconButton.filled(
                style: IconButton.styleFrom(
                  backgroundColor: AppColors.greenPrimary,
                  foregroundColor: AppColors.cream,
                ),
                tooltip: 'Ver mas',
                onPressed: onOpen,
                icon: const Icon(Icons.add_rounded),
              ),
              _AsistenciaAccion(
                estado: estadoVentana,
                habilitada: asistenciaHabilitada,
                mensaje: mensajeVentanaAsistenciaVisita(visita),
                onPressed: onMarkAttendance,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _AsistenciaAccion extends StatelessWidget {
  const _AsistenciaAccion({
    required this.estado,
    required this.habilitada,
    required this.mensaje,
    required this.onPressed,
  });

  final EstadoVentanaAsistencia estado;
  final bool habilitada;
  final String mensaje;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    if (estado == EstadoVentanaAsistencia.noDisponible) {
      return const SizedBox.shrink();
    }

    if (habilitada) {
      return FilledButton.icon(
        style: FilledButton.styleFrom(
          minimumSize: const Size(0, 44),
          padding: const EdgeInsets.symmetric(horizontal: 12),
          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        ),
        onPressed: onPressed,
        icon: const Icon(Icons.location_on_rounded, size: 18),
        label: const Text('Asistencia'),
      );
    }

    final color = estado == EstadoVentanaAsistencia.vencida
        ? AppColors.burgundy
        : AppColors.textSecondary;

    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 230),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.info_outline_rounded, color: color, size: 18),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              mensaje,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: color,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CardInfo extends StatelessWidget {
  const _CardInfo({
    required this.icon,
    required this.text,
  });

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 18, color: AppColors.coffee),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.textSecondary,
                ),
          ),
        ),
      ],
    );
  }
}

class _EstadoChip extends StatelessWidget {
  const _EstadoChip({
    required this.estado,
  });

  final String estado;

  @override
  Widget build(BuildContext context) {
    final color = colorEstadoVisita(estado);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: color.withOpacity(0.12),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        etiquetaEstadoVisita(estado),
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: color,
              fontWeight: FontWeight.w800,
            ),
      ),
    );
  }
}

class _DashboardMessage extends StatelessWidget {
  const _DashboardMessage({
    required this.icon,
    required this.title,
    required this.message,
  });

  final IconData icon;
  final String title;
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: AppEmptyState(
        icon: icon,
        title: title,
        message: message,
      ),
    );
  }
}
