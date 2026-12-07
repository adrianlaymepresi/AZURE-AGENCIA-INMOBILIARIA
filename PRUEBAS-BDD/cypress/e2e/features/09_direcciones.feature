@HU09 @WEBADMIN
Feature: HU-09. Gestión de direcciones inmobiliarias

  @positivo @CA1 @HU09-01
  Scenario: HU09-01 Consultar dirección vinculada a una propiedad QA
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/direcciones"
    When busco "{propiedades.ventaCasa.direccion.calle_direccion}" por ""
    Then veo el texto "{propiedades.ventaCasa.direccion.calle_direccion}"

  @alternativo @CA4 @HU09-02
  Scenario: HU09-02 Formulario permite registrar una dirección
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/direcciones"
    When pulso el botón "Nueva direccion"
    Then veo el texto "Crear direccion"

  @positivo @CA4 @HU09-03
  Scenario: HU09-03 Registrar dirección mediante selección manual sin proveedor externo
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/direcciones"
    When pulso el botón "Nueva direccion"
    And selecciono el punto manual del mapa
    And completo el campo "Zona" con "ZONA {marcador}"
    And completo el campo "Calle o referencia" con "CALLE NUEVA {marcador}"
    And pulso el botón del diálogo "Crear direccion"
    Then el diálogo se cierra
    When recargo la página
    And busco "CALLE NUEVA {marcador}" por ""
    Then veo el texto "CALLE NUEVA {marcador}"

  @alternativo @CA4 @HU09-04 @direccion_sin_coordenadas @hallazgo_conocido
  Scenario: HU09-04 Una dirección existente sin coordenadas se puede consultar
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/direcciones"
    When busco "{propiedades.anticreticoSinCoordenadas.direccion.calle_direccion}" por ""
    Then veo el texto "{propiedades.anticreticoSinCoordenadas.direccion.calle_direccion}"
