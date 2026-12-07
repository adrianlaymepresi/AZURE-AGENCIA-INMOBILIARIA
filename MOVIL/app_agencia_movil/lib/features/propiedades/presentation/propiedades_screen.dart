import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart' as gmaps;
import 'package:latlong2/latlong.dart';

import '../../../core/config/app_config.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/map_route_client.dart';
import '../../../core/network/map_search_client.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_empty_state.dart';
import '../../../core/widgets/app_error_dialog.dart';
import '../../../core/widgets/app_input.dart';
import '../data/propiedades_repository.dart';
import '../domain/propiedad.dart';
import 'ruta_propiedad_screen.dart';

class PropiedadesScreen extends StatefulWidget {
  const PropiedadesScreen({
    super.key,
    required this.propiedadesRepository,
  });

  final PropiedadesRepository propiedadesRepository;

  @override
  State<PropiedadesScreen> createState() => _PropiedadesScreenState();
}

class _PropiedadesScreenState extends State<PropiedadesScreen> {
  final _mapController = MapController();
  final _routeClient = MapRouteClient();
  final _searchClient = MapSearchClient();
  final _origenBusquedaController = TextEditingController();
  gmaps.GoogleMapController? _googleMapController;
  LatLng? _origen;
  Propiedad? _destino;
  MapRoute? _rutaPreview;
  String? _origenBusquedaLabel;
  String? _mensajeRuta;
  bool _cargandoUbicacion = false;
  bool _buscandoOrigen = false;
  bool _cargandoRuta = false;
  _ServicioRuta _servicioRuta = _ServicioRuta.openStreetMap;
  int _rutaSolicitud = 0;

  @override
  void initState() {
    super.initState();
    _usarUbicacionActual();
  }

  @override
  void dispose() {
    _googleMapController?.dispose();
    _origenBusquedaController.dispose();
    super.dispose();
  }

  Future<void> _usarUbicacionActual() async {
    setState(() {
      _cargandoUbicacion = true;
    });

    try {
      final servicioActivo = await Geolocator.isLocationServiceEnabled();
      if (!mounted) {
        return;
      }

      if (!servicioActivo) {
        await AppErrorDialog.show(
          context,
          title: 'GPS desactivado',
          message: 'Activa la ubicacion para usar tu posicion actual.',
        );
        return;
      }

      var permiso = await Geolocator.checkPermission();
      if (!mounted) {
        return;
      }

      if (permiso == LocationPermission.denied) {
        permiso = await Geolocator.requestPermission();
      }

      if (!mounted) {
        return;
      }

      if (permiso == LocationPermission.denied ||
          permiso == LocationPermission.deniedForever) {
        await AppErrorDialog.show(
          context,
          title: 'Permiso requerido',
          message: 'Autoriza ubicacion para calcular rutas desde tu posicion.',
        );
        return;
      }

      final posicion = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.bestForNavigation,
          timeLimit: Duration(seconds: 15),
        ),
      );

      if (!mounted) {
        return;
      }

