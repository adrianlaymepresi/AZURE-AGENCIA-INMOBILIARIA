@HU05 @WEBADMIN
Feature: HU-05. Gestión de empleados

  @negativo @CA2 @HU05-01
  Scenario: HU05-01 Empleado con identificación duplicada
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/empleados"
    When pulso el botón "Nuevo empleado"
    And completo el campo "CI empleado" con "{usuarios.broker.ci_empleado}"
    And completo el campo "Nombres" con "DUPLICADO {marcador}"
    And completo el campo "Apellidos" con "PRUEBA"
    And completo el campo "Correo" con "{marcador}@legacy-prime-qa.test"
    And envío el formulario para verificar el rechazo esperado
    Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
    And puedo corregir y cerrar el formulario sin recargar
    And el rechazo conserva todos los registros QA

  @negativo @CA1 @HU05-02
  Scenario: HU05-02 Secretaría no accede a empleados
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/empleados"
    Then veo el encabezado "No tienes acceso a este apartado"

  @positivo @CA1 @HU05-03
  Scenario: HU05-03 Crear empleado y comprobar persistencia
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/empleados"
    When pulso el botón "Nuevo empleado"
    And completo el campo "CI empleado" con "{ci}"
    And completo el campo "Nombres" con "LUCIA {marcador}"
    And completo el campo "Apellidos" con "ROJAS"
    And completo el campo "Correo" con "{marcador}@legacy-prime-qa.test"
    And pulso el botón del diálogo "Crear empleado"
    Then el diálogo se cierra
    When recargo la página
    And busco "{ci}" por "CI"
    Then hay una única fila con "LUCIA {marcador} ROJAS"

  @alternativo @CA3 @HU05-04
  Scenario: HU05-04 Archivar y reactivar mueve el registro entre filtros
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/empleados"
    When busco "{usuarios.asesor.ci_empleado}" por "CI"
    And en la fila "{usuarios.asesor.ci_empleado}" pulso "Archivar"
    And pulso el botón del diálogo "Archivar"
    Then el diálogo se cierra
    When selecciono "Archivados" en "Mostrar"
    And pulso el botón "Buscar"
    Then la fila "{usuarios.asesor.ci_empleado}" contiene "Archivado"
    When en la fila "{usuarios.asesor.ci_empleado}" pulso "Reactivar"
    And pulso el botón del diálogo "Reactivar"
    Then el diálogo se cierra
    When selecciono "Activos" en "Mostrar"
    And pulso el botón "Buscar"
    Then la fila "{usuarios.asesor.ci_empleado}" contiene "Activo"

  @negativo @CA2 @HU05-05
  Scenario: HU05-05 El correo de empleado debe ser único aunque el CI sea distinto
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/empleados"
    When pulso el botón "Nuevo empleado"
    And completo el campo "CI empleado" con "{ci}"
    And completo el campo "Nombres" con "DUPLICADO {marcador}"
    And completo el campo "Apellidos" con "PRUEBA"
    And completo el campo "Correo" con "{usuarios.broker.correo}"
    And envío el formulario para verificar el rechazo esperado
    Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
    And puedo corregir y cerrar el formulario sin recargar
    And el rechazo conserva todos los registros QA

  @negativo @CA5 @HU05-06
  Scenario: HU05-06 El sistema impide eliminar a un empleado con usuario asociado
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/empleados"
    When busco "{usuarios.asesor.ci_empleado}" por "CI"
    Given registro la persistencia QA actual
    When en la fila "{usuarios.asesor.ci_empleado}" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar"
    Then veo el texto "No se puede eliminar el empleado porque tiene usuarios vinculados"
    And la persistencia QA no cambia
