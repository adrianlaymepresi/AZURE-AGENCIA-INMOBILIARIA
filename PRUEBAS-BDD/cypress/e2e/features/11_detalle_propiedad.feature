@HU11 @WEBADMIN
Feature: HU-11. Gestión del detalle de propiedad

  @positivo @CA1 @HU11-01
  Scenario: HU11-01 Guardar características de una propiedad
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades"
    When busco "{propiedades.paraArchivos.codigo_publico_propiedad}" por "Codigo publico"
    When en la fila "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Editar"
    And pulso el botón del diálogo "Guardar propiedad y seguir"
    And completo el campo "Numero de dormitorios" con "2"
    And completo el campo "Numero de banos" con "1"
    And completo el campo "Numero de ambientes" con "5"
    And guardo el formulario activo
    Then el diálogo se cierra
    And el registro QA de "detallepropiedad" con "id_propiedad" igual a "{propiedades.paraArchivos.id_propiedad}" tiene "num_dormitorios" igual a "2"
    And el registro QA de "detallepropiedad" con "id_propiedad" igual a "{propiedades.paraArchivos.id_propiedad}" tiene "num_ambientes" igual a "5"

  @negativo @CA3 @HU11-02
  Scenario: HU11-02 Dormitorios no pueden superar ambientes
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades"
    When busco "{propiedades.alquilerDepto.codigo_publico_propiedad}" por "Codigo publico"
    When en la fila "{propiedades.alquilerDepto.codigo_publico_propiedad}" pulso "Editar"
    And pulso el botón del diálogo "Guardar propiedad y seguir"
    And completo el campo "Numero de dormitorios" con "6"
    And completo el campo "Numero de ambientes" con "3"
    And envío el formulario para verificar el rechazo esperado
    Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
    And puedo corregir y cerrar el formulario sin recargar
    And el rechazo conserva todos los registros QA
