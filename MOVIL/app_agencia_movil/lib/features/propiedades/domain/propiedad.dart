class Propiedad {
  Propiedad({
    required this.idPropiedad,
    required this.codigoPropiedad,
    required this.tituloPropiedad,
    required this.tipoOperacion,
    required this.precio,
    required this.direccion,
    required this.latitud,
    required this.longitud,
    required this.esColocadorActual,
  });

  final String idPropiedad;
  final String codigoPropiedad;
  final String tituloPropiedad;
  final String tipoOperacion;
  final double precio;
  final String direccion;
  final double latitud;
  final double longitud;
  final bool esColocadorActual;

  factory Propiedad.fromJson(Map<String, dynamic> json) {
    final direccion = _asMap(json['direccion']);

    return Propiedad(
      idPropiedad: json['id_propiedad']?.toString() ?? '',
      codigoPropiedad:
          json['codigo_publico_propiedad']?.toString() ?? 'Sin codigo',
      tituloPropiedad: json['titulo_propiedad']?.toString() ?? 'Propiedad',
      tipoOperacion:
          json['tipo_operacion_propiedad']?.toString() ?? 'operacion',
      precio:
          double.tryParse(json['precio_publicado_propiedad']?.toString() ?? '') ??
              0,
      direccion: _joinText([
        direccion['zona_direccion']?.toString(),
        direccion['calle_direccion']?.toString(),
        direccion['ciudad_direccion']?.toString(),
      ]),
      latitud:
          double.tryParse(direccion['latitud_direccion']?.toString() ?? '') ??
              0,
      longitud:
          double.tryParse(direccion['longitud_direccion']?.toString() ?? '') ??
              0,
      esColocadorActual: json['es_colocador_actual'] == true,
    );
  }
}

class PropiedadesPaginadas {
  PropiedadesPaginadas({
    required this.registros,
    required this.paginacion,
  });

  final List<Propiedad> registros;
  final PaginacionPropiedades paginacion;

  factory PropiedadesPaginadas.fromJson(Map<String, dynamic> json) {
    final records = json['registros'] is List ? json['registros'] as List : [];
    final pagination = json['paginacion'] is Map<String, dynamic>
        ? json['paginacion'] as Map<String, dynamic>
        : <String, dynamic>{};

    return PropiedadesPaginadas(
      registros: records
          .whereType<Map<String, dynamic>>()
          .map(Propiedad.fromJson)
          .toList(),
      paginacion: PaginacionPropiedades.fromJson(pagination),
    );
  }
}

class PaginacionPropiedades {
  PaginacionPropiedades({
    required this.pagina,
    required this.totalPaginas,
    required this.total,
    required this.tieneAnterior,
    required this.tieneSiguiente,
  });

  final int pagina;
  final int totalPaginas;
  final int total;
  final bool tieneAnterior;
  final bool tieneSiguiente;

  factory PaginacionPropiedades.fromJson(Map<String, dynamic> json) {
    return PaginacionPropiedades(
      pagina: int.tryParse(json['pagina']?.toString() ?? '') ?? 1,
      totalPaginas: int.tryParse(json['totalPaginas']?.toString() ?? '') ?? 1,
      total: int.tryParse(json['total']?.toString() ?? '') ?? 0,
      tieneAnterior: json['tieneAnterior'] == true,
      tieneSiguiente: json['tieneSiguiente'] == true,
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

String _joinText(List<String?> values) {
  final text = values
      .where((value) => value != null && value.trim().isNotEmpty)
      .map((value) => value!.trim())
      .join(' - ');

  return text.isEmpty ? '-' : text;
}
