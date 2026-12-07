@HU25 @WEBPUBLICA
Feature: HU-25. Visualización del mapa público de propiedades

  @positivo @CA2 @HU25-01
  Scenario: HU25-01 Mapa excluye propiedades sin coordenadas
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/mapa?busqueda={marcador}"
    Then veo el encabezado "Mapa de propiedades"
    And hay 5 marcadores de propiedades

  @positivo @CA4 @HU25-02
  Scenario: HU25-02 Marcador filtrado navega a su propiedad
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/mapa?busqueda={marcador}&departamento=COCHABAMBA"
    Then hay 1 marcadores de propiedades
    When pulso el único marcador del mapa
    Then la ruta actual es "/propiedades/{propiedades.alquilerDepto.codigo_publico_propiedad}"
    And veo el encabezado "{propiedades.alquilerDepto.titulo_propiedad}"

  @alternativo @CA5 @HU25-03
  Scenario: HU25-03 Los filtros sin coordenadas tienen un estado vacío
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/mapa?busqueda={propiedades.anticreticoSinCoordenadas.codigo_publico_propiedad}"
    Then veo el texto "No hay propiedades con coordenadas para esos filtros"
