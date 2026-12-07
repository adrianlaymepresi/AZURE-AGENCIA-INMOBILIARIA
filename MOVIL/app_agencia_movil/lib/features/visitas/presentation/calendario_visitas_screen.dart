import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/utils/date_utils.dart';
import '../../../core/widgets/app_empty_state.dart';
import '../data/visitas_repository.dart';
import '../domain/visita.dart';
import 'detalle_visita_screen.dart';
import 'visitas_ui_utils.dart';

class CalendarioVisitasScreen extends StatefulWidget {
  const CalendarioVisitasScreen({
    super.key,
    required this.visitasRepository,
  });

  final VisitasRepository visitasRepository;

  @override
  State<CalendarioVisitasScreen> createState() =>
      _CalendarioVisitasScreenState();
}

class _CalendarioVisitasScreenState extends State<CalendarioVisitasScreen> {
  late DateTime _mesVisible;
  late DateTime _diaSeleccionado;
  late Future<List<Visita>> _future;

  @override
  void initState() {
    super.initState();
    final now = AppDateUtils.nowLaPaz();
    _mesVisible = DateTime(now.year, now.month);
    _diaSeleccionado = DateTime(now.year, now.month, now.day);
    _future = _cargarMes();
  }

  Future<List<Visita>> _cargarMes() {
    final desde = DateTime(_mesVisible.year, _mesVisible.month);
    final hasta = DateTime(_mesVisible.year, _mesVisible.month + 1, 0);

    return widget.visitasRepository.listarCalendarioMovil(
      fechaDesde: fechaIso(desde),
      fechaHasta: fechaIso(hasta),
    );
  }

  void _cambiarMes(int delta) {
    setState(() {
      _mesVisible = DateTime(_mesVisible.year, _mesVisible.month + delta);
      _diaSeleccionado = DateTime(_mesVisible.year, _mesVisible.month, 1);
      _future = _cargarMes();
    });
  }

