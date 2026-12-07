import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_error_dialog.dart';
import '../../propiedades/presentation/ruta_propiedad_screen.dart';
import '../domain/visita.dart';
import 'visitas_ui_utils.dart';

class DetalleVisitaScreen extends StatelessWidget {
  const DetalleVisitaScreen({
    super.key,
    required this.visita,
  });

  final Visita visita;

  Future<void> _abrirRuta(BuildContext context) async {
    if (!visita.tieneUbicacionPropiedad) {
      await AppErrorDialog.show(
        context,
        title: 'Ubicacion no disponible',
        message:
            'La propiedad de esta cita no tiene coordenadas registradas para calcular ruta.',
      );
      return;
    }

    final origen = await _obtenerUbicacionActual(context);
    if (origen == null || !context.mounted) {
      return;
    }

    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => RutaPropiedadScreen(
          origen: origen,
          destino: RutaDestino(
            titulo: visita.tituloPropiedad,
            direccion: visita.direccion,
            latitud: visita.latitudPropiedad!,
            longitud: visita.longitudPropiedad!,
          ),
        ),
      ),
    );
  }

  Future<LatLng?> _obtenerUbicacionActual(BuildContext context) async {
    final servicioActivo = await Geolocator.isLocationServiceEnabled();
    if (!context.mounted) {
      return null;
    }

    if (!servicioActivo) {
      await AppErrorDialog.show(
        context,
        title: 'GPS desactivado',
        message: 'Activa la ubicacion del celular para calcular la ruta.',
      );
      return null;
    }

    var permiso = await Geolocator.checkPermission();
    if (!context.mounted) {
      return null;
    }

    if (permiso == LocationPermission.denied) {
      permiso = await Geolocator.requestPermission();
    }

    if (!context.mounted) {
      return null;
    }

    if (permiso == LocationPermission.denied ||
        permiso == LocationPermission.deniedForever) {
      await AppErrorDialog.show(
        context,
        title: 'Permiso requerido',
        message: 'Autoriza la ubicacion para calcular la ruta a la propiedad.',
      );
      return null;
    }

    try {
      final posicion = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.bestForNavigation,
          timeLimit: Duration(seconds: 15),
        ),
      );

      return LatLng(posicion.latitude, posicion.longitude);
    } catch (_) {
      if (!context.mounted) {
        return null;
      }

      await AppErrorDialog.show(
        context,
        title: 'Ubicacion no obtenida',
        message: 'No se pudo obtener tu ubicacion actual.',
      );
      return null;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Detalle de visita'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AppColors.greenDark,
                borderRadius: BorderRadius.circular(24),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    visita.codigoPropiedad,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: AppColors.skyStrong,
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    visita.tituloPropiedad,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: AppColors.cream,
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                  const SizedBox(height: 12),
                  _EstadoDetalle(estado: visita.estadoCita),
                ],
              ),
            ),
            const SizedBox(height: 16),
            _DetalleItem(
              icon: Icons.calendar_month_rounded,
              label: 'Fecha',
              value: fechaVisita(visita.fechaInicioCita),
            ),
            _DetalleItem(
              icon: Icons.schedule_rounded,
              label: 'Horario',
              value: rangoHorarioVisita(visita),
            ),
            _DetalleItem(
              icon: Icons.timer_rounded,
              label: 'Duracion',
              value: '${visita.duracionMinutosCita} minutos',
            ),
            _DetalleItem(
              icon: Icons.person_rounded,
              label: 'Cliente',
              value: visita.nombreCliente,
            ),
            _DetalleItem(
              icon: Icons.place_rounded,
              label: 'Lugar de encuentro',
              value: visita.lugarEncuentro ?? visita.direccion,
            ),
            _DetalleItem(
              icon: Icons.notes_rounded,
              label: 'Nota',
              value: visita.notaCita ?? 'Sin nota registrada',
            ),
            const SizedBox(height: 4),
            AppButton(
              label: 'Calcular ruta a la propiedad',
              onPressed: () => _abrirRuta(context),
              icon: const Icon(Icons.route_rounded),
            ),
          ],
        ),
      ),
    );
  }
}

class _EstadoDetalle extends StatelessWidget {
  const _EstadoDetalle({
    required this.estado,
  });

  final String estado;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.creamStrong,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        etiquetaEstadoVisita(estado),
        style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: colorEstadoVisita(estado),
              fontWeight: FontWeight.w900,
            ),
      ),
    );
  }
}

class _DetalleItem extends StatelessWidget {
  const _DetalleItem({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: AppColors.greenPrimary),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w800,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w700,
                      ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
