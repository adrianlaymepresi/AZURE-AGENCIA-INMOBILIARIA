@HU04 @WEBADMIN
Feature: HU-04. Administración de roles operativos

  @negativo @CA2 @HU04-01
  Scenario: HU04-01 Nombre de rol repetido no altera registros
    Given que inicio sesión como "administrador"
    When abro la ruta administrativa "/roles"
    When pulso el botón "Nuevo rol"
    And completo el campo "Nombre del rol" con "SECRETARIA"
    And envío el formulario para verificar el rechazo esperado
    Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
    And puedo corregir y cerrar el formulario sin recargar
    And el rechazo conserva todos los registros QA

  @negativo @CA4 @HU04-02
  Scenario: HU04-02 broker no administra roles
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/roles"
    Then veo el encabezado "No tienes acceso a este apartado"

  @negativo @CA4 @HU04-03
  Scenario: HU04-03 secretaria no administra roles
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/roles"
    Then veo el encabezado "No tienes acceso a este apartado"

  @positivo @CA1 @HU04-04
  Scenario: HU04-04 Crear y desactivar un rol sintético
    Given que inicio sesión como "administrador"
    When abro la ruta administrativa "/roles"
    When pulso el botón "Nuevo rol"
    And completo el campo "Nombre del rol" con "ROL {marcador}"
    And pulso el botón del diálogo "Crear rol"
    Then el diálogo se cierra
    When busco "ROL {marcador}" por ""
    And en la fila "ROL {marcador}" pulso "Desactivar"
    Then la fila "ROL {marcador}" contiene "Activar"
