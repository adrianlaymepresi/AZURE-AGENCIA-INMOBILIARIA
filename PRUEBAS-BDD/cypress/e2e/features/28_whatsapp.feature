@HU28 @WEBPUBLICA
Feature: HU-28. Contacto público por WhatsApp

  @positivo @CA2 @HU28-01
  Scenario: HU28-01 Enlace contextual sin enviar mensajes
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/{propiedades.ventaCasa.codigo_publico_propiedad}"
    Then el enlace WhatsApp corresponde al asesor y a la propiedad

  @negativo @CA4 @HU28-02
  Scenario: HU28-02 Sin teléfono no ofrece WhatsApp
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades/{propiedades.sinTelefono.codigo_publico_propiedad}"
    Then no existe enlace WhatsApp

  @positivo @CA3 @HU28-03
  Scenario: HU28-03 Gerencia ofrece un enlace de contacto general
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/"
    Then el contacto del broker abre un mensaje general de WhatsApp
