@HU23 @WEBPUBLICA
Feature: HU-23. Consulta del catálogo público de propiedades

  @positivo @CA1 @HU23-01
  Scenario: HU23-01 El catálogo respeta todas las exclusiones públicas
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda={marcador}"
    Then el catálogo muestra solo las propiedades públicas QA

  @negativo @CA5 @HU23-02
  Scenario: HU23-02 Búsqueda sin coincidencias presenta estado vacío
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda=INEXISTENTE{marcador}"
    Then veo el encabezado "Sin resultados"

  @positivo @CA3 @HU23-03
  Scenario: HU23-03 Cada tarjeta muestra portada o alternativa según la propiedad
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda={marcador}"
    Then la tarjeta de la propiedad QA "ventaCasa" muestra la portada
    And la tarjeta de la propiedad QA "alquilerDepto" muestra la alternativa sin foto
