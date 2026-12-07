import 'dart:async';
import 'dart:io';
import 'dart:ui';

import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:timezone/data/latest_all.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz;

import '../../../core/utils/date_utils.dart';
import '../../visitas/domain/reglas_asistencia.dart';
import '../../visitas/domain/visita.dart';

class EstadoPermisosNotificaciones {
  const EstadoPermisosNotificaciones({
    required this.notificacionesPermitidas,
    required this.alarmasExactasPermitidas,
  });

  final bool notificacionesPermitidas;
  final bool alarmasExactasPermitidas;
}

class ServicioNotificacionesCitas {
  ServicioNotificacionesCitas._();

  static final ServicioNotificacionesCitas instancia =
      ServicioNotificacionesCitas._();

  static const String _canalId = 'legacy_prime_citas';
  static const String _canalNombre = 'Recordatorios de citas';
  static const String _canalDescripcion =
      'Avisos programados para visitas de asesores Legacy Prime.';
  static const String _payloadPrefijo = 'cita:';
  static const String _iconoPequeno = 'ic_notification_legacy_prime';
  static const String _iconoGrande = 'ic_notification_large_legacy_prime';

  final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();

  bool _inicializado = false;
  Future<void> Function(String idCita)? _alSeleccionarCita;
  String? _idCitaPendiente;

  Future<void> inicializar() async {
    if (_inicializado) {
      return;
    }

    tz_data.initializeTimeZones();

    const androidSettings = AndroidInitializationSettings(_iconoPequeno);
    const initializationSettings = InitializationSettings(
      android: androidSettings,
    );

    final launchDetails = await _plugin.getNotificationAppLaunchDetails();

    await _plugin.initialize(
      initializationSettings,
      onDidReceiveNotificationResponse: _manejarRespuestaNotificacion,
    );
    await _crearCanalAndroid();

    final payloadInicial =
        launchDetails?.notificationResponse?.payload ?? '';
    _guardarCitaPendienteDesdePayload(payloadInicial);
    _inicializado = true;
    _despacharCitaPendiente();
  }

  void configurarManejadorSeleccion(
    Future<void> Function(String idCita) alSeleccionarCita,
  ) {
    _alSeleccionarCita = alSeleccionarCita;
    _despacharCitaPendiente();
  }

  void _despacharCitaPendiente() {
    final idPendiente = _idCitaPendiente;
    final manejador = _alSeleccionarCita;
    if (idPendiente == null || manejador == null) {
      return;
    }

    _idCitaPendiente = null;
    unawaited(manejador(idPendiente));
  }

  Future<EstadoPermisosNotificaciones> obtenerEstadoPermisos() async {
    await inicializar();

    final android = _androidImplementation();
    final notificacionesPermitidas = Platform.isAndroid
        ? await android?.areNotificationsEnabled() ?? true
        : true;
    final alarmasExactasPermitidas = Platform.isAndroid
        ? await android?.canScheduleExactNotifications() ?? true
        : true;

    return EstadoPermisosNotificaciones(
      notificacionesPermitidas: notificacionesPermitidas,
      alarmasExactasPermitidas: alarmasExactasPermitidas,
    );
  }

  Future<EstadoPermisosNotificaciones> solicitarPermisos() async {
    await inicializar();

    if (!Platform.isAndroid) {
      return obtenerEstadoPermisos();
    }

    final android = _androidImplementation();
    await android?.requestNotificationsPermission();
    final puedeAlarmasExactas =
        await android?.canScheduleExactNotifications() ?? true;
    if (!puedeAlarmasExactas) {
      await android?.requestExactAlarmsPermission();
    }

    return obtenerEstadoPermisos();
  }

  Future<void> abrirConfiguracionSistema() async {
    await openAppSettings();
  }

  Future<void> sincronizarRecordatorios(List<Visita> citas) async {
    await inicializar();

    final idsActivos = citas
        .where(citaAdmiteRecordatorios)
        .map((cita) => cita.idCita)
        .toSet();
    final pendientes = await _plugin.pendingNotificationRequests();

    for (final pendiente in pendientes) {
      final payload = pendiente.payload ?? '';
      if (!payload.startsWith(_payloadPrefijo)) {
        continue;
      }

      final idCita = payload.substring(_payloadPrefijo.length);
      if (!idsActivos.contains(idCita)) {
        await _plugin.cancel(pendiente.id);
      }
    }

    for (final cita in citas.where(citaAdmiteRecordatorios)) {
      await programarRecordatoriosDeCita(cita);
    }
  }

  Future<void> programarRecordatoriosDeCita(Visita cita) async {
    await inicializar();
    await cancelarRecordatoriosDeCita(cita.idCita);

    final recordatorios = calcularRecordatoriosCita(cita);
    for (final recordatorio in recordatorios) {
      await _programarRecordatorio(cita, recordatorio);
    }
  }

  Future<void> cancelarRecordatoriosDeCita(String idCita) async {
    await inicializar();

    final pendientes = await _plugin.pendingNotificationRequests();
    for (final pendiente in pendientes) {
      if (pendiente.payload == '$_payloadPrefijo$idCita') {
        await _plugin.cancel(pendiente.id);
      }
    }
  }

