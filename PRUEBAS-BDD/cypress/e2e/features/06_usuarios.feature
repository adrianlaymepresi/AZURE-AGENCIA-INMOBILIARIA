@HU06 @WEBADMIN
Feature: HU-06. Gestión de usuarios internos

  @negativo @CA1 @HU06-01
  Scenario: HU06-01 Secretaría consulta sin crear usuarios
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/usuarios"
    Then veo el encabezado "Usuarios"
    And el botón "Nuevo usuario" no está disponible

  @positivo @CA1 @HU06-02
  Scenario: HU06-02 Broker dispone del alta de usuario
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/usuarios"
    When pulso el botón "Nuevo usuario"
    Then veo el texto "Buscar empleado"

  @positivo @CA1 @HU06-03 @hallazgo_conocido
  Scenario: HU06-03 Crear usuario con la credencial inicial propuesta por el sistema
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/usuarios"
    When pulso el botón "Nuevo usuario"
    And asigno el empleado QA sin usuario
    And selecciono "SECRETARIO" en "Rol"
    And presento el alta con la credencial ofrecida por el formulario
    Then la API acepta el alta desde el formulario
    And el usuario creado queda vinculado al empleado y al rol elegidos
    When inicio sesión con la credencial ofrecida por el formulario
    Then la ruta actual es "/dashboard"
    And existe una cookie de acceso protegida

  @negativo @CA4 @HU06-04 @usuario_vinculado
  Scenario: HU06-04 Una cuenta referenciada por propiedades no se puede eliminar
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/usuarios"
    When busco "{usuarios.asesor.ci_empleado}" por ""
    Given registro la persistencia QA actual
    When en la fila "{usuarios.asesor.nombre_usuario}" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar"
    Then veo el texto "No se puede eliminar el usuario porque tiene informacion vinculada"
    And la persistencia QA no cambia
