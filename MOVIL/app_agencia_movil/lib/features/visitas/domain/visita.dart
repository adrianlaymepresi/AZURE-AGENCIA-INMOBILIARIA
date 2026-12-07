class Visita {
  Visita({
    required this.idCita,
    required this.idPropiedad,
    required this.idCliente,
    required this.idUsuarioAsesor,
    required this.fechaInicioCita,
    required this.fechaFinCita,
    required this.duracionMinutosCita,
    required this.estadoCita,
    required this.recordatorioMinutosCita,
    required this.tituloPropiedad,
    required this.codigoPropiedad,
    required this.nombreCliente,
    required this.lugarEncuentro,
    required this.direccion,
    required this.latitudPropiedad,
    required this.longitudPropiedad,
    required this.notaCita,
    required this.motivoCancelacionCita,
    required this.observacionResultadoCita,
    required this.esActivoCita,
  });

  final String idCita;
  final String idPropiedad;
  final String? idCliente;
  final String idUsuarioAsesor;
  final String fechaInicioCita;
  final String fechaFinCita;
  final int duracionMinutosCita;
  final String estadoCita;
  final int recordatorioMinutosCita;
  final String tituloPropiedad;
  final String codigoPropiedad;
  final String nombreCliente;
  final String? lugarEncuentro;
  final String direccion;
  final double? latitudPropiedad;
  final double? longitudPropiedad;
  final String? notaCita;
  final String? motivoCancelacionCita;
  final String? observacionResultadoCita;
  final bool esActivoCita;

  bool get esClienteAnonimo => idCliente == null || idCliente!.isEmpty;
  bool get puedeEditar => estadoCita == 'pendiente';
  bool get puedeEliminar => estadoCita == 'confirmada';
  bool get tieneUbicacionPropiedad =>
      latitudPropiedad != null && longitudPropiedad != null;

  factory Visita.fromJson(Map<String, dynamic> json) {
    final propiedad = _asMap(json['propiedad']);
    final cliente = _asMap(json['cliente']);
    final direccion = _asMap(propiedad['direccion']);
    final nombreCliente = cliente.isEmpty
        ? 'Cliente anonimo'
        : _joinText([
            cliente['nombres_completo_cliente']?.toString(),
            cliente['apellidos_completo_cliente']?.toString(),
          ]);

    return Visita(
      idCita: json['id_cita']?.toString() ?? '',
      idPropiedad: json['id_propiedad']?.toString() ?? '',
      idCliente: json['id_cliente']?.toString(),
      idUsuarioAsesor: json['id_usuario_asesor']?.toString() ?? '',
      fechaInicioCita: json['fecha_inicio_cita']?.toString() ?? '',
      fechaFinCita: json['fecha_fin_cita']?.toString() ?? '',
      duracionMinutosCita:
          int.tryParse(json['duracion_minutos_cita']?.toString() ?? '') ?? 0,
      estadoCita: json['estado_cita']?.toString() ?? '',
      recordatorioMinutosCita:
          int.tryParse(json['recordatorio_minutos_cita']?.toString() ?? '') ??
              30,
      tituloPropiedad: propiedad['titulo_propiedad']?.toString() ?? 'Propiedad',
      codigoPropiedad:
          propiedad['codigo_publico_propiedad']?.toString() ?? 'Sin codigo',
      nombreCliente: nombreCliente,
      lugarEncuentro: _nullableText(json['lugar_encuentro_cita']),
      direccion: _joinText([
        direccion['zona_direccion']?.toString(),
        direccion['calle_direccion']?.toString(),
        direccion['ciudad_direccion']?.toString(),
      ]),
      latitudPropiedad: _nullableDouble(direccion['latitud_direccion']),
      longitudPropiedad: _nullableDouble(direccion['longitud_direccion']),
      notaCita: _nullableText(json['nota_cita']),
      motivoCancelacionCita: _nullableText(json['motivo_cancelacion_cita']),
      observacionResultadoCita: _nullableText(
        json['observacion_resultado_cita'],
      ),
      esActivoCita: json['es_activo_cita'] == true,
    );
  }
}

class PropiedadVisita {
  PropiedadVisita({
    required this.idPropiedad,
    required this.codigoPropiedad,
    required this.tituloPropiedad,
    required this.direccion,
  });

  final String idPropiedad;
  final String codigoPropiedad;
  final String tituloPropiedad;
  final String direccion;

  String get resumen => '$codigoPropiedad / $tituloPropiedad';

  factory PropiedadVisita.fromJson(Map<String, dynamic> json) {
    final direccion = _asMap(json['direccion']);

    return PropiedadVisita(
      idPropiedad: json['id_propiedad']?.toString() ?? '',
      codigoPropiedad:
          json['codigo_publico_propiedad']?.toString() ?? 'Sin codigo',
      tituloPropiedad: json['titulo_propiedad']?.toString() ?? 'Propiedad',
      direccion: _joinText([
        direccion['zona_direccion']?.toString(),
        direccion['calle_direccion']?.toString(),
        direccion['ciudad_direccion']?.toString(),
      ]),
    );
  }
}

