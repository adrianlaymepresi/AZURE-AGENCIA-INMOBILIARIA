import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart' as gmaps;
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/config/app_config.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/network/map_route_client.dart';
import '../../../core/widgets/app_error_dialog.dart';
import '../domain/propiedad.dart';

enum ServicioMapaRuta { openStreetMap, googleMaps }

class RutaPropiedadScreen extends StatefulWidget {
  const RutaPropiedadScreen({
    super.key,
    required this.origen,
    required this.destino,
    this.servicioInicial = ServicioMapaRuta.openStreetMap,
  });

  final LatLng origen;
  final RutaDestino destino;
  final ServicioMapaRuta servicioInicial;

  @override
  State<RutaPropiedadScreen> createState() => _RutaPropiedadScreenState();
}

class RutaDestino {
  const RutaDestino({
    required this.titulo,
    required this.direccion,
    required this.latitud,
    required this.longitud,
  });

  final String titulo;
  final String direccion;
  final double latitud;
  final double longitud;

  factory RutaDestino.fromPropiedad(Propiedad propiedad) {
    return RutaDestino(
      titulo: propiedad.tituloPropiedad,
      direccion: propiedad.direccion,
      latitud: propiedad.latitud,
      longitud: propiedad.longitud,
    );
  }
}

class _RutaPropiedadScreenState extends State<RutaPropiedadScreen> {
  final _routeClient = MapRouteClient();
  late final Future<_RutasCalculadas> _future;
  gmaps.GoogleMapController? _googleMapController;
  late ServicioMapaRuta _servicioMapa;
  bool _mostrarAuto = true;
  bool _mostrarCaminando = true;

  @override
  void initState() {
    super.initState();
    _servicioMapa = widget.servicioInicial;
    _future = _cargarRutas();
  }

  @override
  void dispose() {
    _googleMapController?.dispose();
    super.dispose();
  }

  Future<_RutasCalculadas> _cargarRutas() async {
    final destino = LatLng(widget.destino.latitud, widget.destino.longitud);
    final auto = await _obtenerRutaSegura('driving', destino);
    final caminando = await _obtenerRutaSegura('foot', destino);

    return _RutasCalculadas(auto: auto, caminando: caminando);
  }

  Future<MapRoute?> _obtenerRutaSegura(String profile, LatLng destino) async {
    try {
      return await _routeClient.getRoute(
        profile: profile,
        origin: widget.origen,
        destination: destino,
      );
    } catch (_) {
      return null;
    }
  }

