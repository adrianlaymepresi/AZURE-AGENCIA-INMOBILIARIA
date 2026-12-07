@HU13 @WEBADMIN
Feature: HU-13. Gestión de documentos de propiedad

  @positivo @CA1 @HU13-01
  Scenario: HU13-01 Cargar documento PDF en una propiedad
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos"
    When pulso el botón "Nuevo documento"
    And adjunto un archivo "pdf"
    And completo el campo "Nombre del documento" con "TITULO {marcador}"
    And selecciono "titulo" en "Tipo de documento"
    And pulso el botón del diálogo "Subir documento"
    Then el diálogo se cierra
    When recargo la página
    Then veo el texto "TITULO {marcador}"

  @negativo @CA2 @HU13-02
  Scenario: HU13-02 No permite documento sin archivo
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos"
    Given registro la persistencia QA actual
    When pulso el botón "Nuevo documento"
    And completo el campo "Nombre del documento" con "TITULO {marcador}"
    And pulso el botón del diálogo "Subir documento"
    Then veo el texto "Debes seleccionar un documento antes de continuar"
    And la persistencia QA no cambia

  @negativo @CA2 @HU13-03
  Scenario: HU13-03 Archivo ejecutable rechazado sin alterar los documentos
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos"
    Given registro la persistencia QA actual
    When pulso el botón "Nuevo documento"
    And adjunto un archivo "exe"
    And pulso el botón del diálogo "Subir documento"
    Then veo el texto "Solo se permiten archivos PDF, DOC, DOCX, XLS o XLSX"
    And la persistencia QA no cambia

  @negativo @CA2 @HU13-04
  Scenario: HU13-04 El documento que supera 5 MB se rechaza sin crear registros
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos"
    Given registro la persistencia QA actual
    When pulso el botón "Nuevo documento"
    And adjunto un archivo "pdf mayor al límite"
    And pulso el botón del diálogo "Subir documento"
    Then veo el texto "El documento supera el limite de 5 MB permitido"
    And la persistencia QA no cambia

  @positivo @CA4 @HU13-05
  Scenario: HU13-05 Editar, descargar y eliminar un documento de propiedad
    Given que inicio sesión como "broker"
    When abro la ruta administrativa "/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos"
    When pulso el botón "Nuevo documento"
    And adjunto un archivo "pdf"
    And completo el campo "Nombre del documento" con "Titulo {marcador}"
    And selecciono "titulo" en "Tipo de documento"
    And pulso el botón del diálogo "Subir documento"
    Then el diálogo se cierra
    When en la tarjeta "Titulo {marcador}" pulso "Editar"
    And completo el campo "Observaciones del documento" con "Texto actualizado"
    And pulso el botón del diálogo "Guardar documento"
    Then el diálogo se cierra
    When recargo la página
    Then veo el texto "Texto actualizado"
    When descargo el documento QA "Titulo {marcador}"
    Then el archivo responde mediante una URL temporal de Storage QA
    Given registro el objeto de "documentopropiedad" identificado por "Titulo {marcador}"
    When en la tarjeta "Titulo {marcador}" pulso "Eliminar"
    And pulso el botón del diálogo "Eliminar"
    Then el diálogo se cierra
    When recargo la página
    Then no aparece el texto "Titulo {marcador}"
    And el objeto registrado ya no existe en Storage
