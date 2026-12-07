@HU16 @WEBADMIN
Feature: HU-16. Programación de visitas administrativas

  @negativo @CA1 @HU16-01
  Scenario: HU16-01 No ofrece horarios sin las asignaciones necesarias
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/visitas"
    When pulso el botón "Nueva cita"
    Then el campo "Hora de inicio" está deshabilitado

  @positivo @CA2 @HU16-02
  Scenario: HU16-02 Registrar visita anónima en un horario disponible
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/visitas"
    When preparo una cita anónima para dentro de cuatro días
    And pulso el botón del diálogo "Crear cita"
    Then el diálogo se cierra
    When busco "{fechaNueva}" por ""
    Then hay una única fila con "{propiedades.paraVisita.codigo_publico_propiedad}"

  @negativo @CA3 @HU16-03
  Scenario: HU16-03 El calendario bloquea una cita para el día en curso
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/visitas"
    When pulso el botón "Nueva cita"
    Then el calendario exige una fecha posterior a hoy en Bolivia
