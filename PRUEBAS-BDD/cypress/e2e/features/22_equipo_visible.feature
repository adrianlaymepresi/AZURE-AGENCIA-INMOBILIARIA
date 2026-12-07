@HU22 @WEBPUBLICA
Feature: HU-22. Visualización del equipo visible y contacto público

  @positivo @CA1 @HU22-01
  Scenario: HU22-01 Broker y asesor activos aparecen en el equipo
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/"
    Then veo el texto "{usuarios.broker.nombre_completo}"
    And veo el texto "{usuarios.asesor.nombre_completo}"

  @negativo @CA5 @HU22-02
  Scenario: HU22-02 Asesor inactivo no aparece públicamente
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/"
    Then no aparece el texto "{usuarios.asesorInactivo.nombre_completo}"

  @positivo @CA2 @HU22-03
  Scenario: HU22-03 Abrir un perfil desde la tarjeta del equipo
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/"
    When sigo el enlace del asesor QA en el equipo
    Then la ruta actual es "/asesores/{usuarios.asesor.nombre_usuario}"
    And veo el encabezado "{usuarios.asesor.nombre_completo}"