      setState(() {
        _origen = LatLng(posicion.latitude, posicion.longitude);
        _origenBusquedaLabel = 'Ubicacion actual';
      });
      _moverMapa(_origen!);
      _actualizarRutaPreview();
    } catch (_) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'Ubicacion no obtenida',
        message: 'No se pudo obtener tu ubicacion actual.',
      );
    } finally {
      if (mounted) {
        setState(() {
          _cargandoUbicacion = false;
        });
      }
    }
  }

  Future<void> _seleccionarDestino() async {
    final propiedad = await showModalBottomSheet<Propiedad>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.cream,
      builder: (_) => _PropiedadSelectorSheet(
        propiedadesRepository: widget.propiedadesRepository,
      ),
    );

    if (propiedad == null || !mounted) {
      return;
    }

    setState(() {
      _destino = propiedad;
    });
    _moverMapa(LatLng(propiedad.latitud, propiedad.longitud));
    _actualizarRutaPreview();
  }

  Future<void> _buscarOrigenTexto() async {
    final texto = _origenBusquedaController.text.trim();
    if (texto.isEmpty) {
      await AppErrorDialog.show(
        context,
        title: 'Origen requerido',
        message: 'Escribe una calle, zona o referencia para buscar el origen.',
      );
      return;
    }

    setState(() {
      _buscandoOrigen = true;
    });

    try {
      final resultado = await _searchClient.searchOrigin(texto);
      if (!mounted) {
        return;
      }

      setState(() {
        _origen = resultado.point;
        _origenBusquedaLabel = resultado.label;
      });
      _moverMapa(resultado.point);
      _actualizarRutaPreview();
    } on ApiException catch (error) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'Origen no encontrado',
        message: error.message,
      );
    } catch (_) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'Origen no encontrado',
        message: 'No se pudo buscar el origen ingresado.',
      );
    } finally {
      if (mounted) {
        setState(() {
          _buscandoOrigen = false;
        });
      }
    }
  }

  Future<void> _actualizarRutaPreview() async {
    final origen = _origen;
    final destino = _destino;
    final solicitud = ++_rutaSolicitud;

    if (origen == null || destino == null) {
      setState(() {
        _rutaPreview = null;
        _mensajeRuta = null;
      });
      return;
    }

    setState(() {
      _cargandoRuta = true;
      _mensajeRuta = null;
    });

    try {
      final ruta = await _routeClient.getRoute(
        profile: 'driving',
        origin: origen,
        destination: LatLng(destino.latitud, destino.longitud),
      );

      if (!mounted || solicitud != _rutaSolicitud) {
        return;
      }

      setState(() {
        _rutaPreview = ruta;
      });
    } catch (_) {
      if (!mounted || solicitud != _rutaSolicitud) {
        return;
      }

      setState(() {
        _rutaPreview = null;
        _mensajeRuta =
            'No se pudo dibujar la ruta por calles. Puedes abrir Google Maps.';
      });
    } finally {
      if (mounted && solicitud == _rutaSolicitud) {
        setState(() {
          _cargandoRuta = false;
        });
      }
    }
  }

  void _moverMapa(LatLng point) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        _mapController.move(point, 14);
        _googleMapController?.animateCamera(
          gmaps.CameraUpdate.newLatLng(_toGoogleLatLng(point)),
        );
      }
    });
  }

  void _abrirAccionRuta() {
    final origen = _origen;
    final destino = _destino;

    if (origen == null || destino == null) {
      return;
    }

    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => RutaPropiedadScreen(
          origen: origen,
          destino: RutaDestino.fromPropiedad(destino),
          servicioInicial: _servicioRuta == _ServicioRuta.googleMaps
              ? ServicioMapaRuta.googleMaps
              : ServicioMapaRuta.openStreetMap,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final origen = _origen;
    final destino = _destino;
    final destinoPoint = destino == null
        ? null
        : LatLng(destino.latitud, destino.longitud);
    final center = origen ?? destinoPoint ?? const LatLng(-19.0333, -65.2627);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Propiedades'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(18),
          children: [
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: AppColors.greenDark,
                borderRadius: BorderRadius.circular(24),
              ),
              child: Text(
                'Elige origen y destino para calcular ruta hacia una propiedad.',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: AppColors.cream,
                      fontWeight: FontWeight.w800,
                    ),
              ),
            ),
            const SizedBox(height: 14),
            _ResumenRutaCard(
              title: 'Origen',
              value: origen == null
                  ? 'Usando ubicacion actual...'
                  : _origenBusquedaLabel ??
                      '${origen.latitude.toStringAsFixed(5)}, ${origen.longitude.toStringAsFixed(5)}',
              icon: Icons.my_location_rounded,
              color: AppColors.burgundy,
              action: TextButton.icon(
                onPressed: _cargandoUbicacion ? null : _usarUbicacionActual,
                icon: const Icon(Icons.gps_fixed_rounded),
                label: const Text('Actual'),
              ),
            ),
            const SizedBox(height: 10),
            AppInput(
              label: 'Buscar origen',
              hintText: 'Ejemplo: Honduras 102, Sucre',
              controller: _origenBusquedaController,
              textInputAction: TextInputAction.search,
              onFieldSubmitted: (_) => _buscarOrigenTexto(),
              prefixIcon: const Icon(Icons.search_rounded),
              suffixIcon: IconButton(
                onPressed: _buscandoOrigen ? null : _buscarOrigenTexto,
                icon: _buscandoOrigen
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(Icons.near_me_rounded),
              ),
            ),
            const SizedBox(height: 10),
            _ResumenRutaCard(
              title: 'Destino',
              value: destino?.tituloPropiedad ?? 'Selecciona una propiedad',
              icon: Icons.home_work_rounded,
              color: AppColors.greenPrimary,
              action: TextButton.icon(
                onPressed: _seleccionarDestino,
                icon: const Icon(Icons.search_rounded),
                label: const Text('Buscar'),
              ),
            ),
            if (destino != null) ...[
              const SizedBox(height: 6),
              Text(
                destino.esColocadorActual
                    ? 'Esta propiedad esta asignada a ti como colocador.'
                    : 'Esta propiedad pertenece a otro colocador.',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: destino.esColocadorActual
                          ? AppColors.greenPrimary
                          : AppColors.burgundy,
                      fontWeight: FontWeight.w800,
                    ),
              ),
            ],
            const SizedBox(height: 14),
            _ServicioRutaSelector(
              value: _servicioRuta,
              onChanged: (value) {
                setState(() {
                  _servicioRuta = value;
                });
              },
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 300,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(22),
                child: _servicioRuta == _ServicioRuta.googleMaps
                    ? _GooglePreviewMap(
                        center: center,
                        origen: origen,
                        destino: destinoPoint,
                        route: _rutaPreview,
                        onMapCreated: (controller) {
                          _googleMapController = controller;
                        },
                        onOrigenChanged: (point) {
                          setState(() {
                            _origen = point;
                            _origenBusquedaLabel =
                                'Origen seleccionado manualmente';
                          });
                          _actualizarRutaPreview();
                        },
                      )
                    : _OpenStreetPreviewMap(
                        mapController: _mapController,
                        center: center,
                        origen: origen,
                        destino: destinoPoint,
                        route: _rutaPreview,
                        onOrigenChanged: (point) {
                          setState(() {
                            _origen = point;
                            _origenBusquedaLabel =
                                'Origen seleccionado manualmente';
                          });
                          _actualizarRutaPreview();
                        },
                      ),
              ),
            ),
            const SizedBox(height: 12),
            if (_cargandoRuta)
              const LinearProgressIndicator(minHeight: 3)
            else if (_rutaPreview != null)
              _RutaPreviewInfo(route: _rutaPreview!)
            else if (_mensajeRuta != null)
              Text(
                _mensajeRuta!,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppColors.burgundy,
                      fontWeight: FontWeight.w700,
                    ),
              ),
            const SizedBox(height: 8),
            Text(
              'Puedes tocar el mapa para cambiar el origen manualmente.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.textSecondary,
                  ),
            ),
            const SizedBox(height: 18),
            AppButton(
              label: _servicioRuta == _ServicioRuta.googleMaps
                  ? 'Ver ruta con Google Maps'
                  : 'Ver ruta en OpenStreetMap',
              onPressed:
                  origen == null || destino == null
                      ? null
                      : _abrirAccionRuta,
              icon: Icon(
                _servicioRuta == _ServicioRuta.googleMaps
                    ? Icons.map_rounded
                    : Icons.route_rounded,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

enum _ServicioRuta { openStreetMap, googleMaps }

class _ServicioRutaSelector extends StatelessWidget {
  const _ServicioRutaSelector({
    required this.value,
    required this.onChanged,
  });

  final _ServicioRuta value;
  final ValueChanged<_ServicioRuta> onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Expanded(
            child: _ServicioRutaButton(
              label: 'OpenStreetMap',
              icon: Icons.layers_rounded,
              selected: value == _ServicioRuta.openStreetMap,
              onTap: () => onChanged(_ServicioRuta.openStreetMap),
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _ServicioRutaButton(
              label: 'Google Maps',
              icon: Icons.map_rounded,
              selected: value == _ServicioRuta.googleMaps,
              onTap: () => onChanged(_ServicioRuta.googleMaps),
            ),
          ),
        ],
      ),
    );
  }
}

