@HU08 @WEBADMIN
Feature: HU-08. Gestión de propietarios

  @positivo @CA1 @HU08-01
  Scenario: HU08-01 Crear, consultar, actualizar y eliminar propietario sin relaciones
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/propietarios"
    When pulso el botón "Nuevo propietario"
    And completo el campo "CI propietario" con "{ci}"
    And completo el campo "Nombres" con "PERSONA {marcador}"
    And completo el campo "Apellidos" con "PRUEBA"
    And pulso el botón del diálogo "Crear propietario"
    Then el diálogo se cierra
    When recargo la página
    And busco "{ci}" por "CI"
    Then hay una única fila con "PERSONA {marcador} PRUEBA"
    When en la fila "PERSONA {marcador} PRUEBA" pulso "Editar"
    And completo el campo "Apellidos" con "EDITADO"
    And pulso el botón del diálogo "Guardar propietario"
    Then el diálogo se cierra
    When recargo la página
    And busco "{ci}" por "CI"
    Then la fila "PERSONA {marcador}" contiene "EDITADO"
    When en la fila "PERSONA {marcador}" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar"
    Then el diálogo se cierra
    When recargo la página
    And busco "{ci}" por "CI"
    Then no aparece el texto "PERSONA {marcador}"

  @negativo @CA2 @HU08-02
  Scenario: HU08-02 Duplicidad de CI de propietario
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/propietarios"
    When pulso el botón "Nuevo propietario"
    And completo el campo "CI propietario" con "{propiedades.ventaCasa.propietario.ci_propietario}"
    And completo el campo "Nombres" con "DUPLICADO {marcador}"
    And completo el campo "Apellidos" con "PRUEBA"
    And envío el formulario para verificar el rechazo esperado
    Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
    And puedo corregir y cerrar el formulario sin recargar
    And el rechazo conserva todos los registros QA

  @negativo @CA3 @HU08-03
  Scenario: HU08-03 No elimina propietario vinculado
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/propietarios"
    When busco "{propiedades.ventaCasa.propietario.ci_propietario}" por "CI"
    Given registro la persistencia QA actual
    When en la fila "PROPIETARIO {marcador}" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar"
    Then veo el texto "No se puede eliminar el propietario porque tiene propiedades vinculadas"
    And la persistencia QA no cambia

  @positivo @CA1 @HU08-04
  Scenario: HU08-04 Actualizar propietario y consultar el cambio
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/propietarios"
    When busco "{propiedades.ventaCasa.propietario.ci_propietario}" por "CI"
    And en la fila "PROPIETARIO {marcador}" pulso "Editar"
    And completo el campo "Apellidos" con "EDITADO"
    And pulso el botón del diálogo "Guardar propietario"
    Then el diálogo se cierra
    When recargo la página
    And busco "{propiedades.ventaCasa.propietario.ci_propietario}" por "CI"
    Then la fila "PROPIETARIO {marcador}" contiene "EDITADO"

  @alternativo @CA4 @HU08-05
  Scenario: HU08-05 Archivar y reactivar mueve el registro entre filtros
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/propietarios"
    When busco "{propiedades.ventaCasa.propietario.ci_propietario}" por "CI"
    And en la fila "{propiedades.ventaCasa.propietario.ci_propietario}" pulso "Archivar"
    And pulso el botón del diálogo "Archivar"
    Then el diálogo se cierra
    When selecciono "Archivados" en "Mostrar"
    And pulso el botón "Buscar"
    Then la fila "{propiedades.ventaCasa.propietario.ci_propietario}" contiene "Archivado"
    When en la fila "{propiedades.ventaCasa.propietario.ci_propietario}" pulso "Reactivar"
    And pulso el botón del diálogo "Reactivar"
    Then el diálogo se cierra
    When selecciono "Activos" en "Mostrar"
    And pulso el botón "Buscar"
    Then la fila "{propiedades.ventaCasa.propietario.ci_propietario}" contiene "Activo"
