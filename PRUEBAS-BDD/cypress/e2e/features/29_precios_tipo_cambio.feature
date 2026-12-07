@HU29 @WEBPUBLICA
Feature: HU-29. Visualización de montos de referencia con tipo de cambio

  @positivo @CA1 @HU29-01
  Scenario: HU29-01 El precio muestra ambas monedas
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda={marcador}&departamento=COCHABAMBA"
    Then la tarjeta de alquiler muestra dólares y bolivianos

  @negativo @CA4 @HU29-02
  Scenario: HU29-02 El visitante no puede editar el tipo de cambio
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda={marcador}"
    Then el botón "Guardar tipo de cambio" no está disponible

  @positivo @CA2 @HU29-03
  Scenario: HU29-03 La referencia en bolivianos es el producto del precio por el cambio
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/propiedades?busqueda={marcador}&departamento=COCHABAMBA"
    Then la conversión pública de alquiler usa el tipo vigente
