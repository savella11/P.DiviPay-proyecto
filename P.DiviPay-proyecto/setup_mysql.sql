-- Script para configurar la base de datos MySQL para DiviPay
-- Ejecutar como usuario root o con privilegios suficientes

-- Crear la base de datos
CREATE DATABASE IF NOT EXISTS divipay 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Usar la base de datos
USE divipay;

-- Eliminar tablas existentes en orden correcto (para evitar problemas de foreign keys)
DROP TABLE IF EXISTS pagos;
DROP TABLE IF EXISTS gastos_participantes;
DROP TABLE IF EXISTS gastos;
DROP TABLE IF EXISTS invitaciones;
DROP TABLE IF EXISTS miembros_grupo;
DROP TABLE IF EXISTS grupos;
DROP TABLE IF EXISTS usuarios;

-- Tabla usuarios (compatible con modelo Python)
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    primer_nombre VARCHAR(50) NOT NULL,
    segundo_nombre VARCHAR(50),
    primer_apellido VARCHAR(50) NOT NULL,
    segundo_apellido VARCHAR(50),
    tipo_documento VARCHAR(50) NOT NULL,
    numero_documento VARCHAR(20) UNIQUE NOT NULL,
    correo VARCHAR(100) UNIQUE NOT NULL,
    telefono VARCHAR(15) NOT NULL,
    contrasena_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'usuario',
    verificado BOOLEAN DEFAULT FALSE,
    codigo_verificacion VARCHAR(6),
    codigo_expiracion DATETIME,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE
);

-- Tabla grupos
CREATE TABLE grupos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    creador_id INT NOT NULL,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (creador_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Tabla miembros de grupos (relación muchos a muchos)
CREATE TABLE miembros_grupo (
    usuario_id INT NOT NULL,
    grupo_id INT NOT NULL,
    fecha_union DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id, grupo_id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE
);

-- Tabla gastos
CREATE TABLE gastos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    descripcion VARCHAR(200) NOT NULL,
    monto DECIMAL(10, 2) NOT NULL,
    categoria VARCHAR(50),
    fecha_gasto DATE,
    pagado_por_id INT NOT NULL,
    grupo_id INT NOT NULL,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pagado_por_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE
);

-- Tabla participantes en gastos
CREATE TABLE gastos_participantes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    gasto_id INT NOT NULL,
    usuario_id INT NOT NULL,
    porcentaje DECIMAL(5, 2) NOT NULL,
    monto_asignado DECIMAL(10, 2) NOT NULL,
    pagado BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (gasto_id) REFERENCES gastos(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    UNIQUE KEY unique_gasto_usuario (gasto_id, usuario_id)
);

-- Tabla invitaciones
CREATE TABLE invitaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    correo VARCHAR(100) NOT NULL,
    grupo_id INT NOT NULL,
    invitado_por_id INT NOT NULL,
    codigo VARCHAR(50) UNIQUE NOT NULL,
    usado BOOLEAN DEFAULT FALSE,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_expiracion DATETIME,
    FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
    FOREIGN KEY (invitado_por_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Tabla pagos
CREATE TABLE pagos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    participante_id INT NOT NULL,
    monto DECIMAL(10, 2) NOT NULL,
    numero_referencia VARCHAR(50),
    estado VARCHAR(20) DEFAULT 'pendiente',
    fecha_pago DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_confirmacion DATETIME NULL,
    notas TEXT,
    FOREIGN KEY (participante_id) REFERENCES gastos_participantes(id) ON DELETE CASCADE
);