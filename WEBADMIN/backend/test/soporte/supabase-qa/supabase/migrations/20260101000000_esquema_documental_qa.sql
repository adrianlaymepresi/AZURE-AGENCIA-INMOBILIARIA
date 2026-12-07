-- Esquema QA reproducido literalmente desde WEBADMIN/BASEDATOSUPABASE.md.
-- Uso exclusivo para pruebas locales efimeras. No aplicar en produccion.

-- EXTENSIONES
create extension if not exists pgcrypto;

-- SECUENCIAS
create sequence if not exists seq_codigo_venta start 1;
create sequence if not exists seq_codigo_alquiler start 1;
create sequence if not exists seq_codigo_anticretico start 1;

-- TABLAS
create table if not exists rol (
    id_rol serial primary key,
    nombre_rol varchar(50) not null unique,
    descripcion_rol varchar(200),
    es_activo_rol boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists empleado (
    id_empleado uuid primary key default gen_random_uuid(),
    ci_empleado varchar(20) not null unique,
    nombres_completo_empleado varchar(120) not null,
    apellidos_completo_empleado varchar(120) not null,
    correo_electronico_empleado varchar(120) not null unique,
    fecha_nacimiento_empleado date,
    sexo_empleado bit(1) not null default B'0', -- 0 es MASCULINO, 1 es FEMENINO
    telefono_empleado varchar(20),
    es_activo_empleado boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz
);

create table if not exists usuario (
    id_usuario uuid primary key default gen_random_uuid(),
    id_empleado uuid not null references empleado(id_empleado),
    id_rol integer not null references rol(id_rol),
    nombre_usuario varchar(60) not null unique,
    contrasenia_usuario varchar(255) not null,
    ultima_sesion_usuario timestamptz,

    nombre_bucket_foto_usuario varchar(100),
    ruta_foto_usuario varchar(500),
    url_foto_usuario varchar(500),
    tipo_mime_foto_usuario varchar(100),
    tamano_bytes_foto_usuario bigint,
    fecha_actualizacion_foto_usuario timestamptz,

    es_activo_usuario boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz
);

create table if not exists cliente (
    id_cliente uuid primary key default gen_random_uuid(),
    ci_cliente varchar(20) not null unique,
    nombres_completo_cliente varchar(120) not null,
    apellidos_completo_cliente varchar(120) not null,
    telefono_cliente varchar(20),
    correo_electronico_cliente varchar(120),
    preferencia_zona_cliente varchar(200),
    presupuesto_max_cliente decimal(12,2),
    origen_cliente varchar(60),
    id_usuario_registrador uuid references usuario(id_usuario),
    es_activo_cliente boolean not null default true,
    fecha_registro_cliente timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    constraint ck_cliente_presupuesto_max_cliente check (presupuesto_max_cliente is null or presupuesto_max_cliente >= 0),
    constraint ck_cliente_origen_cliente check (origen_cliente is null or origen_cliente in ('web', 'referido', 'redes_sociales', 'otro'))
);

create table if not exists propietario (
    id_propietario uuid primary key default gen_random_uuid(),
    ci_propietario varchar(20) not null unique,
    nombres_completo_propietario varchar(120) not null,
    apellidos_completo_propietario varchar(120) not null,
    fecha_nacimiento_propietario date,
    telefono_propietario varchar(20),
    correo_electronico_propietario varchar(120),
    es_activo_propietario boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz
);

create table if not exists direccion (
    id_direccion uuid primary key default gen_random_uuid(),

    departamento_direccion varchar(80),
    ciudad_direccion varchar(80) not null,
    zona_direccion varchar(80),
    calle_direccion varchar(150) not null,

    latitud_direccion decimal(12,8),
    longitud_direccion decimal(12,8),

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint ck_direccion_departamento check (
        departamento_direccion is null or departamento_direccion in (
            'CHUQUISACA',
            'LA PAZ',
            'COCHABAMBA',
            'ORURO',
            'POTOSI',
            'TARIJA',
            'SANTA CRUZ',
            'BENI',
            'PANDO'
        )
    )
);

create table if not exists propiedad (
    id_propiedad uuid primary key default gen_random_uuid(),
    id_direccion uuid not null references direccion(id_direccion),
    id_propietario uuid not null references propietario(id_propietario),
    codigo_publico_propiedad varchar(30) not null unique,
    codigo_catastral_propiedad varchar(50),
    titulo_propiedad varchar(160) not null,
    descripcion_propiedad varchar(1000),
    precio_publicado_propiedad decimal(12,2) not null,
    superficie_propiedad decimal(12,2),
    tipo_operacion_propiedad varchar(20) not null,
    estado_propiedad varchar(20) not null default 'disponible',
    id_usuario_captador uuid references usuario(id_usuario),
    id_usuario_colocador uuid references usuario(id_usuario),
    fecha_captacion_propiedad date,
    fecha_publicacion_propiedad date,
    fecha_cierre_propiedad date,
    porcentaje_captacion_propiedad decimal(5,2) default 0,
    porcentaje_colocacion_propiedad decimal(5,2) default 0,
    porcentaje_ganancia_empresa_propiedad decimal(5,2) default 0,
    es_activo_propiedad boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    constraint ck_propiedad_precio_publicado_propiedad check (precio_publicado_propiedad >= 0),
    constraint ck_propiedad_superficie_propiedad check (superficie_propiedad is null or superficie_propiedad >= 0),
    constraint ck_propiedad_tipo_operacion_propiedad check (tipo_operacion_propiedad in ('venta', 'alquiler', 'anticretico')),
    constraint ck_propiedad_estado_propiedad check (estado_propiedad in ('disponible', 'reservada', 'vendida', 'alquilada', 'anticretada', 'inactiva')),
    constraint ck_propiedad_porcentaje_captacion_propiedad check (porcentaje_captacion_propiedad >= 0 and porcentaje_captacion_propiedad <= 100),
    constraint ck_propiedad_porcentaje_colocacion_propiedad check (porcentaje_colocacion_propiedad >= 0 and porcentaje_colocacion_propiedad <= 100),
    constraint ck_propiedad_porcentaje_ganancia_empresa_propiedad check (
        porcentaje_ganancia_empresa_propiedad >= 0
        and porcentaje_ganancia_empresa_propiedad <= 100
    )
);

create table if not exists detallepropiedad (
    id_detalle uuid primary key default gen_random_uuid(),
    id_propiedad uuid not null unique references propiedad(id_propiedad) on delete cascade,

    num_dormitorios integer not null default 0,
    num_banos integer not null default 0,
    num_ambientes integer not null default 0,
    num_pisos integer,
    piso_propiedad varchar(30),
    numero_unidad_propiedad varchar(30),
    capacidad_estacionamiento integer not null default 0,

    superficie_construida decimal(12,2),

    tiene_jardin boolean not null default false,
    tiene_piscina boolean not null default false,
    tiene_garaje boolean not null default false,
    tiene_garaje_techado boolean not null default false,
    tiene_ascensor boolean not null default false,
    tiene_balcon boolean not null default false,
    tiene_terraza boolean not null default false,
    tiene_sala_estar boolean not null default false,
    tiene_cocina_equipada boolean not null default false,
    tiene_lavanderia boolean not null default false,
    tiene_deposito boolean not null default false,
    tiene_escritorio boolean not null default false,
    tiene_parrillero boolean not null default false,

    tiene_gas_domiciliario boolean not null default false,
    tiene_agua_domiciliaria boolean not null default false,
    tiene_electricidad_domiciliaria boolean not null default false,
    tiene_internet boolean not null default false,

    tiene_amoblado boolean not null default false,
    acepta_mascotas boolean not null default false,

    antiguedad_anios integer,
    estado_construccion varchar(50),

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint ck_detallepropiedad_num_dormitorios check (num_dormitorios >= 0),
    constraint ck_detallepropiedad_num_banos check (num_banos >= 0),
    constraint ck_detallepropiedad_num_ambientes check (num_ambientes >= 0),
    constraint ck_detallepropiedad_num_pisos check (num_pisos is null or num_pisos >= 0),
    constraint ck_detallepropiedad_capacidad_estacionamiento check (capacidad_estacionamiento >= 0),
    constraint ck_detallepropiedad_superficie_construida check (superficie_construida is null or superficie_construida >= 0),
    constraint ck_detallepropiedad_antiguedad_anios check (antiguedad_anios is null or antiguedad_anios >= 0),
    constraint ck_detallepropiedad_estado_construccion check (
        estado_construccion is null or estado_construccion in ('nuevo', 'bueno', 'regular', 'a_refaccionar', 'en_construccion')
    )
);

create table if not exists imagenpropiedad (
    id_imagen uuid primary key default gen_random_uuid(),
    id_propiedad uuid not null references propiedad(id_propiedad) on delete cascade,
    nombre_bucket varchar(100) not null,
    ruta_archivo varchar(500) not null,
    url_imagen varchar(500),
    descripcion_imagen varchar(200),
    es_portada_imagen boolean not null default false,
    orden_imagen integer not null default 0,
    tipo_mime_imagen varchar(100),
    tamano_bytes_imagen bigint,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists documentopropiedad (
    id_documento uuid primary key default gen_random_uuid(),
    id_propiedad uuid not null references propiedad(id_propiedad) on delete cascade,
    nombre_archivo_original varchar(255),
    tipo_documento varchar(40) not null,
    nombre_bucket varchar(100) not null,
    ruta_archivo_documento varchar(500) not null,
    url_publica_documento varchar(500),
    tipo_mime_documento varchar(100),
    tamano_bytes_documento bigint,
    observaciones_documento varchar(400),
    fecha_subida_documento timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint ck_documentopropiedad_tipo_documento check (tipo_documento in ('exclusividad', 'contrato', 'titulo', 'plano', 'otro'))
);

create table if not exists citavisita (
    id_cita uuid primary key default gen_random_uuid(),
    id_propiedad uuid not null references propiedad(id_propiedad),
    id_cliente uuid references cliente(id_cliente),
    id_usuario_asesor uuid not null references usuario(id_usuario),

    fecha_inicio_cita timestamptz not null,
    fecha_fin_cita timestamptz not null,
    duracion_minutos_cita integer not null default 60,

    lugar_encuentro_cita varchar(200),
    estado_cita varchar(30) not null default 'pendiente',
    nota_cita varchar(400),
    motivo_cancelacion_cita varchar(300),
    observacion_resultado_cita varchar(400),

    recordatorio_minutos_cita integer not null default 30,
    es_activo_cita boolean not null default true,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint ck_citavisita_estado_cita check (
        estado_cita in (
            'pendiente',
            'confirmada',
            'realizada',
            'cancelada',
            'no_asistio_cliente',
            'no_asistio_asesor'
        )
    ),
    constraint ck_citavisita_recordatorio_minutos_cita check (
        recordatorio_minutos_cita >= 0
    ),
    constraint ck_citavisita_duracion_minutos_cita check (
        duracion_minutos_cita > 0
    ),
    constraint ck_citavisita_rango_fecha check (
        fecha_fin_cita > fecha_inicio_cita
    ),
    constraint ck_citavisita_motivo_cancelacion check (
        estado_cita <> 'cancelada'
        or motivo_cancelacion_cita is not null
    )
);

create table if not exists contratooperacion (
    id_contrato_operacion uuid primary key default gen_random_uuid(),

    id_propiedad uuid not null references propiedad(id_propiedad),
    id_cliente uuid not null references cliente(id_cliente),
    id_usuario_colocador uuid references usuario(id_usuario),

    tipo_operacion_contrato varchar(20) not null,
    modalidad_pago_contrato varchar(30) not null,
    numero_cuotas_contrato integer not null default 1,

    precio_cierre_contrato decimal(12,2) not null,

    fecha_inicio_contrato date not null,
    fecha_fin_contrato date,
    fecha_cierre_contrato date,

    estado_contrato varchar(20) not null default 'vigente',
    observaciones_contrato varchar(400),

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint ck_contratooperacion_tipo_operacion_contrato check (
        tipo_operacion_contrato in ('venta', 'alquiler', 'anticretico')
    ),

    constraint ck_contratooperacion_modalidad_pago_contrato check (
        modalidad_pago_contrato in ('contado', 'cuotas')
    ),

    constraint ck_contratooperacion_estado_contrato check (
        estado_contrato in ('vigente', 'cerrado', 'anulado')
    ),

    constraint ck_contratooperacion_precio_cierre_contrato check (
        precio_cierre_contrato > 0
    ),

    constraint ck_contratooperacion_numero_cuotas_contrato check (
        numero_cuotas_contrato >= 1 and numero_cuotas_contrato <= 24
    ),

    constraint ck_contratooperacion_reglas_tipo_modalidad_cuotas check (
        (
            tipo_operacion_contrato = 'anticretico'
            and modalidad_pago_contrato = 'contado'
            and numero_cuotas_contrato = 1
        )
        or
        (
            tipo_operacion_contrato = 'alquiler'
            and modalidad_pago_contrato = 'cuotas'
            and numero_cuotas_contrato = 12
        )
        or
        (
            tipo_operacion_contrato = 'venta'
            and modalidad_pago_contrato = 'contado'
            and numero_cuotas_contrato = 1
        )
        or
        (
            tipo_operacion_contrato = 'venta'
            and modalidad_pago_contrato = 'cuotas'
            and numero_cuotas_contrato between 2 and 24
        )
    ),

    constraint ck_contratooperacion_fechas_alquiler check (
        tipo_operacion_contrato <> 'alquiler'
        or (
            fecha_fin_contrato is not null
            and fecha_fin_contrato > fecha_inicio_contrato
        )
    )
);

create table if not exists pago (
    id_pago uuid primary key default gen_random_uuid(),

    id_contrato_operacion uuid not null references contratooperacion(id_contrato_operacion) on delete cascade,

    numero_cuota_pago integer not null,
    monto_pago decimal(12,2) not null,
    fecha_programada_pago date not null,
    fecha_realizada_pago date,

    estado_pago varchar(20) not null default 'pendiente',
    observaciones_pago varchar(300),

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint ck_pago_numero_cuota_pago check (
        numero_cuota_pago > 0
    ),

    constraint ck_pago_monto_pago check (
        monto_pago > 0
    ),

    constraint ck_pago_estado_pago check (
        estado_pago in ('pendiente', 'pagado', 'vencido', 'anulado')
    ),

    constraint ck_pago_fecha_realizada_pago check (
        fecha_realizada_pago is null
        or fecha_realizada_pago >= fecha_programada_pago
    ),

    constraint uq_pago_contrato_numero_cuota unique (
        id_contrato_operacion,
        numero_cuota_pago
    )
);

-- INDICES

create index if not exists idx_usuario_id_empleado on usuario(id_empleado);
create index if not exists idx_usuario_id_rol on usuario(id_rol);

create index if not exists idx_empleado_ci_empleado on empleado(ci_empleado);

create index if not exists idx_cliente_id_usuario_registrador on cliente(id_usuario_registrador);
create index if not exists idx_cliente_origen_cliente on cliente(origen_cliente);
create index if not exists idx_cliente_ci_cliente on cliente(ci_cliente);

create index if not exists idx_propietario_ci_propietario on propietario(ci_propietario);

create index if not exists idx_propiedad_id_propietario on propiedad(id_propietario);
create index if not exists idx_propiedad_id_direccion on propiedad(id_direccion);
create index if not exists idx_propiedad_id_usuario_captador on propiedad(id_usuario_captador);
create index if not exists idx_propiedad_id_usuario_colocador on propiedad(id_usuario_colocador);
create index if not exists idx_propiedad_tipo_operacion_propiedad on propiedad(tipo_operacion_propiedad);
create index if not exists idx_propiedad_estado_propiedad on propiedad(estado_propiedad);
create index if not exists idx_propiedad_precio_publicado_propiedad on propiedad(precio_publicado_propiedad);
create index if not exists idx_propiedad_fecha_publicacion_propiedad on propiedad(fecha_publicacion_propiedad);
create index if not exists idx_propiedad_codigo_catastral_propiedad
on propiedad(codigo_catastral_propiedad);

create index if not exists idx_detallepropiedad_id_propiedad on detallepropiedad(id_propiedad);
create index if not exists idx_detallepropiedad_num_dormitorios on detallepropiedad(num_dormitorios);
create index if not exists idx_detallepropiedad_num_banos on detallepropiedad(num_banos);
create index if not exists idx_detallepropiedad_num_ambientes on detallepropiedad(num_ambientes);
create index if not exists idx_detallepropiedad_estado_construccion on detallepropiedad(estado_construccion);
create index if not exists idx_detallepropiedad_piso_propiedad on detallepropiedad(piso_propiedad);
create index if not exists idx_detallepropiedad_numero_unidad_propiedad on detallepropiedad(numero_unidad_propiedad);
create index if not exists idx_detallepropiedad_superficie_construida on detallepropiedad(superficie_construida);

create index if not exists idx_direccion_departamento_ciudad_zona
on direccion(departamento_direccion, ciudad_direccion, zona_direccion);
create index if not exists idx_direccion_ciudad_zona
on direccion(ciudad_direccion, zona_direccion);

create index if not exists idx_imagenpropiedad_id_propiedad on imagenpropiedad(id_propiedad);

create index if not exists idx_documentopropiedad_id_propiedad on documentopropiedad(id_propiedad);

create index if not exists idx_citavisita_id_propiedad 
on citavisita(id_propiedad);
create index if not exists idx_citavisita_id_cliente 
on citavisita(id_cliente);
create index if not exists idx_citavisita_id_usuario_asesor 
on citavisita(id_usuario_asesor);
create index if not exists idx_citavisita_fecha_inicio_cita 
on citavisita(fecha_inicio_cita);
create index if not exists idx_citavisita_fecha_fin_cita 
on citavisita(fecha_fin_cita);
create index if not exists idx_citavisita_estado_cita 
on citavisita(estado_cita);
create index if not exists idx_citavisita_es_activo_cita 
on citavisita(es_activo_cita);

create index if not exists idx_contratooperacion_id_propiedad
on contratooperacion(id_propiedad);

create index if not exists idx_contratooperacion_id_cliente
on contratooperacion(id_cliente);

create index if not exists idx_contratooperacion_id_usuario_colocador
on contratooperacion(id_usuario_colocador);

create index if not exists idx_contratooperacion_tipo_operacion_contrato
on contratooperacion(tipo_operacion_contrato);

create index if not exists idx_contratooperacion_estado_contrato
on contratooperacion(estado_contrato);

create index if not exists idx_contratooperacion_modalidad_pago_contrato
on contratooperacion(modalidad_pago_contrato);

create index if not exists idx_contratooperacion_fecha_inicio_contrato
on contratooperacion(fecha_inicio_contrato);

create index if not exists idx_contratooperacion_fecha_cierre_contrato
on contratooperacion(fecha_cierre_contrato);

create index if not exists idx_pago_id_contrato_operacion
on pago(id_contrato_operacion);

create index if not exists idx_pago_estado_pago
on pago(estado_pago);

create index if not exists idx_pago_fecha_programada_pago
on pago(fecha_programada_pago);

create index if not exists idx_pago_fecha_realizada_pago
on pago(fecha_realizada_pago);