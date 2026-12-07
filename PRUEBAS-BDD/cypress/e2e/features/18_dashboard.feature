@HU18 @WEBADMIN
Feature: HU-18. Dashboard administrativo de visitas

  @positivo @CA1 @HU18-01
  Scenario: HU18-01 El panel presenta las secciones operativas
    Given que inicio sesión como "secretaria"
    Then veo el encabezado "Visitas programadas para hoy"
    And veo el encabezado "Lo que aun queda por atender hoy"

  @positivo @CA1 @HU18-02
  Scenario: HU18-02 Una visita de la fecha operativa aparece bajo su asesor
    Given que existe una visita QA para hoy en Bolivia
    And que inicio sesión como "secretaria"
    Then veo el texto "{propiedades.paraVisita.codigo_publico_propiedad}"
    And veo el texto "CLIENTE ANONIMO"

  @alternativo @CA2 @HU18-03
  Scenario: HU18-03 Sin citas en la fecha de La Paz se muestra el estado vacío
    Given que inicio sesión como "secretaria"
    Then veo el texto "No hay visitas registradas para hoy"
