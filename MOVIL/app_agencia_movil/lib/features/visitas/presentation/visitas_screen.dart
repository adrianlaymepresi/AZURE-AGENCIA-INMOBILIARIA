import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/date_utils.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_empty_state.dart';
import '../../../core/widgets/app_error_dialog.dart';
import '../../../core/widgets/app_input.dart';
import '../../notificaciones/data/servicio_notificaciones_citas.dart';
import '../data/visitas_repository.dart';
import '../domain/visita.dart';
import 'detalle_visita_screen.dart';
import 'visitas_ui_utils.dart';
import 'widgets/visita_form_dialog.dart';

class VisitasScreen extends StatefulWidget {
  const VisitasScreen({
    super.key,
    required this.visitasRepository,
  });

  final VisitasRepository visitasRepository;

  @override
  State<VisitasScreen> createState() => _VisitasScreenState();
}

class _VisitasScreenState extends State<VisitasScreen> {
  final _fechaController = TextEditingController();
  final _propiedadController = TextEditingController();
  final _clienteController = TextEditingController();

  late Future<VisitasPaginadas> _future;
  int _pagina = 1;
  String? _fechaCita;
  String? _estadoCita;

  @override
  void initState() {
    super.initState();
    _future = _cargarVisitas();
  }

  @override
  void dispose() {
    _fechaController.dispose();
    _propiedadController.dispose();
    _clienteController.dispose();
    super.dispose();
  }

  Future<VisitasPaginadas> _cargarVisitas() {
    return widget.visitasRepository.listarVisitasMovil(
      pagina: _pagina,
      fechaCita: _fechaCita,
      estadoCita: _estadoCita,
      busquedaPropiedad: _propiedadController.text.trim(),
      busquedaCliente: _clienteController.text.trim(),
    );
  }

  void _recargar({int? pagina}) {
    setState(() {
      _pagina = pagina ?? _pagina;
      _future = _cargarVisitas();
    });
  }

  Future<void> _seleccionarFecha() async {
    final ahora = AppDateUtils.nowLaPaz();
    final inicial = _fechaCita == null
        ? ahora
        : DateTime.tryParse(_fechaCita!) ?? ahora;
    final fecha = await showDatePicker(
      context: context,
      initialDate: inicial,
      firstDate: DateTime(2020),
      lastDate: ahora.add(const Duration(days: 730)),
    );

    if (fecha == null) {
      return;
    }

    setState(() {
      _fechaCita = fechaIso(fecha);
      _fechaController.text = AppDateUtils.formatDateValue(fecha);
      _pagina = 1;
      _future = _cargarVisitas();
    });
  }

  void _limpiarFiltros() {
    setState(() {
      _fechaCita = null;
      _estadoCita = null;
      _fechaController.clear();
      _propiedadController.clear();
      _clienteController.clear();
      _pagina = 1;
      _future = _cargarVisitas();
    });
  }

