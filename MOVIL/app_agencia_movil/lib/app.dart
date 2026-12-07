import 'dart:async';

import 'package:flutter/material.dart';

import 'core/config/app_config.dart';
import 'core/constants/app_routes.dart';
import 'core/constants/app_texts.dart';
import 'core/network/api_client.dart';
import 'core/storage/secure_storage_service.dart';
import 'core/theme/app_theme.dart';
import 'core/utils/date_utils.dart';
import 'core/widgets/app_card.dart';
import 'core/widgets/app_empty_state.dart';
import 'core/widgets/app_loading.dart';
import 'features/auth/data/auth_repository.dart';
import 'features/auth/data/auth_service.dart';
import 'features/auth/domain/usuario_sesion.dart';
import 'features/auth/presentation/login_screen.dart';
import 'features/dashboard/presentation/dashboard_screen.dart';
import 'features/notificaciones/data/servicio_notificaciones_citas.dart';
import 'features/perfil/data/perfil_repository.dart';
import 'features/perfil/data/perfil_service.dart';
import 'features/propiedades/data/propiedades_repository.dart';
import 'features/propiedades/data/propiedades_service.dart';
import 'features/visitas/data/visitas_repository.dart';
import 'features/visitas/data/visitas_service.dart';
import 'features/visitas/presentation/detalle_visita_screen.dart';

class App extends StatefulWidget {
  const App({super.key});

  @override
  State<App> createState() => _AppState();
}

class _AppState extends State<App> with WidgetsBindingObserver {
  final GlobalKey<NavigatorState> _navigatorKey = GlobalKey<NavigatorState>();

  late final SecureStorageService _secureStorageService;
  late final ApiClient _apiClient;
  late final AuthRepository _authRepository;
  late final PerfilRepository _perfilRepository;
  late final VisitasRepository _visitasRepository;
  late final PropiedadesRepository _propiedadesRepository;
  late final ServicioNotificacionesCitas _notificacionesCitas;

