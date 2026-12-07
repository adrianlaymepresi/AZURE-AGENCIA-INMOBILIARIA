@HU30 @WEBPUBLICA
Feature: HU-30. Experiencia responsive del sitio público

  @positivo @CA3 @HU30-01
  Scenario: HU30-01 El menú móvil se abre sin desborde
    Given que dispongo de datos QA aislados
    When uso una pantalla de 390 por 844
    And abro la ruta pública "/propiedades"
    And pulso el botón "Abrir menú"
    Then el botón "Cerrar menú" es visible
    And la página no desborda horizontalmente

  @alternativo @CA5 @HU30-02
  Scenario: HU30-02 Catálogo adaptable a 390 píxeles
    Given que dispongo de datos QA aislados
    When uso una pantalla de 390 por 844
    And abro la ruta pública "/propiedades?busqueda={marcador}"
    Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
    And la página no desborda horizontalmente

  @alternativo @CA5 @HU30-03
  Scenario: HU30-03 Catálogo adaptable a 768 píxeles
    Given que dispongo de datos QA aislados
    When uso una pantalla de 768 por 1024
    And abro la ruta pública "/propiedades?busqueda={marcador}"
    Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
    And la página no desborda horizontalmente

  @alternativo @CA5 @HU30-04
  Scenario: HU30-04 Catálogo adaptable a 1440 píxeles
    Given que dispongo de datos QA aislados
    When uso una pantalla de 1440 por 1000
    And abro la ruta pública "/propiedades?busqueda={marcador}"
    Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
    And la página no desborda horizontalmente
