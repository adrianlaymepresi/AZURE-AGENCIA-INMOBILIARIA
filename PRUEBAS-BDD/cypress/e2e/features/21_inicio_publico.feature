@HU21 @WEBPUBLICA
Feature: HU-21. Visualización del inicio público de la inmobiliaria

  @positivo @CA1 @HU21-01
  Scenario: HU21-01 Inicio presenta gerencia y asesores
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/"
    Then veo el encabezado "Nuestro equipo"
    And veo el encabezado "Asesores inmobiliarios"

  @negativo @CA3 @HU21-02
  Scenario: HU21-02 Administrador no aparece en el equipo público
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/"
    Then no aparece el texto "{usuarios.administrador.nombre_completo}"

  @alternativo @CA4 @HU21-03
  Scenario: HU21-03 El asesor sin foto se identifica con sus iniciales
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/"
    Then el asesor QA sin foto muestra sus iniciales
