@HU14 @WEBADMIN
Feature: HU-14. Registro y administración de contratos de operación

  @positivo @CA1 @HU14-01
  Scenario: HU14-01 Consultar contrato operativo existente
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos"
    When busco "{propiedades.paraContrato.codigo_publico_propiedad}" por ""
    Then la fila "{propiedades.paraContrato.codigo_publico_propiedad}" contiene "Vigente"

  @negativo @CA2 @HU14-02
  Scenario: HU14-02 Una propiedad contratada no se ofrece nuevamente
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos"
    Given registro la persistencia QA actual
    When pulso el botón "Nuevo contrato"
    And pulso el botón del diálogo "Asignar propiedad"
    And completo el campo "Buscar propiedad" con "{propiedades.paraContrato.codigo_publico_propiedad}"
    And pulso el botón del diálogo "Buscar"
    Then veo el texto "No se encontraron propiedades disponibles"
    And la persistencia QA no cambia

  @positivo @CA1 @HU14-03
  Scenario: HU14-03 Crear contrato de contado y pasar la propiedad a vendida
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos"
    When pulso el botón "Nuevo contrato"
    And asigno al contrato la propiedad QA "sinTelefono"
    And asigno al contrato el cliente QA
    And completo el campo "Precio de cierre" con "29500"
    And pulso el botón del diálogo "Crear contrato"
    Then el diálogo se cierra
    When busco "{propiedades.sinTelefono.codigo_publico_propiedad}" por ""
    Then la fila "{propiedades.sinTelefono.codigo_publico_propiedad}" contiene "Vigente"
    And el registro QA de "propiedad" con "id_propiedad" igual a "{propiedades.sinTelefono.id_propiedad}" tiene "estado_propiedad" igual a "vendida"

  @positivo @CA5 @HU14-04
  Scenario: HU14-04 Eliminar un contrato sin pagos devuelve la propiedad a disponible
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos"
    When busco "{propiedades.paraContrato.codigo_publico_propiedad}" por ""
    And en la fila "{propiedades.paraContrato.codigo_publico_propiedad}" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar contrato"
    Then el diálogo se cierra
    And no aparece el texto "{propiedades.paraContrato.codigo_publico_propiedad}"
    And el registro QA de "propiedad" con "id_propiedad" igual a "{propiedades.paraContrato.id_propiedad}" tiene "estado_propiedad" igual a "disponible"