  Future<void> _abrirFormulario() async {
    final creada = await VisitaFormDialog.show(
      context,
      visitasRepository: widget.visitasRepository,
    );

    if (creada != true || !mounted) {
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Cita creada correctamente.',
        ),
      ),
    );
    await _sincronizarRecordatorios();
    _recargar(pagina: 1);
  }

  Future<void> _editarVisita(Visita visita) async {
    final actualizada = await VisitaFormDialog.show(
      context,
      visitasRepository: widget.visitasRepository,
      visitaEdicion: visita,
    );

    if (actualizada != true || !mounted) {
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Cita actualizada correctamente.')),
    );
    await _sincronizarRecordatorios();
    _recargar(pagina: 1);
  }

  Future<void> _eliminarVisita(Visita visita) async {
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Eliminar cita'),
        content: Text(
          'Se eliminara fisicamente la cita confirmada de '
          '${visita.tituloPropiedad}. Esta accion no se puede deshacer.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Eliminar'),
          ),
        ],
      ),
    );

    if (confirmar != true || !mounted) {
      return;
    }

    try {
      await widget.visitasRepository.eliminarVisita(visita.idCita);
      if (!mounted) {
        return;
      }
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Cita eliminada correctamente.')),
      );
      await _sincronizarRecordatorios();
      _recargar(pagina: 1);
    } on ApiException catch (error) {
      if (!mounted) {
        return;
      }
      await AppErrorDialog.show(
        context,
        title: 'No se pudo eliminar la cita',
        message: error.message,
      );
    }
  }

  void _abrirDetalle(Visita visita) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => DetalleVisitaScreen(visita: visita),
      ),
    );
  }

  Future<void> _sincronizarRecordatorios() async {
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Visitas'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
        onPressed: _abrirFormulario,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Nueva'),
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            _recargar();
            try {
              await _future;
              await _sincronizarRecordatorios();
            } catch (_) {
              return;
            }
          },
          child: FutureBuilder<VisitasPaginadas>(
            future: _future,
            builder: (context, snapshot) {
              final data = snapshot.data;
              final visitas = data?.registros ?? [];
              final paginacion = data?.paginacion;

              return ListView(
                padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
                children: [
                  _VisitasHeader(onNewVisit: _abrirFormulario),
                  const SizedBox(height: 14),
                  _FiltrosVisitas(
                    fechaController: _fechaController,
                    propiedadController: _propiedadController,
                    clienteController: _clienteController,
                    estadoCita: _estadoCita,
                    onPickDate: _seleccionarFecha,
                    onSearch: () => _recargar(pagina: 1),
                    onEstadoChanged: (value) {
                      setState(() {
                        _estadoCita = value;
                        _pagina = 1;
                        _future = _cargarVisitas();
                      });
                    },
                    onClearDate: () {
                      setState(() {
                        _fechaCita = null;
                        _fechaController.clear();
                        _pagina = 1;
                        _future = _cargarVisitas();
                      });
                    },
                    onClear: _limpiarFiltros,
                  ),
                  const SizedBox(height: 16),
                  if (snapshot.connectionState == ConnectionState.waiting)
                    const Center(child: CircularProgressIndicator())
                  else if (snapshot.hasError)
                    _ErrorVisitas(error: snapshot.error)
                  else if (visitas.isEmpty)
                    const AppEmptyState(
                      icon: Icons.event_busy_rounded,
                      title: 'Sin visitas encontradas',
                      message:
                          'Crea una cita o ajusta los filtros de busqueda.',
                    )
                  else ...[
                    ...visitas.map(
                      (visita) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _VisitaListadoCard(
                          visita: visita,
                          onTap: () => _abrirDetalle(visita),
                          onEdit: visita.puedeEditar
                              ? () => _editarVisita(visita)
                              : null,
                          onDelete: visita.puedeEliminar
                              ? () => _eliminarVisita(visita)
                              : null,
                        ),
                      ),
                    ),
                    if (paginacion != null)
                      _PaginacionVisitas(
                        paginacion: paginacion,
                        onPrevious: paginacion.tieneAnterior
                            ? () => _recargar(pagina: _pagina - 1)
                            : null,
                        onNext: paginacion.tieneSiguiente
                            ? () => _recargar(pagina: _pagina + 1)
                            : null,
                      ),
                  ],
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

class _VisitasHeader extends StatelessWidget {
  const _VisitasHeader({
    required this.onNewVisit,
  });

  final VoidCallback onNewVisit;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.greenDark,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Agenda de asesor',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        color: AppColors.cream,
                        fontWeight: FontWeight.w900,
                      ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Crea citas pendientes en tus propiedades como colocador.',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: AppColors.skyStrong,
                      ),
                ),
              ],
            ),
          ),
          IconButton.filled(
            style: IconButton.styleFrom(
              backgroundColor: AppColors.creamStrong,
              foregroundColor: AppColors.greenDark,
            ),
            onPressed: onNewVisit,
            icon: const Icon(Icons.add_rounded),
          ),
        ],
      ),
    );
  }
}

class _FiltrosVisitas extends StatelessWidget {
  const _FiltrosVisitas({
    required this.fechaController,
    required this.propiedadController,
    required this.clienteController,
    required this.estadoCita,
    required this.onPickDate,
    required this.onSearch,
    required this.onEstadoChanged,
    required this.onClearDate,
    required this.onClear,
  });