  void _abrirDetalle(Visita visita) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => DetalleVisitaScreen(visita: visita),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Calendario'),
        backgroundColor: AppColors.greenPrimary,
        foregroundColor: AppColors.cream,
      ),
      body: SafeArea(
        child: FutureBuilder<List<Visita>>(
          future: _future,
          builder: (context, snapshot) {
            final visitas = snapshot.data ?? [];
            final porDia = _agruparPorDia(visitas);
            final diaKey = fechaIso(_diaSeleccionado);
            final visitasDia = porDia[diaKey] ?? [];

            return ListView(
              padding: const EdgeInsets.all(18),
              children: [
                _CalendarioHeader(
                  mesVisible: _mesVisible,
                  onPrevious: () => _cambiarMes(-1),
                  onNext: () => _cambiarMes(1),
                ),
                const SizedBox(height: 14),
                if (snapshot.connectionState == ConnectionState.waiting)
                  const LinearProgressIndicator()
                else if (snapshot.hasError)
                  _CalendarError(error: snapshot.error)
                else
                  _MonthGrid(
                    mesVisible: _mesVisible,
                    diaSeleccionado: _diaSeleccionado,
                    visitasPorDia: porDia,
                    onSelect: (date) {
                      setState(() {
                        _diaSeleccionado = date;
                      });
                    },
                  ),
                const SizedBox(height: 18),
                _AgendaDiaHeader(
                  diaSeleccionado: _diaSeleccionado,
                  total: visitasDia.length,
                ),
                const SizedBox(height: 12),
                if (visitasDia.isEmpty)
                  const AppEmptyState(
                    icon: Icons.event_available_rounded,
                    title: 'Sin citas este dia',
                    message:
                        'Selecciona otro dia del calendario para revisar tu agenda.',
                  )
                else
                  ...visitasDia.map(
                    (visita) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: _CalendarVisitCard(
                        visita: visita,
                        onOpen: () => _abrirDetalle(visita),
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }

  Map<String, List<Visita>> _agruparPorDia(List<Visita> visitas) {
    final agrupadas = <String, List<Visita>>{};

    for (final visita in visitas) {
      final key = fechaIsoVisita(visita.fechaInicioCita);
      if (key.isEmpty) {
        continue;
      }
      agrupadas.putIfAbsent(key, () => []).add(visita);
    }

    for (final value in agrupadas.values) {
      value.sort(
        (a, b) => a.fechaInicioCita.compareTo(b.fechaInicioCita),
      );
    }

    return agrupadas;
  }
}

class _CalendarioHeader extends StatelessWidget {
  const _CalendarioHeader({
    required this.mesVisible,
    required this.onPrevious,
    required this.onNext,
  });

  final DateTime mesVisible;
  final VoidCallback onPrevious;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    final label = AppDateUtils.formatDateValue(
      mesVisible,
      pattern: 'MMMM yyyy',
    );

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.greenDark,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Row(
        children: [
          IconButton(
            onPressed: onPrevious,
            color: AppColors.cream,
            icon: const Icon(Icons.chevron_left_rounded),
          ),
          Expanded(
            child: Text(
              label.toUpperCase(),
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: AppColors.cream,
                    fontWeight: FontWeight.w900,
                  ),
            ),
          ),
          IconButton(
            onPressed: onNext,
            color: AppColors.cream,
            icon: const Icon(Icons.chevron_right_rounded),
          ),
        ],
      ),
    );
  }
}

class _MonthGrid extends StatelessWidget {
  const _MonthGrid({
    required this.mesVisible,
    required this.diaSeleccionado,
    required this.visitasPorDia,
    required this.onSelect,
  });

  final DateTime mesVisible;
  final DateTime diaSeleccionado;
  final Map<String, List<Visita>> visitasPorDia;
  final ValueChanged<DateTime> onSelect;

  @override
  Widget build(BuildContext context) {
    final first = DateTime(mesVisible.year, mesVisible.month);
    final totalDays = DateTime(mesVisible.year, mesVisible.month + 1, 0).day;
    final blanks = first.weekday - 1;
    final cells = blanks + totalDays;

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.cream,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: [
          const _WeekLabels(),
          const SizedBox(height: 8),
          GridView.builder(
            physics: const NeverScrollableScrollPhysics(),
            shrinkWrap: true,
            itemCount: cells,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 7,
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
            ),
            itemBuilder: (context, index) {
              if (index < blanks) {
                return const SizedBox.shrink();
              }

              final day = index - blanks + 1;
              final date = DateTime(mesVisible.year, mesVisible.month, day);
              final key = fechaIso(date);
              final total = visitasPorDia[key]?.length ?? 0;
              final selected = fechaIso(date) == fechaIso(diaSeleccionado);

              return InkWell(
                borderRadius: BorderRadius.circular(10),
                onTap: () => onSelect(date),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  decoration: BoxDecoration(
                    color: selected ? AppColors.greenPrimary : AppColors.sky,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: selected ? AppColors.greenDark : AppColors.border,
                      width: selected ? 2 : 1,
                    ),
                  ),
                  child: Stack(
                    children: [
                      Center(
                        child: Text(
                          '$day',
                          style:
                              Theme.of(context).textTheme.titleMedium?.copyWith(
                                    color: selected
                                        ? AppColors.cream
                                        : AppColors.greenDark,
                                    fontWeight: FontWeight.w900,
                                  ),
                        ),
                      ),
                      if (total > 0)
                        Positioned(
                          left: 10,
                          right: 10,
                          bottom: 7,
                          child: Container(
                            height: 4,
                            decoration: BoxDecoration(
                              color: AppColors.burgundy,
                              borderRadius: BorderRadius.circular(99),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}

class _WeekLabels extends StatelessWidget {
  const _WeekLabels();

  @override
  Widget build(BuildContext context) {
    const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

    return Row(
      children: days
          .map(
            (day) => Expanded(
              child: Center(
                child: Text(
                  day,
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w900,
                      ),
                ),
              ),
            ),
          )
          .toList(),
    );
  }
}

class _AgendaDiaHeader extends StatelessWidget {
  const _AgendaDiaHeader({
    required this.diaSeleccionado,
    required this.total,
  });

  final DateTime diaSeleccionado;
  final int total;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(
            AppDateUtils.formatDateValue(
              diaSeleccionado,
              pattern: 'dd/MM/yyyy',
            ),
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.greenDark,
                  fontWeight: FontWeight.w900,
                ),
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: AppColors.greenSoft,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Text('$total citas'),
        ),
      ],
    );
  }
}

class _CalendarVisitCard extends StatelessWidget {
  const _CalendarVisitCard({
    required this.visita,
    required this.onOpen,
  });

  final Visita visita;
  final VoidCallback onOpen;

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
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.skyStrong,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Text(
              horaVisita(visita.fechaInicioCita),
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: AppColors.greenDark,
                    fontWeight: FontWeight.w900,
                  ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  visita.tituloPropiedad,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w900,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  rangoHorarioVisita(visita),
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: AppColors.textSecondary,
                      ),
                ),
              ],
            ),
          ),
          IconButton.filled(
            style: IconButton.styleFrom(
              backgroundColor: AppColors.greenPrimary,
              foregroundColor: AppColors.cream,
            ),
            tooltip: 'Ver mas',
            onPressed: onOpen,
            icon: const Icon(Icons.add_rounded),
          ),
        ],
      ),
    );
  }
}

class _CalendarError extends StatelessWidget {
  const _CalendarError({
    required this.error,
  });

  final Object? error;

  @override
  Widget build(BuildContext context) {
    final message = error is ApiException
        ? (error as ApiException).message
        : 'No se pudo cargar el calendario.';

    return AppEmptyState(
      icon: Icons.wifi_off_rounded,
      title: 'Calendario no disponible',
      message: message,
    );
  }
}