  Future<void> cancelarTodasLasNotificacionesDelUsuario() async {
    await inicializar();

    final pendientes = await _plugin.pendingNotificationRequests();
    for (final pendiente in pendientes) {
      final payload = pendiente.payload ?? '';
      if (payload.startsWith(_payloadPrefijo)) {
        await _plugin.cancel(pendiente.id);
      }
    }
  }

  Future<void> _crearCanalAndroid() async {
    if (!Platform.isAndroid) {
      return;
    }

    const canal = AndroidNotificationChannel(
      _canalId,
      _canalNombre,
      description: _canalDescripcion,
      importance: Importance.high,
    );

    await _androidImplementation()?.createNotificationChannel(canal);
  }

  Future<void> _programarRecordatorio(
    Visita cita,
    RecordatorioCita recordatorio,
  ) async {
    final fechaUtc = recordatorio.fechaProgramadaUtc.toUtc();
    if (!fechaUtc.isAfter(DateTime.now().toUtc())) {
      return;
    }

    final id = generarIdNotificacionCita(cita.idCita, recordatorio.indice);
    final payload = '$_payloadPrefijo${cita.idCita}';
    final titulo = _tituloRecordatorio(recordatorio.tipo);
    final mensaje = _mensajeRecordatorio(cita, recordatorio.tipo);
    final modo = await _modoProgramacion(recordatorio);

    try {
      await _plugin.zonedSchedule(
        id,
        titulo,
        mensaje,
        tz.TZDateTime.from(fechaUtc, tz.getLocation('UTC')),
        _detallesNotificacion(),
        androidScheduleMode: modo,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
        payload: payload,
      );
    } catch (_) {
      await _plugin.zonedSchedule(
        id,
        titulo,
        mensaje,
        tz.TZDateTime.from(fechaUtc, tz.getLocation('UTC')),
        _detallesNotificacion(),
        androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
        payload: payload,
      );
    }
  }

  Future<AndroidScheduleMode> _modoProgramacion(
    RecordatorioCita recordatorio,
  ) async {
    final requiereExacta = recordatorio.indice == 0 ||
        recordatorio.tipo == TipoRecordatorioCita.marcacion ||
        recordatorio.tipo == TipoRecordatorioCita.finalizacion;
    if (!Platform.isAndroid || !requiereExacta) {
      return AndroidScheduleMode.inexactAllowWhileIdle;
    }

    final puedeExacta =
        await _androidImplementation()?.canScheduleExactNotifications() ?? true;

    return puedeExacta
        ? AndroidScheduleMode.exactAllowWhileIdle
        : AndroidScheduleMode.inexactAllowWhileIdle;
  }

  NotificationDetails _detallesNotificacion() {
    const android = AndroidNotificationDetails(
      _canalId,
      _canalNombre,
      channelDescription: _canalDescripcion,
      importance: Importance.high,
      priority: Priority.high,
      icon: _iconoPequeno,
      largeIcon: DrawableResourceAndroidBitmap(_iconoGrande),
      color: Color(0xFF1B6B54),
      category: AndroidNotificationCategory.reminder,
      visibility: NotificationVisibility.public,
    );

    return const NotificationDetails(android: android);
  }

  String _tituloRecordatorio(TipoRecordatorioCita tipo) {
    switch (tipo) {
      case TipoRecordatorioCita.informativo:
        return 'LEGACY PRIME - Cita programada';
      case TipoRecordatorioCita.marcacion:
        return 'LEGACY PRIME - Marcar asistencia';
      case TipoRecordatorioCita.finalizacion:
        return 'LEGACY PRIME - Plazo finalizado';
    }
  }

  String _mensajeRecordatorio(Visita cita, TipoRecordatorioCita tipo) {
    final horaCita = AppDateUtils.formatDateTime(
      cita.fechaInicioCita,
      pattern: 'HH:mm',
    );
    final direccion = cita.lugarEncuentro ?? cita.direccion;

    switch (tipo) {
      case TipoRecordatorioCita.informativo:
        return 'Tiene una cita programada a las $horaCita en $direccion.';
      case TipoRecordatorioCita.marcacion:
        return 'Ya puede marcar su asistencia para la cita programada a las $horaCita en $direccion.';
      case TipoRecordatorioCita.finalizacion:
        return 'No registro su asistencia dentro del plazo permitido. Si se encuentra en el lugar de la cita y necesita registrar su asistencia, comuniquese con la empresa LEGACY PRIME.';
    }
  }

  void _manejarRespuestaNotificacion(NotificationResponse response) {
    _guardarCitaPendienteDesdePayload(response.payload ?? '');
    _despacharCitaPendiente();
  }

  void _guardarCitaPendienteDesdePayload(String payload) {
    if (!payload.startsWith(_payloadPrefijo)) {
      return;
    }

    final idCita = payload.substring(_payloadPrefijo.length);
    if (idCita.isNotEmpty) {
      _idCitaPendiente = idCita;
    }
  }

  AndroidFlutterLocalNotificationsPlugin? _androidImplementation() {
    return _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
  }
}