class _ServicioRutaButton extends StatelessWidget {
  const _ServicioRutaButton({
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
      borderRadius: BorderRadius.circular(14),
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? AppColors.greenSoft : Colors.transparent,
          borderRadius: BorderRadius.circular(14),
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

class _RutaPreviewInfo extends StatelessWidget {
  const _RutaPreviewInfo({
    required this.route,
  });

  final MapRoute route;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.greenSoft,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          const Icon(Icons.directions_car_rounded, color: AppColors.greenDark),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'Ruta por calles: ${_formatDistance(route.distanceMeters)} - ${_formatDuration(route.durationSeconds)} aprox.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppColors.greenDark,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}

class _OpenStreetPreviewMap extends StatelessWidget {
  const _OpenStreetPreviewMap({
    required this.mapController,
    required this.center,
    required this.origen,
    required this.destino,
    required this.route,
    required this.onOrigenChanged,
  });

  final MapController mapController;
  final LatLng center;
  final LatLng? origen;
  final LatLng? destino;
  final MapRoute? route;
  final ValueChanged<LatLng> onOrigenChanged;

  @override
  Widget build(BuildContext context) {
    return FlutterMap(
      mapController: mapController,
      options: MapOptions(
        initialCenter: center,
        initialZoom: 14,
        onTap: (_, point) => onOrigenChanged(point),
      ),
      children: [
        TileLayer(
          urlTemplate: AppConfig.mapTileUrlTemplate,
          userAgentPackageName: AppConfig.mapUserAgentPackageName,
        ),
        if (route != null)
          PolylineLayer(
            polylines: [
              Polyline(
                points: route!.points,
                color: AppColors.greenPrimary,
                strokeWidth: 5,
              ),
            ],
          ),
        MarkerLayer(
          markers: [
            if (origen != null)
              Marker(
                point: origen!,
                width: 50,
                height: 50,
                child: const _MapMarker(
                  icon: Icons.person_pin_circle_rounded,
                  color: AppColors.burgundy,
                ),
              ),
            if (destino != null)
              Marker(
                point: destino!,
                width: 50,
                height: 50,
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

class _GooglePreviewMap extends StatelessWidget {
  const _GooglePreviewMap({
    required this.center,
    required this.origen,
    required this.destino,
    required this.route,
    required this.onMapCreated,
    required this.onOrigenChanged,
  });

  final LatLng center;
  final LatLng? origen;
  final LatLng? destino;
  final MapRoute? route;
  final ValueChanged<gmaps.GoogleMapController> onMapCreated;
  final ValueChanged<LatLng> onOrigenChanged;

  @override
  Widget build(BuildContext context) {
    return gmaps.GoogleMap(
      initialCameraPosition: gmaps.CameraPosition(
        target: _toGoogleLatLng(center),
        zoom: 14,
      ),
      myLocationButtonEnabled: false,
      zoomControlsEnabled: false,
      mapToolbarEnabled: false,
      onMapCreated: onMapCreated,
      onTap: (point) => onOrigenChanged(
        LatLng(point.latitude, point.longitude),
      ),
      markers: {
        if (origen != null)
          gmaps.Marker(
            markerId: const gmaps.MarkerId('origen'),
            position: _toGoogleLatLng(origen!),
            infoWindow: const gmaps.InfoWindow(title: 'Origen'),
            icon: gmaps.BitmapDescriptor.defaultMarkerWithHue(
              gmaps.BitmapDescriptor.hueRose,
            ),
          ),
        if (destino != null)
          gmaps.Marker(
            markerId: const gmaps.MarkerId('destino'),
            position: _toGoogleLatLng(destino!),
            infoWindow: const gmaps.InfoWindow(title: 'Propiedad'),
            icon: gmaps.BitmapDescriptor.defaultMarkerWithHue(
              gmaps.BitmapDescriptor.hueGreen,
            ),
          ),
      },
      polylines: {
        if (route != null)
          gmaps.Polyline(
            polylineId: const gmaps.PolylineId('ruta-preview'),
            points: route!.points.map(_toGoogleLatLng).toList(),
            color: AppColors.greenPrimary,
            width: 5,
          ),
      },
    );
  }
}

class _ResumenRutaCard extends StatelessWidget {
  const _ResumenRutaCard({
    required this.title,
    required this.value,
    required this.icon,
    required this.color,
    required this.action,
  });

  final String title;
  final String value;
  final IconData icon;
  final Color color;
  final Widget action;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Icon(icon, color: color),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w800,
                      ),
                ),
                const SizedBox(height: 2),
                Text(
                  value,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w800,
                      ),
                ),
              ],
            ),
          ),
          action,
        ],
      ),
    );
  }
}

class _PropiedadSelectorSheet extends StatefulWidget {
  const _PropiedadSelectorSheet({
    required this.propiedadesRepository,
  });

