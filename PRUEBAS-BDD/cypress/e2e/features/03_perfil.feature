@HU03 @WEBADMIN
Feature: HU-03. Gestión del perfil del usuario administrativo

  @positivo @CA1 @HU03-01
  Scenario: HU03-01 La identidad propia no expone credenciales
    Given que inicio sesión como "broker"
    Then veo el texto "{usuarios.broker.nombre_usuario}"
    And el perfil no expone contraseña ni hash

  @negativo @CA3 @HU03-02
  Scenario: HU03-02 Contraseña actual incorrecta conserva la cuenta
    Given que inicio sesión como "broker"
    When pulso el botón "Cambiar contraseña"
    And completo el campo "Contraseña actual" con "Erronea#2026"
    And completo el campo "Nueva contraseña" con "NuevaPrueba#2027"
    And completo el campo "Confirmar nueva contraseña" con "NuevaPrueba#2027"
    And envío el formulario para verificar el rechazo esperado
    Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
    And puedo corregir y cerrar el formulario sin recargar
    And el rechazo conserva todos los registros QA

  @positivo @CA2 @HU03-03
  Scenario: HU03-03 Cambiar contraseña permite autenticarse con la nueva credencial
    Given que inicio sesión como "broker"
    When cambio mi contraseña por una nueva segura
    And inicio sesión con la nueva contraseña
    Then la ruta actual es "/dashboard"
    And existe una cookie de acceso protegida

  @positivo @CA4 @HU03-04
  Scenario: HU03-04 Cargar y quitar la fotografía de una cuenta sintética
    Given que inicio sesión como "broker"
    When pulso el botón "Editar informacion"
    And adjunto un archivo "png"
    And pulso el botón del diálogo "Guardar foto"
    Then el diálogo se cierra
    When recargo la página
    And pulso el botón "Editar informacion"
    Then el botón "Reemplazar foto" es visible
    When pulso el botón "Quitar foto"
    And pulso el botón del diálogo "Quitar foto"
    Then el diálogo se cierra
    When pulso el botón "Editar informacion"
    Then veo el texto "Todavia no tienes una foto registrada"
