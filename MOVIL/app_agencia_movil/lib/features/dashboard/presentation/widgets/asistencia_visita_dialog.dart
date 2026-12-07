import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart' as gmaps;
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/config/app_config.dart';
import '../../../../core/constants/app_colors.dart';
import '../../../../core/network/api_exception.dart';
import '../../../../core/widgets/app_button.dart';
import '../../../../core/widgets/app_error_dialog.dart';
import '../../../visitas/data/visitas_repository.dart';
import '../../../visitas/domain/visita.dart';

enum _ServicioMapaAsistencia { openStreetMap, googleMaps }

class AsistenciaVisitaDialog extends StatefulWidget {
  const AsistenciaVisitaDialog({
    super.key,
    required this.visita,
    required this.posicionUsuario,
    required this.visitasRepository,
  });

  final Visita visita;
  final Position posicionUsuario;
  final VisitasRepository visitasRepository;

  static Future<bool?> show(
    BuildContext context, {
    required Visita visita,
    required VisitasRepository visitasRepository,
  }) async {
    if (!visita.tieneUbicacionPropiedad) {
      await AppErrorDialog.show(
        context,
        title: 'Ubicacion no disponible',
        message:
            'La propiedad no tiene coordenadas registradas para marcar asistencia.',
      );
      return false;
    }

    final posicion = await _obtenerUbicacionActual(context);
    if (posicion == null || !context.mounted) {
      return false;
    }

    return showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => AsistenciaVisitaDialog(
        visita: visita,
        posicionUsuario: posicion,
        visitasRepository: visitasRepository,
      ),
    );
  }

  static Future<Position?> _obtenerUbicacionActual(BuildContext context) async {
    final servicioActivo = await Geolocator.isLocationServiceEnabled();
    if (!context.mounted) {
      return null;
    }

    if (!servicioActivo) {
      await AppErrorDialog.show(
        context,
        title: 'GPS desactivado',
        message:
            'Activa la ubicacion del celular para poder marcar asistencia.',
      );
      return null;
    }

    var permiso = await Geolocator.checkPermission();
    if (!context.mounted) {
      return null;
    }

    if (permiso == LocationPermission.denied) {
      permiso = await Geolocator.requestPermission();
      if (!context.mounted) {
        return null;
      }
    }

    if (permiso == LocationPermission.denied ||
        permiso == LocationPermission.deniedForever) {
      await AppErrorDialog.show(
        context,
        title: 'Permiso requerido',
        message:
            'Autoriza el permiso de ubicacion para registrar tu asistencia.',
      );
      return null;
    }

    try {
      return await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.bestForNavigation,
          timeLimit: Duration(seconds: 15),
        ),
      );
    } catch (_) {
      if (!context.mounted) {
        return null;
      }

      await AppErrorDialog.show(
        context,
        title: 'Ubicacion no obtenida',
        message:
            'No se pudo obtener tu ubicacion actual. Intenta nuevamente cerca de la propiedad.',
      );
      return null;
    }
  }

  @override
  State<AsistenciaVisitaDialog> createState() => _AsistenciaVisitaDialogState();
}

class _AsistenciaVisitaDialogState extends State<AsistenciaVisitaDialog> {
  bool _marcando = false;
  _ServicioMapaAsistencia _servicioMapa =
      _ServicioMapaAsistencia.openStreetMap;
  gmaps.GoogleMapController? _googleMapController;

  @override
  void dispose() {
    _googleMapController?.dispose();
    super.dispose();
  }

  LatLng get _puntoPropiedad => LatLng(
        widget.visita.latitudPropiedad!,
        widget.visita.longitudPropiedad!,
      );

  LatLng get _puntoUsuario => LatLng(
        widget.posicionUsuario.latitude,
        widget.posicionUsuario.longitude,
      );

  double get _distanciaMetros {
    return const Distance().as(LengthUnit.Meter, _puntoUsuario, _puntoPropiedad);
  }

  bool get _estaDentroZona =>
      _distanciaMetros <= AppConfig.attendanceRadiusMeters;

  Future<void> _informarFueraZona() {
    return AppErrorDialog.show(
      context,
      title: 'Fuera de la zona',
      message:
          'Aun no estas dentro del perimetro permitido. Avanza un poco mas hacia la propiedad e intenta nuevamente.',
    );
  }

