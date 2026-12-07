@HU07 @WEBADMIN
Feature: HU-07. Gestión de clientes

  @positivo @CA1 @HU07-01
  Scenario: HU07-01 Crear, consultar, actualizar y eliminar cliente sin relaciones
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/clientes"
    When pulso el botón "Nuevo cliente"
    And completo el campo "CI cliente" con "{ci}"
    And completo el campo "Nombres" con "PERSONA {marcador}"
    And completo el campo "Apellidos" con "PRUEBA"
    And pulso el botón del diálogo "Crear cliente"
    Then el diálogo se cierra
    When recargo la página
    And busco "{ci}" por "CI"
    Then hay una única fila con "PERSONA {marcador} PRUEBA"
    When en la fila "PERSONA {marcador} PRUEBA" pulso "Editar"
    And completo el campo "Apellidos" con "EDITADO"
    And pulso el botón del diálogo "Guardar cliente"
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

  @negativo @CA2 @HU07-02
  Scenario: HU07-02 Duplicidad de CI de cliente
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/clientes"
    When pulso el botón "Nuevo cliente"
    And completo el campo "CI cliente" con "{clienteExistente.ci_cliente}"
    And completo el campo "Nombres" con "DUPLICADO {marcador}"
    And completo el campo "Apellidos" con "PRUEBA"
    And envío el formulario para verificar el rechazo esperado
    Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
    And puedo corregir y cerrar el formulario sin recargar
    And el rechazo conserva todos los registros QA

  @positivo @CA3 @HU07-03
  Scenario: HU07-03 Archivar y reactivar conserva la identidad del cliente
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/clientes"
    When busco "{clienteExistente.ci_cliente}" por "CI"
    And en la fila "CLIENTE {marcador}" pulso "Archivar"
    And pulso el botón del diálogo "Archivar"
    And selecciono "Archivados" en "Mostrar"
    And pulso el botón "Buscar"
    Then la fila "CLIENTE {marcador}" contiene "Archivado"
    When en la fila "CLIENTE {marcador}" pulso "Reactivar"
    And pulso el botón del diálogo "Reactivar"
    And selecciono "Activos" en "Mostrar"
    And pulso el botón "Buscar"
    Then la fila "CLIENTE {marcador}" contiene "Activo"

  @negativo @CA5 @HU07-04
  Scenario: HU07-04 No elimina cliente vinculado
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/clientes"
    When busco "{clienteExistente.ci_cliente}" por "CI"
    Given registro la persistencia QA actual
    When en la fila "CLIENTE {marcador}" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar"
    Then veo el texto "No se puede eliminar el cliente porque tiene informacion vinculada"
    And la persistencia QA no cambia
