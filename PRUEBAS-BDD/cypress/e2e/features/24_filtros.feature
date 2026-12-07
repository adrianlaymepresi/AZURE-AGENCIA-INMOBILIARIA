@HU24 @WEBPUBLICA
Feature: HU-24. Filtrado de propiedades públicas

  @positivo @CA4 @HU24-01
  Scenario: HU24-01 Filtros comerciales combinados conservan sus valores
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda={marcador}"
    When selecciono "venta" en "Operacion"
    And completo el campo "Precio min." con "150000"
    And completo el campo "Dormitorios" con "4"
    And marco la casilla "Piscina"
    And pulso el botón "Filtrar"
    Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
    And no aparece el texto "{propiedades.alquilerDepto.titulo_propiedad}"
    And el campo "Operacion" conserva "venta"
    And el campo "Precio min." conserva "150000"

  @alternativo @CA5 @HU24-02
  Scenario: HU24-02 Limpiar elimina los filtros previos
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda={marcador}&departamento=COCHABAMBA"
    When pulso el enlace "Limpiar"
    Then la ruta actual es "/propiedades"
    And el campo "Buscar" conserva ""

  @positivo @CA1 @HU24-03
  Scenario: HU24-03 El filtro de texto identifica una propiedad por su código
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades"
    When completo el campo "Buscar" con "{propiedades.ventaCasa.codigo_publico_propiedad}"
    And pulso el botón "Filtrar"
    Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
    And no aparece el texto "{propiedades.alquilerDepto.titulo_propiedad}"
