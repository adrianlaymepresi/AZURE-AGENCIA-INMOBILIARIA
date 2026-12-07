@HU02 @WEBADMIN
Feature: HU-02. Persistencia, renovación y cierre de sesión administrativa

  @positivo @CA1 @HU02-01
  Scenario: HU02-01 Recargar conserva la sesión
    Given que inicio sesión como "broker"
    When recargo la página
    Then la ruta actual es "/dashboard"
    And veo el texto "{usuarios.broker.nombre_usuario}"

  @alternativo @CA2 @HU02-02
  Scenario: HU02-02 La cookie de refresco recupera el acceso
    Given que inicio sesión como "secretaria"
    When elimino la cookie de acceso
    And abro la ruta administrativa "/clientes"
    Then la ruta actual es "/clientes"
    And existe una cookie de acceso protegida

  @alternativo @CA4 @HU02-03
  Scenario: HU02-03 Cancelar el cierre conserva el acceso
    Given que inicio sesión como "broker"
    When pulso el botón "Cerrar sesión"
    And pulso el botón del diálogo "Cancelar"
    And recargo la página
    Then la ruta actual es "/dashboard"

  @positivo @CA5 @HU02-04
  Scenario: HU02-04 Confirmar el cierre impide volver al panel
    Given que inicio sesión como "broker"
    When pulso el botón "Cerrar sesión"
    And pulso el botón del diálogo "Continuar"
    Then la ruta actual es "/login"
    And no existe una cookie de acceso
    When abro la ruta administrativa "/clientes"
    Then la ruta actual es "/login"