  final TextEditingController fechaController;
  final TextEditingController propiedadController;
  final TextEditingController clienteController;
  final String? estadoCita;
  final VoidCallback onPickDate;
  final VoidCallback onSearch;
  final ValueChanged<String?> onEstadoChanged;
  final VoidCallback onClearDate;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: [
          AppInput(
            label: 'Fecha',
            controller: fechaController,
            readOnly: true,
            onTap: onPickDate,
            prefixIcon: const Icon(Icons.calendar_month_rounded),
            suffixIcon: IconButton(
              onPressed: onClearDate,
              icon: const Icon(Icons.close_rounded),
            ),
          ),
          const SizedBox(height: 10),
          AppInput(
            label: 'Propiedad',
            hintText: 'Codigo o titulo',
            controller: propiedadController,
            textInputAction: TextInputAction.search,
            prefixIcon: const Icon(Icons.home_work_rounded),
            onFieldSubmitted: (_) => onSearch(),
          ),
          const SizedBox(height: 10),
          AppInput(
            label: 'Cliente',
            hintText: 'Nombre, CI o anonimo',
            controller: clienteController,
            textInputAction: TextInputAction.search,
            prefixIcon: const Icon(Icons.person_search_rounded),
            onFieldSubmitted: (_) => onSearch(),
          ),
          const SizedBox(height: 10),
          DropdownButtonFormField<String>(
            value: estadoCita ?? '',
            decoration: const InputDecoration(
              labelText: 'Estado',
              prefixIcon: Icon(Icons.fact_check_rounded),
            ),
            items: [
              const DropdownMenuItem<String>(
                value: '',
                child: Text('Todos los estados'),
              ),
              ...estadosVisitaMovil.entries.map(
                (entry) => DropdownMenuItem<String>(
                  value: entry.key,
                  child: Text(entry.value),
                ),
              ),
            ],
            onChanged: (value) => onEstadoChanged(
              value == null || value.isEmpty ? null : value,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: AppButton(
                  label: 'Buscar',
                  onPressed: onSearch,
                  icon: const Icon(Icons.search_rounded),
                ),
              ),
              const SizedBox(width: 10),
              IconButton.outlined(
                onPressed: onClear,
                icon: const Icon(Icons.cleaning_services_rounded),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _VisitaListadoCard extends StatelessWidget {
  const _VisitaListadoCard({
    required this.visita,
    required this.onTap,
    required this.onEdit,
    required this.onDelete,
  });

  final Visita visita;
  final VoidCallback onTap;
  final VoidCallback? onEdit;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(20),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.cream,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppColors.border),
          boxShadow: const [
            BoxShadow(
              color: AppColors.shadow,
              blurRadius: 16,
              offset: Offset(0, 8),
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
                  width: 72,
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  decoration: BoxDecoration(
                    color: AppColors.skyStrong,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Column(
                    children: [
                      Text(
                        horaVisita(visita.fechaInicioCita),
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(
                              color: AppColors.greenDark,
                              fontWeight: FontWeight.w900,
                            ),
                      ),
                      Text(
                        fechaVisita(visita.fechaInicioCita),
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.labelSmall,
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        visita.tituloPropiedad,
                        style:
                            Theme.of(context).textTheme.titleMedium?.copyWith(
                                  color: AppColors.textPrimary,
                                  fontWeight: FontWeight.w900,
                                ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        visita.codigoPropiedad,
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: AppColors.greenPrimary,
                              fontWeight: FontWeight.w800,
                            ),
                      ),
                    ],
                  ),
                ),
                const Icon(Icons.chevron_right_rounded),
              ],
            ),
            const SizedBox(height: 12),
            _InfoLinea(
              icon: Icons.person_rounded,
              text: visita.nombreCliente,
            ),
            const SizedBox(height: 8),
            _InfoLinea(
              icon: Icons.place_rounded,
              text: visita.lugarEncuentro ?? visita.direccion,
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                _EstadoChip(estado: visita.estadoCita),
                const Spacer(),
                if (onEdit != null)
                  IconButton.filledTonal(
                    tooltip: 'Editar cita pendiente',
                    onPressed: onEdit,
                    icon: const Icon(Icons.edit_rounded),
                  )
                else if (onDelete != null)
                  IconButton.filledTonal(
                    tooltip: 'Eliminar cita confirmada',
                    onPressed: onDelete,
                    icon: const Icon(Icons.delete_outline_rounded),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoLinea extends StatelessWidget {
  const _InfoLinea({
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
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: colorEstadoVisita(estado).withOpacity(0.12),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        etiquetaEstadoVisita(estado),
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: colorEstadoVisita(estado),
              fontWeight: FontWeight.w900,
            ),
      ),
    );
  }
}

class _PaginacionVisitas extends StatelessWidget {
  const _PaginacionVisitas({
    required this.paginacion,
    required this.onPrevious,
    required this.onNext,
  });

  final PaginacionVisitas paginacion;
  final VoidCallback? onPrevious;
  final VoidCallback? onNext;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.skyStrong,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          IconButton(
            onPressed: onPrevious,
            icon: const Icon(Icons.chevron_left_rounded),
          ),
          Expanded(
            child: Text(
              'Pagina ${paginacion.pagina} de ${paginacion.totalPaginas} '
              '(${paginacion.total} visitas)',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: AppColors.greenDark,
                    fontWeight: FontWeight.w800,
                  ),
            ),
          ),
          IconButton(
            onPressed: onNext,
            icon: const Icon(Icons.chevron_right_rounded),
          ),
        ],
      ),
    );
  }
}

class _ErrorVisitas extends StatelessWidget {
  const _ErrorVisitas({
    required this.error,
  });

  final Object? error;

  @override
  Widget build(BuildContext context) {
    final message = error is ApiException
        ? (error as ApiException).message
        : 'No se pudieron cargar las visitas.';

    return AppEmptyState(
      icon: Icons.wifi_off_rounded,
      title: 'Error al cargar',
      message: message,
    );
  }
}
