@HU27 @WEBPUBLICA
Feature: HU-27. Visualización del perfil público de asesor

  @positivo @CA2 @HU27-01
  Scenario: HU27-01 Perfil muestra al asesor y sus propiedades
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/asesores/{usuarios.asesor.nombre_usuario}"
    Then veo el encabezado "{usuarios.asesor.nombre_completo}"
    And veo el encabezado "Propiedades asignadas"
    And veo el texto "{propiedades.ventaCasa.titulo_propiedad}"

  @negativo @CA4 @HU27-02
  Scenario: HU27-02 Perfil de asesorInactivo no disponible
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/asesores/{usuarios.asesorInactivo.nombre_usuario}"
    Then veo el encabezado "Contenido no disponible"

  @negativo @CA4 @HU27-03
  Scenario: HU27-03 Perfil de administrador no disponible
    Given que dispongo de datos QA aislados
    When abro la ruta pública "/asesores/{usuarios.administrador.nombre_usuario}"
    Then veo el encabezado "Contenido no disponible"
