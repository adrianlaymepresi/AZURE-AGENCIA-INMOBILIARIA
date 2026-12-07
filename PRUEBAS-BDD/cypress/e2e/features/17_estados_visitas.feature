@HU17 @WEBADMIN
Feature: HU-17. Gestión de estados de visitas

  @positivo @CA1 @HU17-01
  Scenario: HU17-01 Confirmar visita pendiente antes de su inicio
    Given que inicio sesión como "secretaria"
    Given que existe una visita futura pendiente QA
    When abro la ruta administrativa "/visitas"
    And busco "{visita.fecha}" por ""
    And en la fila "{propiedades.paraVisita.codigo_publico_propiedad}" pulso "Confirmar"
    And pulso el botón del diálogo "Confirmar cita"
    Then la fila "{propiedades.paraVisita.codigo_publico_propiedad}" contiene "Confirmada"
    When recargo la página
    And busco "{visita.fecha}" por ""
    Then la fila "{propiedades.paraVisita.codigo_publico_propiedad}" contiene "Confirmada"

  @positivo @CA2 @HU17-02
  Scenario: HU17-02 Cancelar conserva la visita archivada
    Given que inicio sesión como "secretaria"
    Given que existe una visita futura pendiente QA
    When abro la ruta administrativa "/visitas"
    And busco "{visita.fecha}" por ""
    And en la fila "{propiedades.paraVisita.codigo_publico_propiedad}" pulso "Cancelar"
    And pulso el botón del diálogo "Cancelar cita"
    And selecciono "todos" en "Mostrar"
    And pulso el botón "Buscar"
    Then la fila "{propiedades.paraVisita.codigo_publico_propiedad}" contiene "Cancelada"
