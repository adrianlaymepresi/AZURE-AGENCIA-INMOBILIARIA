@HU26 @WEBPUBLICA
Feature: HU-26. Consulta del detalle público de una propiedad

  @positivo @CA1 @HU26-01
  Scenario: HU26-01 Detalle presenta descripción y características
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/{propiedades.ventaCasa.codigo_publico_propiedad}"
    Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
    And veo el encabezado "Descripcion"
    And veo el encabezado "Caracteristicas"

  @negativo @CA6 @HU26-02
  Scenario: HU26-02 Propiedad archivada no es pública
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/{propiedades.archivada.codigo_publico_propiedad}"
    Then veo el encabezado "Contenido no disponible"

  @negativo @CA6 @HU26-03
  Scenario: HU26-03 Propiedad vendida no es pública
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/{propiedades.vendida.codigo_publico_propiedad}"
    Then veo el encabezado "Contenido no disponible"

  @alternativo @CA3 @HU26-04
  Scenario: HU26-04 El detalle sin imágenes mantiene la dirección textual
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/{propiedades.anticreticoSinCoordenadas.codigo_publico_propiedad}"
    Then veo el texto "Imagenes disponibles pronto"
    And veo el texto "{propiedades.anticreticoSinCoordenadas.direccion.calle_direccion}"

  @positivo @CA2 @HU26-05
  Scenario: HU26-05 La galería permite ampliar la portada
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/{propiedades.ventaCasa.codigo_publico_propiedad}"
    Then veo la imagen "Imagen 1 de VENTACASA"
    When pulso el botón "Ampliar"
    Then la galería está ampliada
