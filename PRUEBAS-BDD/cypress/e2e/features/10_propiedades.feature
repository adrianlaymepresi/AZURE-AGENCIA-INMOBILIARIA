@HU10 @WEBADMIN
Feature: HU-10. Registro y administración de propiedades

  @positivo @CA1 @HU10-01
  Scenario: HU10-01 Consultar información comercial de una propiedad
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades"
    When busco "{propiedades.ventaCasa.codigo_publico_propiedad}" por "Codigo publico"
    When en la fila "{propiedades.ventaCasa.codigo_publico_propiedad}" pulso "Ver info"
    Then veo el texto "{propiedades.ventaCasa.titulo_propiedad}"

  @negativo @CA5 @HU10-02
  Scenario: HU10-02 Porcentajes que exceden el máximo no persisten
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades"
    When busco "{propiedades.paraArchivos.codigo_publico_propiedad}" por "Codigo publico"
    Given registro la persistencia QA actual
    When en la fila "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Editar"
    And completo el campo "Porcentaje captacion" con "20"
    And completo el campo "Porcentaje colocacion" con "20"
    And completo el campo "Porcentaje ganancia empresa" con "30"
    And pulso el botón del diálogo "Guardar propiedad y seguir"
    Then veo el texto "no puede superar el 49%"
    And la persistencia QA no cambia

  @positivo @CA4 @HU10-03
  Scenario: HU10-03 Cambiar la operación genera un código público nuevo
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades"
    When busco "{propiedades.paraArchivos.codigo_publico_propiedad}" por "Codigo publico"
    When en la fila "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Editar"
    And selecciono "alquiler" en "Tipo de operacion"
    And pulso el botón del diálogo "Guardar propiedad y seguir"
    And pulso el botón del diálogo "Cambiar y regenerar codigo"
    Then el campo "Codigo publico actual" empieza por "ALQUILER-"
    Then la propiedad QA "paraArchivos" tiene código público de "alquiler"

  @positivo @CA1 @HU10-04
  Scenario: HU10-04 Crear una propiedad desde una base genera un código y conserva sus vínculos
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades"
    When pulso el botón "Nueva propiedad"
    And pulso el botón del diálogo "Buscar propiedad base"
    And completo el campo "Codigo base" con "{propiedades.paraArchivos.codigo_publico_propiedad}"
    And pulso el botón del diálogo "Buscar base"
    And en la tarjeta "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Copiar datos"
    And completo el campo "Titulo" con "Casa nueva {marcador}"
    And pulso el botón del diálogo "Crear propiedad y seguir"
    Then el campo "Codigo publico actual" empieza por "VENTA-"
    When completo el campo "Numero de dormitorios" con "1"
    And completo el campo "Numero de ambientes" con "2"
    And pulso el botón del diálogo "Crear detalle y finalizar"
    Then el diálogo se cierra
    When busco "Casa nueva {marcador}" por "Titulo"
    Then la fila "Casa nueva {marcador}" contiene "Disponible"
    And el registro QA de "propiedad" con "titulo_propiedad" igual a "Casa nueva {marcador}" tiene "id_propietario" igual a "{propiedades.paraArchivos.propietario.id_propietario}"
    And el registro QA de "propiedad" con "titulo_propiedad" igual a "Casa nueva {marcador}" tiene "id_direccion" igual a "{propiedades.paraArchivos.direccion.id_direccion}"
    And el registro QA de "propiedad" con "titulo_propiedad" igual a "Casa nueva {marcador}" tiene "id_usuario_colocador" igual a "{usuarios.asesor.id_usuario}"