  final PropiedadesRepository propiedadesRepository;

  @override
  State<_PropiedadSelectorSheet> createState() =>
      _PropiedadSelectorSheetState();
}

class _PropiedadSelectorSheetState extends State<_PropiedadSelectorSheet> {
  final _busquedaController = TextEditingController();
  late Future<PropiedadesPaginadas> _future;
  int _pagina = 1;

  @override
  void initState() {
    super.initState();
    _future = _cargar();
  }

  @override
  void dispose() {
    _busquedaController.dispose();
    super.dispose();
  }

  Future<PropiedadesPaginadas> _cargar() {
    return widget.propiedadesRepository.listarPropiedadesMovil(
      pagina: _pagina,
      busqueda: _busquedaController.text.trim(),
    );
  }

  void _recargar({int? pagina}) {
    setState(() {
      _pagina = pagina ?? _pagina;
      _future = _cargar();
    });
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.86,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        builder: (context, scrollController) {
          return Padding(
            padding: EdgeInsets.only(
              left: 18,
              right: 18,
              top: 18,
              bottom: MediaQuery.of(context).viewInsets.bottom + 18,
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Seleccionar propiedad',
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              color: AppColors.greenDark,
                              fontWeight: FontWeight.w900,
                            ),
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close_rounded),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                AppInput(
                  label: 'Buscar propiedad',
                  hintText: 'Codigo, titulo o direccion',
                  controller: _busquedaController,
                  textInputAction: TextInputAction.search,
                  onFieldSubmitted: (_) => _recargar(pagina: 1),
                  suffixIcon: IconButton(
                    onPressed: () => _recargar(pagina: 1),
                    icon: const Icon(Icons.search_rounded),
                  ),
                ),
                const SizedBox(height: 12),
                Expanded(
                  child: FutureBuilder<PropiedadesPaginadas>(
                    future: _future,
                    builder: (context, snapshot) {
                      if (snapshot.connectionState == ConnectionState.waiting) {
                        return const Center(child: CircularProgressIndicator());
                      }

                      if (snapshot.hasError) {
                        return const AppEmptyState(
                          icon: Icons.wifi_off_rounded,
                          title: 'No se pudieron cargar propiedades',
                          message: 'Revisa la conexion con el backend.',
                        );
                      }

                      final data = snapshot.data;
                      final propiedades = data?.registros ?? [];

                      if (propiedades.isEmpty) {
                        return const AppEmptyState(
                          icon: Icons.home_work_outlined,
                          title: 'Sin propiedades',
                          message:
                              'No hay propiedades con ubicacion para calcular ruta.',
                        );
                      }

                      return Column(
                        children: [
                          Expanded(
                            child: ListView.separated(
                              controller: scrollController,
                              itemCount: propiedades.length,
                              separatorBuilder: (_, _) =>
                                  const SizedBox(height: 8),
                              itemBuilder: (context, index) {
                                final propiedad = propiedades[index];

                                return ListTile(
                                  tileColor: propiedad.esColocadorActual
                                      ? AppColors.sky
                                      : AppColors.creamStrong,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(16),
                                  ),
                                  title: Text(propiedad.tituloPropiedad),
                                  subtitle: Text(
                                    '${propiedad.codigoPropiedad} - ${propiedad.direccion}',
                                  ),
                                  trailing: Chip(
                                    label: Text(
                                      propiedad.esColocadorActual
                                          ? 'Colocador'
                                          : 'Otro asesor',
                                    ),
                                  ),
                                  onTap: () =>
                                      Navigator.of(context).pop(propiedad),
                                );
                              },
                            ),
                          ),
                          if (data != null)
                            Row(
                              children: [
                                IconButton(
                                  onPressed: data.paginacion.tieneAnterior
                                      ? () => _recargar(pagina: _pagina - 1)
                                      : null,
                                  icon: const Icon(Icons.chevron_left_rounded),
                                ),
                                Expanded(
                                  child: Text(
                                    'Pagina ${data.paginacion.pagina} de ${data.paginacion.totalPaginas}',
                                    textAlign: TextAlign.center,
                                  ),
                                ),
                                IconButton(
                                  onPressed: data.paginacion.tieneSiguiente
                                      ? () => _recargar(pagina: _pagina + 1)
                                      : null,
                                  icon: const Icon(Icons.chevron_right_rounded),
                                ),
                              ],
                            ),
                        ],
                      );
                    },
                  ),
                ),
              ],
            ),
          );
        },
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

gmaps.LatLng _toGoogleLatLng(LatLng point) {
  return gmaps.LatLng(point.latitude, point.longitude);
}
