@HU19 @WEBADMIN
Feature: HU-19. Configuración del tipo de cambio

  @positivo @CA3 @HU19-01
  Scenario: HU19-01 Editar y recuperar el tipo de cambio
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/configuraciones"
    When pulso el botón "Editar"
    And completo el campo "Valor actual" con "6.97"
    And pulso el botón del diálogo "Guardar tipo de cambio"
    Then el diálogo se cierra
    When recargo la página
    Then veo el texto "Valor actual: 6.97"

  @negativo @CA4 @HU19-02
  Scenario: HU19-02 Tipo de cambio cero es rechazado
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/configuraciones"
    When pulso el botón "Editar"
    And completo el campo "Valor actual" con "0"
    And pulso el botón del diálogo "Guardar tipo de cambio"
    Then veo el texto "El tipo de cambio debe ser un numero mayor a cero"
