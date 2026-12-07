@HU20 @WEBADMIN
Feature: HU-20. Búsqueda, filtrado, paginación y visualización administrativa

  @positivo @CA1 @HU20-01
  Scenario: HU20-01 La búsqueda por código devuelve una única propiedad
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/propiedades"
    When busco "{propiedades.ventaCasa.codigo_publico_propiedad}" por "Codigo publico"
    Then hay una única fila con "{propiedades.ventaCasa.codigo_publico_propiedad}"

  @negativo @CA1 @HU20-02
  Scenario: HU20-02 Una búsqueda inexistente no devuelve propiedades QA
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/propiedades"
    When busco "INEXISTENTE{marcador}" por "Codigo publico"
    Then no aparece el texto "{propiedades.ventaCasa.titulo_propiedad}"
