import 'package:flutter/material.dart';

import '../../../../core/constants/app_colors.dart';
import '../../../../core/network/api_exception.dart';
import '../../../../core/utils/date_utils.dart';
import '../../../../core/widgets/app_button.dart';
import '../../../../core/widgets/app_error_dialog.dart';
import '../../../../core/widgets/app_input.dart';
import '../../data/visitas_repository.dart';
import '../../domain/visita.dart';
import '../visitas_ui_utils.dart';

class VisitaFormDialog extends StatefulWidget {
  const VisitaFormDialog({
    super.key,
    required this.visitasRepository,
    this.visitaEdicion,
  });

  final VisitasRepository visitasRepository;
  final Visita? visitaEdicion;

  static Future<bool?> show(
    BuildContext context, {
    required VisitasRepository visitasRepository,
    Visita? visitaEdicion,
  }) {
    return showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => VisitaFormDialog(
        visitasRepository: visitasRepository,
        visitaEdicion: visitaEdicion,
      ),
    );
  }

  @override
  State<VisitaFormDialog> createState() => _VisitaFormDialogState();
}

class _VisitaFormDialogState extends State<VisitaFormDialog> {
  static const _duracionesMovil = <int>[30, 60, 90, 120, 150, 180, 210, 240];
  static const _recordatoriosMovil = <int>[30, 45, 60];

  final _formKey = GlobalKey<FormState>();
  final _fechaController = TextEditingController();
  final _lugarController = TextEditingController();
  final _notaController = TextEditingController();

  PropiedadVisita? _propiedad;
  ClienteVisita? _cliente;
  bool _clienteAnonimo = true;
  int _duracion = 30;
  int _recordatorio = 30;
  String _estadoCita = 'pendiente';
  String? _fechaCita;
  String? _horaInicio;
  List<BloqueOcupadoVisita> _bloquesOcupados = [];
  bool _cargandoDisponibilidad = false;
  bool _guardando = false;

  bool get _esEdicion => widget.visitaEdicion != null;

  @override
  void initState() {
    super.initState();
    final visita = widget.visitaEdicion;

    if (visita == null) {
      _fechaCita = AppDateUtils.todayLaPazIsoDate();
      _fechaController.text = _fechaCita!;
    } else {
      _fechaCita = fechaIsoVisita(visita.fechaInicioCita);
      _fechaController.text = _fechaCita!;
      _horaInicio = horaVisita(visita.fechaInicioCita);
      _estadoCita = visita.estadoCita == 'confirmada'
          ? 'confirmada'
          : 'pendiente';
      _duracion = _duracionesMovil.contains(visita.duracionMinutosCita)
          ? visita.duracionMinutosCita
          : 30;
      _recordatorio = _recordatoriosMovil.contains(
        visita.recordatorioMinutosCita,
      )
          ? visita.recordatorioMinutosCita
          : 30;
      _propiedad = PropiedadVisita(
        idPropiedad: visita.idPropiedad,
        codigoPropiedad: visita.codigoPropiedad,
        tituloPropiedad: visita.tituloPropiedad,
        direccion: visita.direccion,
      );
      _clienteAnonimo = visita.esClienteAnonimo;
      if (!visita.esClienteAnonimo && visita.idCliente != null) {
        _cliente = ClienteVisita(
          idCliente: visita.idCliente!,
          ciCliente: 'Actual',
          nombreCompleto: visita.nombreCliente,
          telefono: null,
        );
      }
      _lugarController.text = visita.lugarEncuentro ?? '';
      _notaController.text = visita.notaCita ?? '';
    }
    _cargarDisponibilidad();
  }

  @override
  void dispose() {
    _fechaController.dispose();
    _lugarController.dispose();
    _notaController.dispose();
    super.dispose();
  }

  Future<void> _seleccionarFecha() async {
    final ahora = AppDateUtils.nowLaPaz();
    final inicial = _fechaCita == null
        ? ahora
        : DateTime.tryParse(_fechaCita!) ?? ahora;
    final seleccionada = await showDatePicker(
      context: context,
      initialDate: inicial,
      firstDate: DateTime(ahora.year, ahora.month, ahora.day),
      lastDate: ahora.add(const Duration(days: 365)),
    );

    if (seleccionada == null) {
      return;
    }

    setState(() {
      _fechaCita = fechaIso(seleccionada);
      _fechaController.text = _fechaCita!;
      _horaInicio = null;
    });
    await _cargarDisponibilidad();
  }