class ClienteVisita {
  ClienteVisita({
    required this.idCliente,
    required this.ciCliente,
    required this.nombreCompleto,
    required this.telefono,
  });

  final String idCliente;
  final String ciCliente;
  final String nombreCompleto;
  final String? telefono;

  String get resumen => '$ciCliente / $nombreCompleto';

  factory ClienteVisita.fromJson(Map<String, dynamic> json) {
    return ClienteVisita(
      idCliente: json['id_cliente']?.toString() ?? '',
      ciCliente: json['ci_cliente']?.toString() ?? 'Sin CI',
      nombreCompleto: _joinText([
        json['nombres_completo_cliente']?.toString(),
        json['apellidos_completo_cliente']?.toString(),
      ]),
      telefono: _nullableText(json['telefono_cliente']),
    );
  }
}

class BloqueOcupadoVisita {
  BloqueOcupadoVisita({
    required this.idCita,
    required this.idPropiedad,
    required this.fechaInicioCita,
    required this.fechaFinCita,
    required this.estadoCita,
    required this.tituloPropiedad,
    required this.codigoPropiedad,
  });

  final String idCita;
  final String idPropiedad;
  final String fechaInicioCita;
  final String fechaFinCita;
  final String estadoCita;
  final String tituloPropiedad;
  final String codigoPropiedad;

  factory BloqueOcupadoVisita.fromJson(Map<String, dynamic> json) {
    final propiedad = _asMap(json['propiedad']);

    return BloqueOcupadoVisita(
      idCita: json['id_cita']?.toString() ?? '',
      idPropiedad: json['id_propiedad']?.toString() ?? '',
      fechaInicioCita: json['fecha_inicio_cita']?.toString() ?? '',
      fechaFinCita: json['fecha_fin_cita']?.toString() ?? '',
      estadoCita: json['estado_cita']?.toString() ?? '',
      tituloPropiedad: propiedad['titulo_propiedad']?.toString() ?? 'Propiedad',
      codigoPropiedad:
          propiedad['codigo_publico_propiedad']?.toString() ?? 'Sin codigo',
    );
  }
}

class DisponibilidadVisita {
  DisponibilidadVisita({
    required this.fechaCita,
    required this.bloquesOcupados,
  });

  final String fechaCita;
  final List<BloqueOcupadoVisita> bloquesOcupados;

  factory DisponibilidadVisita.fromJson(Map<String, dynamic> json) {
    final records = json['bloques_ocupados'] is List
        ? json['bloques_ocupados'] as List
        : [];

    return DisponibilidadVisita(
      fechaCita: json['fecha_cita']?.toString() ?? '',
      bloquesOcupados: records
          .whereType<Map<String, dynamic>>()
          .map(BloqueOcupadoVisita.fromJson)
          .toList(),
    );
  }
}

class PaginacionVisitas {
  PaginacionVisitas({
    required this.pagina,
    required this.limite,
    required this.total,
    required this.totalPaginas,
    required this.tieneAnterior,
    required this.tieneSiguiente,
  });

  final int pagina;
  final int limite;
  final int total;
  final int totalPaginas;
  final bool tieneAnterior;
  final bool tieneSiguiente;

  factory PaginacionVisitas.fromJson(Map<String, dynamic> json) {
    return PaginacionVisitas(
      pagina: int.tryParse(json['pagina']?.toString() ?? '') ?? 1,
      limite: int.tryParse(json['limite']?.toString() ?? '') ?? 5,
      total: int.tryParse(json['total']?.toString() ?? '') ?? 0,
      totalPaginas: int.tryParse(json['totalPaginas']?.toString() ?? '') ?? 1,
      tieneAnterior: json['tieneAnterior'] == true,
      tieneSiguiente: json['tieneSiguiente'] == true,
    );
  }
}

class VisitasPaginadas {
  VisitasPaginadas({
    required this.registros,
    required this.paginacion,
  });

  final List<Visita> registros;
  final PaginacionVisitas paginacion;

  factory VisitasPaginadas.fromJson(Map<String, dynamic> json) {
    final records = json['registros'] is List ? json['registros'] as List : [];
    final pagination = json['paginacion'] is Map<String, dynamic>
        ? json['paginacion'] as Map<String, dynamic>
        : <String, dynamic>{};

    return VisitasPaginadas(
      registros: records
          .whereType<Map<String, dynamic>>()
          .map(Visita.fromJson)
          .toList(),
      paginacion: PaginacionVisitas.fromJson(pagination),
    );
  }
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) {
    return value;
  }

  if (value is List && value.isNotEmpty && value.first is Map<String, dynamic>) {
    return value.first as Map<String, dynamic>;
  }

  return <String, dynamic>{};
}

String? _nullableText(dynamic value) {
  final text = value?.toString().trim();
  return text == null || text.isEmpty ? null : text;
}

String _joinText(List<String?> values) {
  final text = values
      .where((value) => value != null && value.trim().isNotEmpty)
      .map((value) => value!.trim())
      .join(' - ');

  return text.isEmpty ? '-' : text;
}

double? _nullableDouble(dynamic value) {
  if (value == null) {
    return null;
  }

  return double.tryParse(value.toString());
}