  UsuarioSesion? _sesionActual;
  bool _inicializando = true;
  String? _mensajeInicio;
  String? _idCitaPendienteNotificacion;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _secureStorageService = SecureStorageService();
    _apiClient = ApiClient(
      secureStorageService: _secureStorageService,
      onSessionExpired: _manejarSesionExpirada,
    );
    _authRepository = AuthRepository(
      authService: AuthService(apiClient: _apiClient),
      secureStorageService: _secureStorageService,
    );
    _perfilRepository = PerfilRepository(
      perfilService: PerfilService(apiClient: _apiClient),
      secureStorageService: _secureStorageService,
    );
    _visitasRepository = VisitasRepository(
      visitasService: VisitasService(apiClient: _apiClient),
    );
    _propiedadesRepository = PropiedadesRepository(
      propiedadesService: PropiedadesService(apiClient: _apiClient),
    );
    _notificacionesCitas = ServicioNotificacionesCitas.instancia;
    _notificacionesCitas.configurarManejadorSeleccion(
      _manejarSeleccionNotificacion,
    );
    unawaited(_inicializarNotificacionesSeguras());
    _restaurarSesion();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _sesionActual != null) {
      unawaited(_sincronizarRecordatoriosProximos());
    }
  }

  Future<void> _restaurarSesion() async {
    if (!AppConfig.isApiBaseUrlConfigured) {
      setState(() {
        _inicializando = false;
      });
      return;
    }

    try {
      final sesion = await _authRepository.restaurarSesion();

      if (!mounted) {
        return;
      }

      setState(() {
        _sesionActual = sesion;
        _mensajeInicio = null;
        _inicializando = false;
      });
      await _sincronizarRecordatoriosProximos();
      await _abrirCitaPendienteSiExiste();
    } catch (error) {
      await _cancelarNotificacionesSeguras();

      if (!mounted) {
        return;
      }

      setState(() {
        _mensajeInicio = 'No se pudo restaurar la sesion actual.';
        _inicializando = false;
      });
    }
  }

  Future<void> _iniciarSesion(String usuario, String contrasenia) async {
    final sesionAutenticada = await _authRepository.iniciarSesion(
      nombreUsuario: usuario,
      contrasenia: contrasenia,
    );

    if (!mounted) {
      return;
    }

    setState(() {
      _sesionActual = sesionAutenticada.usuario;
      _mensajeInicio = null;
    });
    await _sincronizarRecordatoriosProximos();
    await _abrirCitaPendienteSiExiste();
  }

  Future<void> _cerrarSesion() async {
    try {
      await _authRepository.cerrarSesion();
    } finally {
      await _cancelarNotificacionesSeguras();
    }

    if (!mounted) {
      return;
    }

    setState(() {
      _sesionActual = null;
    });
  }

  Future<void> _manejarSesionExpirada() async {
    await _cancelarNotificacionesSeguras();

    if (!mounted) {
      return;
    }

    setState(() {
      _sesionActual = null;
      _mensajeInicio = 'Tu sesion expiro. Inicia sesion nuevamente.';
    });
  }

  void _actualizarSesion(UsuarioSesion sesion) {
    if (!mounted) {
      return;
    }

    setState(() {
      _sesionActual = sesion;
    });
  }

  Future<void> _sincronizarRecordatoriosProximos() async {
    if (_sesionActual == null) {
      return;
    }

    try {
      final hoy = DateTime.parse(AppDateUtils.todayLaPazIsoDate());
      final hasta = hoy.add(const Duration(days: 7));
      final visitas = await _visitasRepository.listarCalendarioMovil(
        fechaDesde: _fechaIso(hoy),
        fechaHasta: _fechaIso(hasta),
      );
      await _notificacionesCitas.sincronizarRecordatorios(visitas);
    } catch (_) {
      return;
    }
  }

  Future<void> _inicializarNotificacionesSeguras() async {
    try {
      await _notificacionesCitas.inicializar();
    } catch (_) {
      return;
    }
  }

  Future<void> _cancelarNotificacionesSeguras() async {
    try {
      await _notificacionesCitas.cancelarTodasLasNotificacionesDelUsuario();
    } catch (_) {
      return;
    }
  }

  Future<void> _manejarSeleccionNotificacion(String idCita) async {
    if (_sesionActual == null) {
      _idCitaPendienteNotificacion = idCita;
      return;
    }

    try {
      final visita = await _visitasRepository.obtenerVisitaMovil(idCita);
      final navigator = _navigatorKey.currentState;
      if (navigator == null) {
        _idCitaPendienteNotificacion = idCita;
        return;
      }

      await navigator.push(
        MaterialPageRoute<void>(
          builder: (_) => DetalleVisitaScreen(visita: visita),
        ),
      );
    } catch (_) {
      return;
    }
  }

  Future<void> _abrirCitaPendienteSiExiste() async {
    final idCita = _idCitaPendienteNotificacion;
    if (idCita == null) {
      return;
    }

    _idCitaPendienteNotificacion = null;
    await _manejarSeleccionNotificacion(idCita);
  }

  String _fechaIso(DateTime fecha) {
    return '${fecha.year.toString().padLeft(4, '0')}-'
        '${fecha.month.toString().padLeft(2, '0')}-'
        '${fecha.day.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      navigatorKey: _navigatorKey,
      title: AppTexts.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      initialRoute: AppRoutes.root,
      onGenerateRoute: (settings) {
        switch (settings.name) {
          case AppRoutes.login:
            return MaterialPageRoute<void>(
              builder: (_) => LoginScreen(
                onSubmit: _iniciarSesion,
              ),
              settings: settings,
            );
          case AppRoutes.dashboard:
            return MaterialPageRoute<void>(
              builder: (_) => DashboardScreen(
                sesion: _sesionActual,
                visitasRepository: _visitasRepository,
                propiedadesRepository: _propiedadesRepository,
                perfilRepository: _perfilRepository,
                onSessionUpdated: _actualizarSesion,
                onLogout: _cerrarSesion,
              ),
              settings: settings,
            );
          case AppRoutes.root:
          default:
            return MaterialPageRoute<void>(
              builder: (_) => _buildHome(),
              settings: settings,
            );
        }
      },
    );
  }

  Widget _buildHome() {
    if (_inicializando) {
      return const Scaffold(
        body: AppLoading(
          message: AppTexts.initializingSession,
        ),
      );
    }

    if (!AppConfig.isApiBaseUrlConfigured) {
      return const _ConfigScreen();
    }

    if (_sesionActual == null) {
      return LoginScreen(
        onSubmit: _iniciarSesion,
        initialMessage: _mensajeInicio,
      );
    }

    return DashboardScreen(
      sesion: _sesionActual,
      visitasRepository: _visitasRepository,
      propiedadesRepository: _propiedadesRepository,
      perfilRepository: _perfilRepository,
      onSessionUpdated: _actualizarSesion,
      onLogout: _cerrarSesion,
    );
  }
}

class _ConfigScreen extends StatelessWidget {
  const _ConfigScreen();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const AppCard(
                    padding: EdgeInsets.all(24),
                    child: AppEmptyState(
                      icon: Icons.settings_ethernet_rounded,
                      title: 'API_BASE_URL no esta configurada',
                      message:
                          'Ejecuta o compila la app usando --dart-define=API_BASE_URL para conectar el backend NestJS.',
                    ),
                  ),
                  const SizedBox(height: 16),
                  AppCard(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Configuracion esperada',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'La URL base debe terminar en /api y apuntar al backend que corre en tu laptop o en produccion.',
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                        const SizedBox(height: 12),
                        SelectableText(
                          'flutter run --dart-define=API_BASE_URL=http://TU_IP_LOCAL:3001/api',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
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
