@HU01 @WEBADMIN
Feature: HU-01. Inicio de sesión administrativo y control de acceso

  @positivo @CA1 @HU01-01
  Scenario Outline: HU01-01 Acceso administrativo de <rol>
    Given que dispongo de datos QA aislados
    When intento iniciar sesión como "<rol>" con contraseña "correcta"
    Then la ruta actual es "/dashboard"
    And existe una cookie de acceso protegida

    Examples:
      | rol |
      | broker |
      | secretaria |
      | administrador |

  @negativo @CA3 @HU01-02
  Scenario: HU01-02 Contraseña incorrecta no crea sesión
    Given que dispongo de datos QA aislados
    When intento iniciar sesión como "secretaria" con contraseña "incorrecta"
    Then veo el texto "Usuario o contrasenia incorrectos"
    And no existe una cookie de acceso

  @negativo @CA2 @HU01-03
  Scenario: HU01-03 Un asesor no accede a WEBADMIN
    Given que dispongo de datos QA aislados
    When intento iniciar sesión como "asesor" con contraseña "correcta"
    Then veo el texto "Tu usuario no tiene acceso a la WEBADMIN"
    And la ruta actual es "/login"

  @negativo @CA4 @HU01-04
  Scenario: HU01-04 Ruta protegida sin sesión
    Given que dispongo de datos QA aislados
    When intento abrir la ruta protegida "/clientes" sin sesión
    Then la ruta actual es "/login"
    And el botón "Iniciar sesión" es visible
    And no existe una cookie de acceso