  Future<void> _abrirGoogleMapsRuta() async {
    final uri = Uri.https(
      'www.google.com',
      '/maps/dir/',
      {
        'api': '1',
        'origin': '${_puntoUsuario.latitude},${_puntoUsuario.longitude}',
        'destination':
            '${_puntoPropiedad.latitude},${_puntoPropiedad.longitude}',
        'travelmode': 'driving',
      },
    );

    final abierto = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!abierto && mounted) {
      await AppErrorDialog.show(
        context,
        title: 'Google Maps no disponible',
        message: 'No se pudo abrir Google Maps con la ruta cargada.',
      );
    }
  }

  void _abrirMapaCompleto() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => _MapaAsistenciaCompletoScreen(
          visita: widget.visita,
          puntoPropiedad: _puntoPropiedad,
          puntoUsuario: _puntoUsuario,
          distanciaMetros: _distanciaMetros,
          dentroZona: _estaDentroZona,
          servicioInicial: _servicioMapa,
        ),
      ),
    );
  }

  Future<void> _marcarAsistencia() async {
    if (!_estaDentroZona) {
      await _informarFueraZona();
      return;
    }

    final confirmar = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confirmar asistencia'),
        content: Text(
          'Confirmas que estas en la propiedad ${widget.visita.tituloPropiedad} para registrar la visita como realizada?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Confirmar'),
          ),
        ],
      ),
    );

    if (confirmar != true || !mounted) {
      return;
    }

    setState(() {
      _marcando = true;
    });

    try {
      await widget.visitasRepository.marcarAsistencia(
        idCita: widget.visita.idCita,
        latitudUsuario: widget.posicionUsuario.latitude,
        longitudUsuario: widget.posicionUsuario.longitude,
      );

      if (!mounted) {
        return;
      }

      Navigator.of(context).pop(true);
    } on ApiException catch (error) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'No se pudo marcar asistencia',
        message: error.message,
      );
    } finally {
      if (mounted) {
        setState(() {
          _marcando = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final centro = _calcularCentro(_puntoUsuario, _puntoPropiedad);

    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560),
        child: Container(
          decoration: BoxDecoration(
            color: AppColors.cream,
            borderRadius: BorderRadius.circular(26),
          ),
          child: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(18),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Marcar asistencia',
                          style: Theme.of(context)
                              .textTheme
                              .titleLarge
                              ?.copyWith(
                                color: AppColors.greenDark,
                                fontWeight: FontWeight.w900,
                              ),
                        ),
                      ),
                      IconButton(
                        onPressed: _marcando
                            ? null
                            : () => Navigator.of(context).pop(false),
                        icon: const Icon(Icons.close_rounded),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    widget.visita.tituloPropiedad,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    widget.visita.direccion,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: AppColors.textSecondary,
                        ),
                  ),
                  const SizedBox(height: 14),
                  _SelectorServicioAsistencia(
                    value: _servicioMapa,
                    onChanged: (value) {
                      setState(() {
                        _servicioMapa = value;
                      });
                    },
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 280,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(20),
                      child:
                          _servicioMapa == _ServicioMapaAsistencia.googleMaps
                              ? _GoogleAsistenciaMap(
                                  puntoPropiedad: _puntoPropiedad,
                                  puntoUsuario: _puntoUsuario,
                                  centro: centro,
                                  onMapCreated: (controller) {
                                    _googleMapController = controller;
                                  },
                                )
                              : _OpenStreetAsistenciaMap(
                                  puntoPropiedad: _puntoPropiedad,
                                  puntoUsuario: _puntoUsuario,
                                  centro: centro,
                                ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  _EstadoUbicacion(
                    distanciaMetros: _distanciaMetros,
                    dentroZona: _estaDentroZona,
                  ),
                  const SizedBox(height: 14),
                  OutlinedButton.icon(
                    onPressed: _abrirMapaCompleto,
                    icon: const Icon(Icons.fullscreen_rounded),
                    label: const Text('Ver mapa completo'),
                  ),
                  if (!_estaDentroZona) ...[
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: _abrirGoogleMapsRuta,
                      icon: const Icon(Icons.directions_rounded),
                      label: const Text('Ir a la propiedad con Google Maps'),
                    ),
                  ],
                  const SizedBox(height: 14),
                  AppButton(
                    label: 'Marcar asistencia',
                    loading: _marcando,
                    onPressed: _marcando ? null : _marcarAsistencia,
                    icon: const Icon(Icons.task_alt_rounded),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _MapaAsistenciaCompletoScreen extends StatefulWidget {
  const _MapaAsistenciaCompletoScreen({
    required this.visita,
    required this.puntoPropiedad,
    required this.puntoUsuario,
    required this.distanciaMetros,
    required this.dentroZona,
    required this.servicioInicial,
  });

  final Visita visita;
  final LatLng puntoPropiedad;
  final LatLng puntoUsuario;
  final double distanciaMetros;
  final bool dentroZona;
  final _ServicioMapaAsistencia servicioInicial;

  @override
  State<_MapaAsistenciaCompletoScreen> createState() =>
      _MapaAsistenciaCompletoScreenState();
}

class _MapaAsistenciaCompletoScreenState
    extends State<_MapaAsistenciaCompletoScreen> {
  late _ServicioMapaAsistencia _servicioMapa;
  gmaps.GoogleMapController? _googleMapController;

  @override
  void initState() {
    super.initState();
    _servicioMapa = widget.servicioInicial;
  }

  @override
  void dispose() {
    _googleMapController?.dispose();
    super.dispose();
  }

  Future<void> _abrirGoogleMapsRuta() async {
    final uri = Uri.https(
      'www.google.com',
      '/maps/dir/',
      {
        'api': '1',
        'origin':
            '${widget.puntoUsuario.latitude},${widget.puntoUsuario.longitude}',
        'destination':
            '${widget.puntoPropiedad.latitude},${widget.puntoPropiedad.longitude}',
        'travelmode': 'driving',
      },
    );

    final abierto = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!abierto && mounted) {
      await AppErrorDialog.show(
        context,
        title: 'Google Maps no disponible',
        message: 'No se pudo abrir Google Maps con la ruta cargada.',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final centro = _calcularCentro(
      widget.puntoUsuario,
      widget.puntoPropiedad,
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Mapa de asistencia'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: _servicioMapa == _ServicioMapaAsistencia.googleMaps
                  ? _GoogleAsistenciaMap(
                      puntoPropiedad: widget.puntoPropiedad,
                      puntoUsuario: widget.puntoUsuario,
                      centro: centro,
                      initialZoom: 14,
                      onMapCreated: (controller) {
                        _googleMapController = controller;
                      },
                    )
                  : _OpenStreetAsistenciaMap(
                      puntoPropiedad: widget.puntoPropiedad,
                      puntoUsuario: widget.puntoUsuario,
                      centro: centro,
                      initialZoom: 14,
                    ),
            ),
            Container(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
              decoration: const BoxDecoration(
                color: AppColors.cream,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                boxShadow: [
                  BoxShadow(
                    color: AppColors.shadow,
                    blurRadius: 20,
                    offset: Offset(0, -8),
                  ),
                ],
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    widget.visita.tituloPropiedad,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    widget.visita.direccion,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: AppColors.textSecondary,
                        ),
                  ),
                  const SizedBox(height: 10),
                  _SelectorServicioAsistencia(
                    value: _servicioMapa,
                    onChanged: (value) {
                      setState(() {
                        _servicioMapa = value;
                      });
                    },
                  ),
                  const SizedBox(height: 10),
                  _EstadoUbicacion(
                    distanciaMetros: widget.distanciaMetros,
                    dentroZona: widget.dentroZona,
                  ),
                  if (!widget.dentroZona) ...[
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: _abrirGoogleMapsRuta,
                      icon: const Icon(Icons.directions_rounded),
                      label: const Text('Ir a la propiedad con Google Maps'),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _OpenStreetAsistenciaMap extends StatelessWidget {
  const _OpenStreetAsistenciaMap({
    required this.puntoPropiedad,
    required this.puntoUsuario,
    required this.centro,
    this.initialZoom = 16,
  });

  final LatLng puntoPropiedad;
  final LatLng puntoUsuario;
  final LatLng centro;
  final double initialZoom;

  @override
  Widget build(BuildContext context) {
    return FlutterMap(
      options: MapOptions(
        initialCenter: centro,
        initialZoom: initialZoom,
      ),
      children: [
        TileLayer(
          urlTemplate: AppConfig.mapTileUrlTemplate,
          userAgentPackageName: AppConfig.mapUserAgentPackageName,
        ),
        CircleLayer(
          circles: [
            CircleMarker(
              point: puntoPropiedad,
              radius: AppConfig.attendanceRadiusMeters,
              useRadiusInMeter: true,
              color: AppColors.greenSoft.withOpacity(0.35),
              borderColor: AppColors.greenPrimary,
              borderStrokeWidth: 2,
            ),
          ],
        ),
        MarkerLayer(
          markers: [
            Marker(
              point: puntoPropiedad,
              width: 48,
              height: 48,
              child: const _MapMarker(
                icon: Icons.home_work_rounded,
                color: AppColors.greenDark,
              ),
            ),
            Marker(
              point: puntoUsuario,
              width: 48,
              height: 48,
              child: const _MapMarker(
                icon: Icons.person_pin_circle_rounded,
                color: AppColors.burgundy,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _GoogleAsistenciaMap extends StatelessWidget {
  const _GoogleAsistenciaMap({
    required this.puntoPropiedad,
    required this.puntoUsuario,
    required this.centro,
    required this.onMapCreated,
    this.initialZoom = 16,
  });

  final LatLng puntoPropiedad;
  final LatLng puntoUsuario;
  final LatLng centro;
  final ValueChanged<gmaps.GoogleMapController> onMapCreated;
  final double initialZoom;

  @override
  Widget build(BuildContext context) {
    return gmaps.GoogleMap(
      initialCameraPosition: gmaps.CameraPosition(
        target: _toGoogleLatLng(centro),
        zoom: initialZoom,
      ),
      myLocationButtonEnabled: false,
      zoomControlsEnabled: true,
      mapToolbarEnabled: false,
      onMapCreated: onMapCreated,
      markers: {
        gmaps.Marker(
          markerId: const gmaps.MarkerId('propiedad'),
          position: _toGoogleLatLng(puntoPropiedad),
          infoWindow: const gmaps.InfoWindow(title: 'Propiedad'),
          icon: gmaps.BitmapDescriptor.defaultMarkerWithHue(
            gmaps.BitmapDescriptor.hueGreen,
          ),
        ),
        gmaps.Marker(
          markerId: const gmaps.MarkerId('usuario'),
          position: _toGoogleLatLng(puntoUsuario),
          infoWindow: const gmaps.InfoWindow(title: 'Tu ubicacion'),
          icon: gmaps.BitmapDescriptor.defaultMarkerWithHue(
            gmaps.BitmapDescriptor.hueRose,
          ),
        ),
      },
      circles: {
        gmaps.Circle(
          circleId: const gmaps.CircleId('radio-asistencia'),
          center: _toGoogleLatLng(puntoPropiedad),
          radius: AppConfig.attendanceRadiusMeters,
          strokeColor: AppColors.greenPrimary,
          strokeWidth: 2,
          fillColor: AppColors.greenSoft.withOpacity(0.35),
        ),
      },
    );
  }
}

class _SelectorServicioAsistencia extends StatelessWidget {
  const _SelectorServicioAsistencia({
    required this.value,
    required this.onChanged,
  });

  final _ServicioMapaAsistencia value;
  final ValueChanged<_ServicioMapaAsistencia> onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(5),
      decoration: BoxDecoration(
        color: AppColors.creamStrong,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Expanded(
            child: _BotonServicioAsistencia(
              label: 'OpenStreetMap',
              icon: Icons.layers_rounded,
              selected: value == _ServicioMapaAsistencia.openStreetMap,
              onTap: () => onChanged(_ServicioMapaAsistencia.openStreetMap),
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _BotonServicioAsistencia(
              label: 'Google Maps',
              icon: Icons.map_rounded,
              selected: value == _ServicioMapaAsistencia.googleMaps,
              onTap: () => onChanged(_ServicioMapaAsistencia.googleMaps),
            ),
          ),
        ],
      ),
    );
  }
}

class _BotonServicioAsistencia extends StatelessWidget {
  const _BotonServicioAsistencia({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.greenPrimary : AppColors.textSecondary;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(13),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
        decoration: BoxDecoration(
          color: selected ? AppColors.greenSoft : Colors.transparent,
          borderRadius: BorderRadius.circular(13),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 18),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      color: color,
                      fontWeight: FontWeight.w900,
                    ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

LatLng _calcularCentro(LatLng puntoUsuario, LatLng puntoPropiedad) {
  return LatLng(
    (puntoPropiedad.latitude + puntoUsuario.latitude) / 2,
    (puntoPropiedad.longitude + puntoUsuario.longitude) / 2,
  );
}

gmaps.LatLng _toGoogleLatLng(LatLng point) {
  return gmaps.LatLng(point.latitude, point.longitude);
}

class _MapMarker extends StatelessWidget {
  const _MapMarker({
    required this.icon,
    required this.color,
  });

  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: AppColors.cream,
        shape: BoxShape.circle,
        border: Border.all(color: color, width: 3),
        boxShadow: const [
          BoxShadow(
            color: AppColors.shadow,
            blurRadius: 12,
            offset: Offset(0, 6),
          ),
        ],
      ),
      child: Icon(icon, color: color, size: 28),
    );
  }
}

class _EstadoUbicacion extends StatelessWidget {
  const _EstadoUbicacion({
    required this.distanciaMetros,
    required this.dentroZona,
  });

  final double distanciaMetros;
  final bool dentroZona;

  @override
  Widget build(BuildContext context) {
    final color = dentroZona ? AppColors.greenPrimary : AppColors.burgundy;
    final texto = dentroZona
        ? 'Estas dentro del perimetro permitido.'
        : 'Estas a ${distanciaMetros.round()} m. Acercate a la propiedad.';

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color.withOpacity(0.12),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          Icon(
            dentroZona
                ? Icons.check_circle_rounded
                : Icons.location_searching_rounded,
            color: color,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              texto,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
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
