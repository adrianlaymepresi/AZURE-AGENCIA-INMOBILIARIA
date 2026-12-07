@HU12 @WEBADMIN
Feature: HU-12. Gestión de imágenes de propiedad

  @positivo @CA2 @HU12-01
  Scenario: HU12-01 Primera imagen queda como portada
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/imagenes"
    When pulso el botón "Nueva imagen"
    And adjunto un archivo "png"
    And completo el campo "Descripcion de la imagen" con "FACHADA {marcador}"
    And pulso el botón del diálogo "Subir imagen"
    Then el diálogo se cierra
    When recargo la página
    Then veo el texto "Portada principal"
    And veo el texto "FACHADA {marcador}"

  @negativo @CA3 @HU12-02
  Scenario: HU12-02 GIF rechazado sin guardar imagen
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/imagenes"
    Given registro la persistencia QA actual
    When pulso el botón "Nueva imagen"
    And adjunto un archivo "gif"
    And pulso el botón del diálogo "Subir imagen"
    Then veo el texto "JPG, PNG, WEBP o AVIF"
    And la persistencia QA no cambia

  @alternativo @CA2 @HU12-03
  Scenario: HU12-03 Cambiar la portada deja una única imagen principal
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.ventaCasa.id_propiedad}/imagenes"
    When marco la imagen "Imagen 2 de VENTACASA" como portada
    And pulso el botón del diálogo "Cambiar portada"
    Then el diálogo se cierra
    And solo la imagen "Imagen 2 de VENTACASA" es portada de la propiedad QA "ventaCasa"

  @negativo @CA3 @HU12-04
  Scenario: HU12-04 La galería rechaza una imagen que supera 300 KB
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/imagenes"
    Given registro la persistencia QA actual
    When pulso el botón "Nueva imagen"
    And adjunto un archivo "png mayor al límite"
    And pulso el botón del diálogo "Subir imagen"
    Then veo el texto "La imagen supera el limite de 300 KB permitido"
    And la persistencia QA no cambia

  @positivo @CA4 @HU12-05
  Scenario: HU12-05 Reordenar imágenes secundarias conserva la portada
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.ventaCasa.id_propiedad}/imagenes"
    When en la tarjeta "Imagen 3 de VENTACASA" pulso "Subir"
    And pulso el botón del diálogo "Cambiar posicion"
    Then el diálogo se cierra
    And el registro QA de "imagenpropiedad" con "descripcion_imagen" igual a "Imagen 3 de VENTACASA" tiene "orden_imagen" igual a "1"
    And solo la imagen "Imagen 1 de VENTACASA" es portada de la propiedad QA "ventaCasa"

  @positivo @CA5 @HU12-06
  Scenario: HU12-06 Eliminar una imagen secundaria retira su objeto de Storage
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.ventaCasa.id_propiedad}/imagenes"
    Given registro el objeto de "imagenpropiedad" identificado por "Imagen 3 de VENTACASA"
    When en la tarjeta "Imagen 3 de VENTACASA" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar"
    Then el diálogo se cierra
    When recargo la página
    Then veo el texto "Portada principal"
    And no aparece el texto "Imagen 3 de VENTACASA"
    And el objeto registrado ya no existe en Storage
