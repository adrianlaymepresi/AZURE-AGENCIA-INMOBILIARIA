@HU15 @WEBADMIN
Feature: HU-15. Gestión de pagos de contrato

  @positivo @CA1 @HU15-01
  Scenario: HU15-01 Consultar el cronograma de contado
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos/{contratoVigente.id_contrato_operacion}"
    Then veo el encabezado "Pagos de {propiedades.paraContrato.codigo_publico_propiedad}"
    And veo el texto "Pagar"

  @positivo @CA2 @HU15-02
  Scenario: HU15-02 Pago de la cuota habilitada persiste
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos/{contratoVigente.id_contrato_operacion}"
    When pulso el botón "Pagar"
    And completo el campo "Observaciones del pago" con "PAGO {marcador}"
    And pulso el botón del diálogo "Confirmar pago"
    Then el diálogo se cierra
    When recargo la página
    Then la fila "PAGO {marcador}" contiene "Pagado"
    And el registro QA de "contratooperacion" con "id_contrato_operacion" igual a "{contratoVigente.id_contrato_operacion}" tiene "estado_contrato" igual a "cerrado"

  @alternativo @CA4 @HU15-03
  Scenario: HU15-03 Anular el pago del día devuelve la cuota a pendiente
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos/{contratoVigente.id_contrato_operacion}"
    When pulso el botón "Pagar"
    And completo el campo "Observaciones del pago" con "PAGO {marcador}"
    And pulso el botón del diálogo "Confirmar pago"
    Then el diálogo se cierra
    When en la fila "PAGO {marcador}" pulso "Anular"
    And pulso el botón del diálogo "Anular pago"
    And recargo la página
    Then la fila "PAGO {marcador}" contiene "Anulado"
    And el botón "Pagar" es visible

  @negativo @CA3 @HU15-04 @contrato_en_cuotas
  Scenario: HU15-04 El cronograma habilita solo la siguiente cuota pendiente
    Given que inicio sesión como "secretaria"
    When abro la ruta administrativa "/pagos/{contratoVigente.id_contrato_operacion}"
    Then solo se puede pagar la cuota 1 de 12