  Future<void> _abrirGoogleMaps() async {
    final uri = Uri.https(
      'www.google.com',
      '/maps/dir/',
      {
        'api': '1',
        'origin': '${widget.origen.latitude},${widget.origen.longitude}',
        'destination':
            '${widget.destino.latitud},${widget.destino.longitud}',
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
    final destino = LatLng(widget.destino.latitud, widget.destino.longitud);
    final center = LatLng(
      (widget.origen.latitude + destino.latitude) / 2,
      (widget.origen.longitude + destino.longitude) / 2,
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Ruta'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
      ),
      body: SafeArea(
        child: FutureBuilder<_RutasCalculadas>(
          future: _future,
          builder: (context, snapshot) {
            final rutas = snapshot.data ?? _RutasCalculadas.vacias();

            if (snapshot.connectionState == ConnectionState.waiting) {
              return const Center(child: CircularProgressIndicator());
            }

            return Column(
              children: [
                Expanded(
                  child: _servicioMapa == ServicioMapaRuta.googleMaps
                      ? _GoogleRutaMap(
                          origen: widget.origen,
                          destino: destino,
                          center: center,
                          rutas: rutas,
                          mostrarAuto: _mostrarAuto,
                          mostrarCaminando: _mostrarCaminando,
                          onMapCreated: (controller) {
                            _googleMapController = controller;
                          },
                        )
                      : _OpenStreetRutaMap(
                          origen: widget.origen,
                          destino: destino,
                          center: center,
                          rutas: rutas,
                          mostrarAuto: _mostrarAuto,
                          mostrarCaminando: _mostrarCaminando,
                        ),
                ),
                _RutaPanel(
                  propiedad: widget.destino,
                  servicioMapa: _servicioMapa,
                  auto: rutas.auto,
                  caminando: rutas.caminando,
                  tieneRutas: rutas.tieneRutas,
                  mostrarAuto: _mostrarAuto,
                  mostrarCaminando: _mostrarCaminando,
                  onCambiarServicio: (value) {
                    setState(() {
                      _servicioMapa = value;
                    });
                  },
                  onToggleAuto: rutas.auto == null
                      ? null
                      : (value) {
                          setState(() {
                            _mostrarAuto = value;
                          });
                        },
                  onToggleCaminando: rutas.caminando == null
                      ? null
                      : (value) {
                          setState(() {
                            _mostrarCaminando = value;
                          });
                        },
                  onAbrirGoogleMaps: () {
                    _abrirGoogleMaps();
                  },
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _OpenStreetRutaMap extends StatelessWidget {
  const _OpenStreetRutaMap({
    required this.origen,
    required this.destino,
    required this.center,
    required this.rutas,
    required this.mostrarAuto,
    required this.mostrarCaminando,
  });

  final LatLng origen;
  final LatLng destino;
  final LatLng center;
  final _RutasCalculadas rutas;
  final bool mostrarAuto;
  final bool mostrarCaminando;

  @override
  Widget build(BuildContext context) {
    return FlutterMap(
      options: MapOptions(
        initialCenter: center,
        initialZoom: 13,
      ),
      children: [
        TileLayer(
          urlTemplate: AppConfig.mapTileUrlTemplate,
          userAgentPackageName: AppConfig.mapUserAgentPackageName,
        ),
        PolylineLayer(
          polylines: [
            if (mostrarAuto && rutas.auto != null)
              Polyline(
                points: rutas.auto!.points,
                color: AppColors.greenPrimary,
                strokeWidth: 5,
              ),
            if (mostrarCaminando && rutas.caminando != null)
              Polyline(
                points: rutas.caminando!.points,
                color: AppColors.burgundy,
                strokeWidth: 4,
              ),
          ],
        ),
        MarkerLayer(
          markers: [
            Marker(
              point: origen,
              width: 52,
              height: 52,
              child: const _MapMarker(
                icon: Icons.person_pin_circle_rounded,
                color: AppColors.burgundy,
              ),
            ),
            Marker(
              point: destino,
              width: 52,
              height: 52,
              child: const _MapMarker(
                icon: Icons.home_work_rounded,
                color: AppColors.greenDark,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _GoogleRutaMap extends StatelessWidget {
  const _GoogleRutaMap({
    required this.origen,
    required this.destino,
    required this.center,
    required this.rutas,
    required this.mostrarAuto,
    required this.mostrarCaminando,
    required this.onMapCreated,
  });

  final LatLng origen;
  final LatLng destino;
  final LatLng center;
  final _RutasCalculadas rutas;
  final bool mostrarAuto;
  final bool mostrarCaminando;
  final ValueChanged<gmaps.GoogleMapController> onMapCreated;

  @override
  Widget build(BuildContext context) {
    return gmaps.GoogleMap(
      initialCameraPosition: gmaps.CameraPosition(
        target: _toGoogleLatLng(center),
        zoom: 13,
      ),
      myLocationButtonEnabled: false,
      zoomControlsEnabled: false,
      mapToolbarEnabled: false,
      markers: {
        gmaps.Marker(
          markerId: const gmaps.MarkerId('origen'),
          position: _toGoogleLatLng(origen),
          infoWindow: const gmaps.InfoWindow(title: 'Origen'),
          icon: gmaps.BitmapDescriptor.defaultMarkerWithHue(
            gmaps.BitmapDescriptor.hueRose,
          ),
        ),
        gmaps.Marker(
          markerId: const gmaps.MarkerId('destino'),
          position: _toGoogleLatLng(destino),
          infoWindow: const gmaps.InfoWindow(title: 'Propiedad'),
          icon: gmaps.BitmapDescriptor.defaultMarkerWithHue(
            gmaps.BitmapDescriptor.hueGreen,
          ),
        ),
      },
      polylines: {
        if (mostrarAuto && rutas.auto != null)
          gmaps.Polyline(
            polylineId: const gmaps.PolylineId('auto'),
            points: rutas.auto!.points.map(_toGoogleLatLng).toList(),
            color: AppColors.greenPrimary,
            width: 5,
          ),
        if (mostrarCaminando && rutas.caminando != null)
          gmaps.Polyline(
            polylineId: const gmaps.PolylineId('caminando'),
            points: rutas.caminando!.points.map(_toGoogleLatLng).toList(),
            color: AppColors.burgundy,
            width: 4,
          ),
      },
      onMapCreated: onMapCreated,
    );
  }

  gmaps.LatLng _toGoogleLatLng(LatLng point) {
    return gmaps.LatLng(point.latitude, point.longitude);
  }
}

class _SelectorServicioRuta extends StatelessWidget {
  const _SelectorServicioRuta({
    required this.value,
    required this.onChanged,
  });

  final ServicioMapaRuta value;
  final ValueChanged<ServicioMapaRuta> onChanged;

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
            child: _BotonServicioRuta(
              label: 'OSM',
              icon: Icons.layers_rounded,
              selected: value == ServicioMapaRuta.openStreetMap,
              onTap: () => onChanged(ServicioMapaRuta.openStreetMap),
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _BotonServicioRuta(
              label: 'Google Maps',
              icon: Icons.map_rounded,
              selected: value == ServicioMapaRuta.googleMaps,
              onTap: () => onChanged(ServicioMapaRuta.googleMaps),
            ),
          ),
        ],
      ),
    );
  }
}

class _BotonServicioRuta extends StatelessWidget {
  const _BotonServicioRuta({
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

class _RutaPanel extends StatelessWidget {
  const _RutaPanel({
    required this.propiedad,
    required this.servicioMapa,
    required this.auto,
    required this.caminando,
    required this.tieneRutas,
    required this.mostrarAuto,
    required this.mostrarCaminando,
    required this.onCambiarServicio,
    required this.onToggleAuto,
    required this.onToggleCaminando,
    required this.onAbrirGoogleMaps,
  });

  final RutaDestino propiedad;
  final ServicioMapaRuta servicioMapa;
  final MapRoute? auto;
  final MapRoute? caminando;
  final bool tieneRutas;
  final bool mostrarAuto;
  final bool mostrarCaminando;
  final ValueChanged<ServicioMapaRuta> onCambiarServicio;
  final ValueChanged<bool>? onToggleAuto;
  final ValueChanged<bool>? onToggleCaminando;
  final VoidCallback onAbrirGoogleMaps;

  @override
  Widget build(BuildContext context) {
    return Container(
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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            propiedad.titulo,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: AppColors.textPrimary,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 4),
          Text(
            propiedad.direccion,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: AppColors.textSecondary,
                ),
          ),
          const SizedBox(height: 10),
          _SelectorServicioRuta(
            value: servicioMapa,
            onChanged: onCambiarServicio,
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _RouteToggle(
                  label: 'Auto',
                  color: AppColors.greenPrimary,
                  route: auto,
                  selected: mostrarAuto,
                  onChanged: onToggleAuto,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _RouteToggle(
                  label: 'Caminando',
                  color: AppColors.burgundy,
                  route: caminando,
                  selected: mostrarCaminando,
                  onChanged: onToggleCaminando,
                ),
              ),
            ],
          ),
          if (!tieneRutas) ...[
            const SizedBox(height: 10),
            Text(
              'No se pudo calcular la ruta por calles con el servicio gratuito. El mapa mantiene origen y destino para que puedas abrir Google Maps.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.burgundy,
                    fontWeight: FontWeight.w700,
                  ),
            ),
          ],
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: onAbrirGoogleMaps,
              icon: const Icon(Icons.map_rounded),
              label: const Text('Abrir ruta en Google Maps'),
            ),
          ),
        ],
      ),
    );
  }
}

class _RouteToggle extends StatelessWidget {
  const _RouteToggle({
    required this.label,
    required this.color,
    required this.route,
    required this.selected,
    required this.onChanged,
  });

  final String label;
  final Color color;
  final MapRoute? route;
  final bool selected;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final available = route != null;

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: available && onChanged != null
          ? () => onChanged!(!selected)
          : null,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected && available ? color.withOpacity(0.14) : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: selected && available ? color : AppColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.route_rounded, color: color, size: 18),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    label,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          color: color,
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                ),
                Switch(
                  value: selected && available,
                  onChanged: available ? onChanged : null,
                ),
              ],
            ),
            Text(
              available
                  ? '${_formatDistance(route!.distanceMeters)} - ${_formatDuration(route!.durationSeconds)}'
                  : 'No disponible',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.textSecondary,
                  ),
            ),
          ],
        ),
      ),
    );
  }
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

class _RutasCalculadas {
  const _RutasCalculadas({
    required this.auto,
    required this.caminando,
  });

  factory _RutasCalculadas.vacias() {
    return const _RutasCalculadas(auto: null, caminando: null);
  }

  final MapRoute? auto;
  final MapRoute? caminando;

  bool get tieneRutas => auto != null || caminando != null;
}

String _formatDistance(double meters) {
  if (meters >= 1000) {
    return '${(meters / 1000).toStringAsFixed(1)} km';
  }

  return '${meters.round()} m';
}

String _formatDuration(double seconds) {
  final minutes = (seconds / 60).round();
  if (minutes < 60) {
    return '$minutes min';
  }

  final hours = minutes ~/ 60;
  final rest = minutes % 60;
  return '${hours}h ${rest}m';
}