  Future<void> _seleccionarPropiedad() async {
    final propiedad = await showModalBottomSheet<PropiedadVisita>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.cream,
      builder: (_) => _PropiedadSelectorSheet(
        visitasRepository: widget.visitasRepository,
      ),
    );

    if (propiedad == null) {
      return;
    }

    setState(() {
      _propiedad = propiedad;
      _horaInicio = null;
    });
    await _cargarDisponibilidad();
  }

  Future<void> _seleccionarCliente() async {
    final cliente = await showModalBottomSheet<ClienteVisita?>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.cream,
      builder: (_) => _ClienteSelectorSheet(
        visitasRepository: widget.visitasRepository,
      ),
    );

    setState(() {
      _cliente = cliente;
      _clienteAnonimo = cliente == null;
    });
  }

  Future<void> _cargarDisponibilidad() async {
    final fecha = _fechaCita;

    if (fecha == null || fecha.isEmpty) {
      return;
    }

    setState(() {
      _cargandoDisponibilidad = true;
    });

    try {
      final disponibilidad =
          await widget.visitasRepository.consultarDisponibilidad(
        fechaCita: fecha,
        idPropiedad: _propiedad?.idPropiedad,
        idCitaExcluir: widget.visitaEdicion?.idCita,
      );

      if (!mounted) {
        return;
      }

      setState(() {
        _bloquesOcupados = disponibilidad.bloquesOcupados.where((bloque) {
          return bloque.estadoCita == 'pendiente' ||
              bloque.estadoCita == 'confirmada';
        }).toList();
      });
    } on ApiException catch (error) {
      if (!mounted) {
        return;
      }

      await AppErrorDialog.show(
        context,
        title: 'No se pudo validar disponibilidad',
        message: error.message,
      );
    } finally {
      if (mounted) {
        setState(() {
          _cargandoDisponibilidad = false;
        });
      }
    }
  }

  Future<void> _guardarVisita() async {
    final form = _formKey.currentState;

    if (form == null || !form.validate()) {
      return;
    }

    if (_propiedad == null) {
      await AppErrorDialog.show(
        context,
        title: 'Propiedad requerida',
        message: 'Selecciona una propiedad donde figuras como colocador.',
      );
      return;
    }

    if (!_clienteAnonimo && _cliente == null) {
      await AppErrorDialog.show(
        context,
        title: 'Cliente requerido',
        message: 'Selecciona un cliente o activa la opcion Cliente anonimo.',
      );
      return;
    }

    setState(() {
      _guardando = true;
    });

    try {
      if (_esEdicion) {
        await widget.visitasRepository.actualizarVisita(
          idCita: widget.visitaEdicion!.idCita,
          idPropiedad: _propiedad!.idPropiedad,
          idCliente: _clienteAnonimo ? null : _cliente?.idCliente,
          fechaCita: _fechaCita!,
          horaInicioCita: _horaInicio!,
          duracionMinutosCita: _duracion,
          estadoCita: _estadoCita,
          recordatorioMinutosCita: _recordatorio,
          lugarEncuentroCita: _lugarController.text.trim(),
          notaCita: _notaController.text.trim(),
        );
      } else {
        await widget.visitasRepository.crearVisita(
          idPropiedad: _propiedad!.idPropiedad,
          idCliente: _clienteAnonimo ? null : _cliente?.idCliente,
          fechaCita: _fechaCita!,
          horaInicioCita: _horaInicio!,
          duracionMinutosCita: _duracion,
          estadoCita: _estadoCita,
          recordatorioMinutosCita: _recordatorio,
          lugarEncuentroCita: _lugarController.text.trim(),
          notaCita: _notaController.text.trim(),
        );
      }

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
        title: _esEdicion
            ? 'No se pudo actualizar la visita'
            : 'No se pudo crear la visita',
        message: error.message,
      );
    } finally {
      if (mounted) {
        setState(() {
          _guardando = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final horarios = generarOpcionesHorarioVisita(
      fechaCita: _fechaCita ?? '',
      duracionMinutos: _duracion,
      bloquesOcupados: _bloquesOcupados,
    );
    final fechaSeleccionadaEsHoy =
        _fechaCita == AppDateUtils.todayLaPazIsoDate();
    final horaVisible = horarios.any((horario) => horario.valor == _horaInicio)
        ? _horaInicio
        : null;

    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560),
        child: Container(
          decoration: BoxDecoration(
            color: AppColors.sky,
            borderRadius: BorderRadius.circular(26),
          ),
          child: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(18),
              child: Form(
                key: _formKey,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            _esEdicion ? 'Editar visita' : 'Nueva visita',
                            style: Theme.of(context)
                                .textTheme
                                .headlineSmall
                                ?.copyWith(
                                  color: AppColors.greenDark,
                                  fontWeight: FontWeight.w900,
                                ),
                          ),
                        ),
                        IconButton(
                          onPressed: _guardando
                              ? null
                              : () => Navigator.of(context).pop(false),
                          icon: const Icon(Icons.close_rounded),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    _ResumenSeleccion(
                      icon: Icons.home_work_rounded,
                      title: 'Propiedad',
                      value: _propiedad?.resumen ??
                          'Selecciona una propiedad disponible',
                      onPressed: _guardando ? null : _seleccionarPropiedad,
                    ),
                    const SizedBox(height: 12),
                    _ResumenSeleccion(
                      icon: Icons.person_rounded,
                      title: 'Cliente',
                      value: _clienteAnonimo
                          ? 'Cliente anonimo'
                          : (_cliente?.resumen ?? 'Selecciona un cliente'),
                      onPressed: _guardando ? null : _seleccionarCliente,
                    ),
                    SwitchListTile(
                      value: _clienteAnonimo,
                      activeColor: AppColors.greenPrimary,
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Usar cliente anonimo'),
                      subtitle: const Text(
                        'Activalo si aun no tienes datos del cliente.',
                      ),
                      onChanged: _guardando
                          ? null
                          : (value) {
                              setState(() {
                                _clienteAnonimo = value;
                                if (value) {
                                  _cliente = null;
                                }
                              });
                            },
                    ),
                    const SizedBox(height: 8),
                    AppInput(
                      label: 'Fecha de la cita',
                      controller: _fechaController,
                      readOnly: true,
                      onTap: _guardando ? null : _seleccionarFecha,
                      validator: (value) =>
                          value == null || value.isEmpty ? 'Requerido.' : null,
                      prefixIcon: const Icon(Icons.calendar_month_rounded),
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<int>(
                      value: _duracion,
                      decoration: const InputDecoration(
                        labelText: 'Duracion',
                        prefixIcon: Icon(Icons.timer_rounded),
                      ),
                      items: _duracionesMovil
                          .map(
                            (duracion) => DropdownMenuItem(
                              value: duracion,
                              child: Text('$duracion minutos'),
                            ),
                          )
                          .toList(),
                      onChanged: _guardando
                          ? null
                          : (value) {
                              setState(() {
                                _duracion = value ?? 30;
                                _horaInicio = null;
                              });
                            },
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      value: horaVisible,
                      decoration: InputDecoration(
                        labelText: _cargandoDisponibilidad
                            ? 'Consultando horarios'
                            : 'Hora de inicio',
                        prefixIcon: const Icon(Icons.schedule_rounded),
                      ),
                      items: horarios
                          .map(
                            (horario) => DropdownMenuItem(
                              value: horario.valor,
                              child: Text(horario.etiqueta),
                            ),
                          )
                          .toList(),
                      validator: (value) => value == null || value.isEmpty
                          ? 'Selecciona un horario disponible.'
                          : null,
                      onChanged: _guardando || _cargandoDisponibilidad
                          ? null
                          : (value) {
                              setState(() {
                                _horaInicio = value;
                              });
                            },
                    ),
                    if (horarios.isEmpty) ...[
                      const SizedBox(height: 8),
                      Text(
                        fechaSeleccionadaEsHoy
                            ? 'No hay horarios disponibles para hoy con esa duracion. Puede ser por anticipacion minima, cierre de horario o agenda ocupada.'
                            : 'No hay horarios disponibles para esa fecha, duracion o agenda ocupada.',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                              color: AppColors.burgundy,
                              fontWeight: FontWeight.w700,
                            ),
                      ),
                    ],
                    const SizedBox(height: 12),
                    DropdownButtonFormField<String>(
                      value: _estadoCita,
                      decoration: const InputDecoration(
                        labelText: 'Estado inicial',
                        prefixIcon: Icon(Icons.verified_rounded),
                      ),
                      items: const [
                        DropdownMenuItem(
                          value: 'pendiente',
                          child: Text('Pendiente'),
                        ),
                        DropdownMenuItem(
                          value: 'confirmada',
                          child: Text('Confirmada'),
                        ),
                      ],
                      onChanged: _guardando
                          ? null
                          : (value) {
                              setState(() {
                                _estadoCita = value ?? 'pendiente';
                              });
                            },
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _estadoCita == 'confirmada'
                          ? 'Confirmada: quedara lista para marcar asistencia cuando llegue el horario.'
                          : 'Pendiente: agrega una nota para que secretaria la revise y confirme.',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                    const SizedBox(height: 12),
                    DropdownButtonFormField<int>(
                      value: _recordatorio,
                      decoration: const InputDecoration(
                        labelText: 'Recordatorio',
                        prefixIcon: Icon(Icons.notifications_active_rounded),
                      ),
                      items: _recordatoriosMovil
                          .map(
                            (minutos) => DropdownMenuItem<int>(
                              value: minutos,
                              child: Text('$minutos minutos antes'),
                            ),
                          )
                          .toList(),
                      onChanged: _guardando
                          ? null
                          : (value) {
                              setState(() {
                                _recordatorio = value ?? 30;
                              });
                            },
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'El recordatorio solo inicia avisos. La asistencia se habilita 15 minutos antes de la cita.',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                            color: AppColors.textSecondary,
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                    const SizedBox(height: 12),
                    AppInput(
                      label: 'Lugar de encuentro',
                      hintText: 'Ej. Recepcion del edificio',
                      controller: _lugarController,
                      maxLength: 200,
                      prefixIcon: const Icon(Icons.place_rounded),
                    ),
                    const SizedBox(height: 12),
                    AppInput(
                      label: 'Nota',
                      hintText: 'Detalle breve para secretaria o seguimiento',
                      controller: _notaController,
                      maxLength: 400,
                      maxLines: 3,
                      prefixIcon: const Icon(Icons.notes_rounded),
                    ),
                    const SizedBox(height: 16),
                    AppButton(
                      label: _esEdicion
                          ? 'Guardar cambios'
                          : _estadoCita == 'confirmada'
                              ? 'Crear cita confirmada'
                              : 'Crear cita pendiente',
                      loading: _guardando,
                      onPressed: _guardarVisita,
                      icon: Icon(
                        _esEdicion
                            ? Icons.save_rounded
                            : Icons.add_task_rounded,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ResumenSeleccion extends StatelessWidget {
  const _ResumenSeleccion({
    required this.icon,
    required this.title,
    required this.value,
    required this.onPressed,
  });

  final IconData icon;
  final String title;
  final String value;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: onPressed,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppColors.cream,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            Icon(icon, color: AppColors.greenPrimary),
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
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded),
          ],
        ),
      ),
    );
  }
}

class _PropiedadSelectorSheet extends StatefulWidget {
  const _PropiedadSelectorSheet({
    required this.visitasRepository,
  });

  final VisitasRepository visitasRepository;

  @override
  State<_PropiedadSelectorSheet> createState() =>
      _PropiedadSelectorSheetState();
}

class _PropiedadSelectorSheetState extends State<_PropiedadSelectorSheet> {
  final _busquedaController = TextEditingController();
  late Future<List<PropiedadVisita>> _future;

  @override
  void initState() {
    super.initState();
    _future = widget.visitasRepository.buscarPropiedades();
  }

  @override
  void dispose() {
    _busquedaController.dispose();
    super.dispose();
  }

  void _buscar() {
    setState(() {
      _future = widget.visitasRepository.buscarPropiedades(
        busqueda: _busquedaController.text.trim(),
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return _SelectorSheetScaffold(
      title: 'Seleccionar propiedad',
      search: AppInput(
        label: 'Buscar por codigo o titulo',
        controller: _busquedaController,
        textInputAction: TextInputAction.search,
        onFieldSubmitted: (_) => _buscar(),
        suffixIcon: IconButton(
          onPressed: _buscar,
          icon: const Icon(Icons.search_rounded),
        ),
      ),
      child: FutureBuilder<List<PropiedadVisita>>(
        future: _future,
        builder: (context, snapshot) {
          final propiedades = snapshot.data ?? [];

          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (propiedades.isEmpty) {
            return const Center(
              child: Text('No hay propiedades disponibles para seleccionar.'),
            );
          }

          return ListView.separated(
            itemCount: propiedades.length,
            separatorBuilder: (_, _) => const SizedBox(height: 8),
            itemBuilder: (context, index) {
              final propiedad = propiedades[index];
              return ListTile(
                tileColor: AppColors.sky,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
                title: Text(propiedad.resumen),
                subtitle: Text(propiedad.direccion),
                onTap: () => Navigator.of(context).pop(propiedad),
              );
            },
          );
        },
      ),
    );
  }
}

class _ClienteSelectorSheet extends StatefulWidget {
  const _ClienteSelectorSheet({
    required this.visitasRepository,
  });

  final VisitasRepository visitasRepository;

  @override
  State<_ClienteSelectorSheet> createState() => _ClienteSelectorSheetState();
}

class _ClienteSelectorSheetState extends State<_ClienteSelectorSheet> {
  final _busquedaController = TextEditingController();
  late Future<List<ClienteVisita>> _future;

  @override
  void initState() {
    super.initState();
    _future = widget.visitasRepository.buscarClientes();
  }

  @override
  void dispose() {
    _busquedaController.dispose();
    super.dispose();
  }

  void _buscar() {
    setState(() {
      _future = widget.visitasRepository.buscarClientes(
        busqueda: _busquedaController.text.trim(),
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return _SelectorSheetScaffold(
      title: 'Seleccionar cliente',
      search: AppInput(
        label: 'Buscar por CI o nombre',
        controller: _busquedaController,
        textInputAction: TextInputAction.search,
        onFieldSubmitted: (_) => _buscar(),
        suffixIcon: IconButton(
          onPressed: _buscar,
          icon: const Icon(Icons.search_rounded),
        ),
      ),
      child: FutureBuilder<List<ClienteVisita>>(
        future: _future,
        builder: (context, snapshot) {
          final clientes = snapshot.data ?? [];

          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          return ListView.separated(
            itemCount: clientes.length + 1,
            separatorBuilder: (_, _) => const SizedBox(height: 8),
            itemBuilder: (context, index) {
              if (index == 0) {
                return ListTile(
                  tileColor: AppColors.greenSoft,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                  ),
                  leading: const Icon(Icons.person_off_rounded),
                  title: const Text('Cliente anonimo'),
                  subtitle: const Text('Crear la cita sin cliente registrado'),
                  onTap: () => Navigator.of(context).pop(null),
                );
              }

              final cliente = clientes[index - 1];
              return ListTile(
                tileColor: AppColors.sky,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                ),
                title: Text(cliente.resumen),
                subtitle: Text(cliente.telefono ?? 'Sin telefono'),
                onTap: () => Navigator.of(context).pop(cliente),
              );
            },
          );
        },
      ),
    );
  }
}

class _SelectorSheetScaffold extends StatelessWidget {
  const _SelectorSheetScaffold({
    required this.title,
    required this.search,
    required this.child,
  });

  final String title;
  final Widget search;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.82,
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
                        title,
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
                search,
                const SizedBox(height: 12),
                Expanded(child: child),
              ],
            ),
          );
        },
      ),
    );
  }
}
