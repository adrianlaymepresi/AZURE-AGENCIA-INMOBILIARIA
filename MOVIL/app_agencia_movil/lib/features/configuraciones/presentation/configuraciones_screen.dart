import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/widgets/app_button.dart';
import '../../notificaciones/data/servicio_notificaciones_citas.dart';

class ConfiguracionesScreen extends StatefulWidget {
  const ConfiguracionesScreen({super.key});

  @override
  State<ConfiguracionesScreen> createState() => _ConfiguracionesScreenState();
}

class _ConfiguracionesScreenState extends State<ConfiguracionesScreen> {
  EstadoPermisosNotificaciones? _estadoNotificaciones;
  LocationPermission? _permisoUbicacion;
  bool _gpsActivo = false;
  bool _cargando = true;

  @override
  void initState() {
    super.initState();
    _cargarEstado();
  }

  Future<void> _cargarEstado() async {
    setState(() {
      _cargando = true;
    });

    final estadoNotificaciones =
        await ServicioNotificacionesCitas.instancia.obtenerEstadoPermisos();
    final gpsActivo = await Geolocator.isLocationServiceEnabled();
    final permisoUbicacion = await Geolocator.checkPermission();

    if (!mounted) {
      return;
    }

    setState(() {
      _estadoNotificaciones = estadoNotificaciones;
      _gpsActivo = gpsActivo;
      _permisoUbicacion = permisoUbicacion;
      _cargando = false;
    });
  }

  Future<void> _solicitarPermisos() async {
    await ServicioNotificacionesCitas.instancia.solicitarPermisos();

    var permiso = await Geolocator.checkPermission();
    if (permiso == LocationPermission.denied) {
      permiso = await Geolocator.requestPermission();
    }

    await _cargarEstado();
  }

  Future<void> _abrirAjustes() async {
    await ServicioNotificacionesCitas.instancia.abrirConfiguracionSistema();
  }

  Future<void> _abrirGps() async {
    await Geolocator.openLocationSettings();
  }

  bool get _ubicacionPermitida {
    return _permisoUbicacion == LocationPermission.always ||
        _permisoUbicacion == LocationPermission.whileInUse;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Configuraciones'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
        actions: [
          IconButton(
            onPressed: _cargarEstado,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: 'Actualizar estado',
          ),
        ],
      ),
      body: SafeArea(
        child: _cargando
            ? const Center(child: CircularProgressIndicator())
            : ListView(
                padding: const EdgeInsets.all(20),
                children: [
                  _HeaderConfiguraciones(),
                  const SizedBox(height: 16),
                  _EstadoPermisoCard(
                    icon: Icons.notifications_active_rounded,
                    titulo: 'Notificaciones',
                    descripcion:
                        'Permite recibir avisos antes de tus citas confirmadas.',
                    activo:
                        _estadoNotificaciones?.notificacionesPermitidas == true,
                    textoActivo: 'Permitidas',
                    textoInactivo: 'Requieren permiso',
                  ),
                  const SizedBox(height: 12),
                  _EstadoPermisoCard(
                    icon: Icons.alarm_on_rounded,
                    titulo: 'Recordatorios exactos',
                    descripcion:
                        'Ayuda a que los avisos clave lleguen a la hora correcta.',
                    activo:
                        _estadoNotificaciones?.alarmasExactasPermitidas == true,
                    textoActivo: 'Disponibles',
                    textoInactivo: 'Revisar ajustes',
                  ),
                  const SizedBox(height: 12),
                  _EstadoPermisoCard(
                    icon: Icons.my_location_rounded,
                    titulo: 'Ubicacion',
                    descripcion:
                        'Necesaria para marcar asistencia cerca de la propiedad.',
                    activo: _ubicacionPermitida,
                    textoActivo: 'Permitida',
                    textoInactivo: 'Requiere permiso',
                  ),
                  const SizedBox(height: 12),
                  _EstadoPermisoCard(
                    icon: Icons.gps_fixed_rounded,
                    titulo: 'GPS del dispositivo',
                    descripcion:
                        'Debe estar activo para obtener una ubicacion precisa.',
                    activo: _gpsActivo,
                    textoActivo: 'Activo',
                    textoInactivo: 'Desactivado',
                  ),
                  const SizedBox(height: 18),
                  AppButton(
                    label: 'Solicitar permisos',
                    onPressed: _solicitarPermisos,
                    icon: const Icon(Icons.verified_user_rounded),
                  ),
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    onPressed: _abrirGps,
                    icon: const Icon(Icons.gps_fixed_rounded),
                    label: const Text('Activar GPS'),
                  ),
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    onPressed: _abrirAjustes,
                    icon: const Icon(Icons.settings_applications_rounded),
                    label: const Text('Abrir ajustes de la app'),
                  ),
                ],
              ),
      ),
    );
  }
}

class _HeaderConfiguraciones extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.greenDark,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Permisos operativos',
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  color: AppColors.cream,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            'Revisa aqui lo necesario para notificaciones, ubicacion y asistencia.',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.skyStrong,
                ),
          ),
        ],
      ),
    );
  }
}

class _EstadoPermisoCard extends StatelessWidget {
  const _EstadoPermisoCard({
    required this.icon,
    required this.titulo,
    required this.descripcion,
    required this.activo,
    required this.textoActivo,
    required this.textoInactivo,
  });

  final IconData icon;
  final String titulo;
  final String descripcion;
  final bool activo;
  final String textoActivo;
  final String textoInactivo;

  @override
  Widget build(BuildContext context) {
    final color = activo ? AppColors.greenPrimary : AppColors.burgundy;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.border),
      ),
      child: Wrap(
        spacing: 12,
        runSpacing: 10,
        crossAxisAlignment: WrapCrossAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(icon, color: color),
          ),
          SizedBox(
            width: MediaQuery.of(context).size.width - 150,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  titulo,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w900,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  descripcion,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppColors.textSecondary,
                      ),
                ),
              ],
            ),
          ),
          Chip(
            label: Text(activo ? textoActivo : textoInactivo),
            backgroundColor: color.withOpacity(0.12),
            labelStyle: TextStyle(
              color: color,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}
