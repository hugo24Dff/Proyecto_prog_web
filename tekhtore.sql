-- ============================================================================
-- TEKHSTORE - Script de Base de Datos (Despliegue por Usuario Administrador/DBA)
-- Motor compatible: MySQL 8.0+ / MariaDB 10.6+
-- Nota de seguridad: Este archivo contiene instrucciones DDL y creación de
-- usuarios/privilegios; debe ejecutarse únicamente con una cuenta administrativa
-- durante el despliegue, NUNCA desde la aplicación web.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS tekhstore_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE tekhstore_db;

-- ============================================================================
-- 1. TABLAS PRINCIPALES
-- ============================================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    telefono VARCHAR(20) NULL,
    edad TINYINT UNSIGNED NULL CHECK (edad IS NULL OR (edad >= 18 AND edad <= 99)),
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('cliente', 'admin') NOT NULL DEFAULT 'cliente',
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS videojuegos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    genero VARCHAR(80) NOT NULL,
    plataforma VARCHAR(80) NOT NULL DEFAULT 'PC / Digital',
    desarrollador VARCHAR(120) NOT NULL DEFAULT 'Estudio Asociado',
    precio DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
    descuento TINYINT UNSIGNED NOT NULL DEFAULT 0 CHECK (descuento <= 90),
    stock INT UNSIGNED NOT NULL DEFAULT 25,
    destacado TINYINT(1) NOT NULL DEFAULT 0,
    fecha_lanzamiento DATE NULL,
    descripcion TEXT NOT NULL,
    imagen VARCHAR(500) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS noticias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(180) NOT NULL,
    categoria VARCHAR(60) NOT NULL DEFAULT 'Lanzamiento',
    resumen VARCHAR(350) NOT NULL,
    contenido TEXT NOT NULL,
    videojuego_id INT NULL,
    imagen VARCHAR(500) NOT NULL DEFAULT 'assets/img/star-wars-battlefront-2.jpg',
    publicado TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_noticias_videojuego
        FOREIGN KEY (videojuego_id) REFERENCES videojuegos(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00 CHECK (total >= 0),
    estado ENUM('pagado', 'entregado', 'cancelado') NOT NULL DEFAULT 'pagado',
    metodo_pago VARCHAR(40) NOT NULL DEFAULT 'Tarjeta',
    datos_pago_cifrados VARBINARY(512) NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pedidos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalle_pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    videojuego_id INT NOT NULL,
    cantidad INT UNSIGNED NOT NULL CHECK (cantidad >= 1),
    precio_unitario DECIMAL(10,2) NOT NULL CHECK (precio_unitario >= 0),
    clave_digital_cifrada VARBINARY(255) NOT NULL,
    CONSTRAINT fk_detalle_pedido
        FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_videojuego
        FOREIGN KEY (videojuego_id) REFERENCES videojuegos(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bitacora_videojuegos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    videojuego_id INT NULL,
    accion ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    titulo_anterior VARCHAR(150) NULL,
    titulo_nuevo VARCHAR(150) NULL,
    precio_anterior DECIMAL(10,2) NULL,
    precio_nuevo DECIMAL(10,2) NULL,
    stock_anterior INT NULL,
    stock_nuevo INT NULL,
    detalle VARCHAR(255) NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================================
-- 2. VISTAS (VIEWS)
-- ============================================================================

CREATE OR REPLACE VIEW vista_catalogo_publico AS
SELECT
    v.id,
    v.titulo,
    v.genero,
    v.plataforma,
    v.desarrollador,
    v.precio,
    v.descuento,
    ROUND(v.precio * (1 - (v.descuento / 100)), 2) AS precio_final,
    (v.descuento > 0) AS en_oferta,
    v.stock,
    v.destacado,
    v.fecha_lanzamiento,
    v.descripcion,
    v.imagen,
    v.creado_en,
    COALESCE(SUM(dp.cantidad), 0) AS total_vendidos
FROM videojuegos v
LEFT JOIN detalle_pedidos dp ON dp.videojuego_id = v.id
GROUP BY v.id;

CREATE OR REPLACE VIEW vista_resumen_admin AS
SELECT
    (SELECT COUNT(*) FROM videojuegos) AS total_videojuegos,
    (SELECT COUNT(*) FROM videojuegos WHERE descuento > 0) AS juegos_en_oferta,
    (SELECT COUNT(*) FROM videojuegos WHERE stock = 0) AS juegos_sin_stock,
    (SELECT COALESCE(ROUND(AVG(precio), 2), 0.00) FROM videojuegos) AS precio_promedio,
    (SELECT COUNT(*) FROM usuarios WHERE activo = 1) AS usuarios_activos,
    (SELECT COUNT(*) FROM pedidos WHERE estado <> 'cancelado') AS total_pedidos,
    (SELECT COALESCE(SUM(total), 0.00) FROM pedidos WHERE estado <> 'cancelado') AS ingresos_totales,
    (SELECT COUNT(*) FROM noticias WHERE publicado = 1) AS noticias_publicadas;

-- ============================================================================
-- 3. DISPARADORES (TRIGGERS) DE AUDITORÍA SOBRE VIDEOJUEGOS
-- ============================================================================

DROP TRIGGER IF EXISTS trg_videojuegos_after_insert;
DROP TRIGGER IF EXISTS trg_videojuegos_after_update;
DROP TRIGGER IF EXISTS trg_videojuegos_after_delete;

DELIMITER $$

CREATE TRIGGER trg_videojuegos_after_insert
AFTER INSERT ON videojuegos
FOR EACH ROW
BEGIN
    INSERT INTO bitacora_videojuegos (
        videojuego_id, accion, titulo_nuevo, precio_nuevo, stock_nuevo, detalle
    ) VALUES (
        NEW.id,
        'INSERT',
        NEW.titulo,
        NEW.precio,
        NEW.stock,
        CONCAT('Alta de videojuego: ', NEW.titulo, ' (Descuento: ', NEW.descuento, '%)')
    );
END$$

CREATE TRIGGER trg_videojuegos_after_update
AFTER UPDATE ON videojuegos
FOR EACH ROW
BEGIN
    INSERT INTO bitacora_videojuegos (
        videojuego_id, accion,
        titulo_anterior, titulo_nuevo,
        precio_anterior, precio_nuevo,
        stock_anterior, stock_nuevo,
        detalle
    ) VALUES (
        NEW.id,
        'UPDATE',
        OLD.titulo,
        NEW.titulo,
        OLD.precio,
        NEW.precio,
        OLD.stock,
        NEW.stock,
        CONCAT('Actualización de ', NEW.titulo, ' | Precio: ', OLD.precio, ' -> ', NEW.precio, ' | Stock: ', OLD.stock, ' -> ', NEW.stock)
    );
END$$

CREATE TRIGGER trg_videojuegos_after_delete
AFTER DELETE ON videojuegos
FOR EACH ROW
BEGIN
    INSERT INTO bitacora_videojuegos (
        videojuego_id, accion,
        titulo_anterior, precio_anterior, stock_anterior, detalle
    ) VALUES (
        OLD.id,
        'DELETE',
        OLD.titulo,
        OLD.precio,
        OLD.stock,
        CONCAT('Eliminación de videojuego: ', OLD.titulo)
    );
END$$

-- ============================================================================
-- 4. PROCEDIMIENTOS ALMACENADOS (STORED PROCEDURES)
-- ============================================================================

DROP PROCEDURE IF EXISTS sp_agregar_item_pedido$$
DROP PROCEDURE IF EXISTS sp_aplicar_descuento_genero$$

CREATE PROCEDURE sp_agregar_item_pedido(
    IN p_pedido_id INT,
    IN p_videojuego_id INT,
    IN p_cantidad INT,
    IN p_clave_cifrado VARCHAR(128),
    IN p_clave_digital VARCHAR(64),
    OUT p_subtotal DECIMAL(10,2),
    OUT p_mensaje VARCHAR(200)
)
BEGIN
    DECLARE v_precio DECIMAL(10,2);
    DECLARE v_descuento TINYINT UNSIGNED;
    DECLARE v_stock INT UNSIGNED;
    DECLARE v_titulo VARCHAR(150);
    DECLARE v_precio_final DECIMAL(10,2);

    IF p_cantidad IS NULL OR p_cantidad < 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La cantidad debe ser al menos 1.';
    END IF;

    SELECT titulo, precio, descuento, stock
      INTO v_titulo, v_precio, v_descuento, v_stock
      FROM videojuegos
     WHERE id = p_videojuego_id
     FOR UPDATE;

    IF v_titulo IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El videojuego seleccionado no existe.';
    END IF;

    IF v_stock < p_cantidad THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Stock insuficiente para completar la compra.';
    END IF;

    SET v_precio_final = ROUND(v_precio * (1 - (v_descuento / 100)), 2);
    SET p_subtotal = ROUND(v_precio_final * p_cantidad, 2);

    INSERT INTO detalle_pedidos (
        pedido_id, videojuego_id, cantidad, precio_unitario, clave_digital_cifrada
    ) VALUES (
        p_pedido_id,
        p_videojuego_id,
        p_cantidad,
        v_precio_final,
        AES_ENCRYPT(p_clave_digital, p_clave_cifrado)
    );

    UPDATE videojuegos
       SET stock = stock - p_cantidad
     WHERE id = p_videojuego_id;

    UPDATE pedidos
       SET total = total + p_subtotal
     WHERE id = p_pedido_id;

    SET p_mensaje = CONCAT('Agregado ', v_titulo, ' x', p_cantidad);
END$$

CREATE PROCEDURE sp_aplicar_descuento_genero(
    IN p_genero VARCHAR(80),
    IN p_descuento TINYINT UNSIGNED,
    OUT p_afectados INT
)
BEGIN
    IF p_descuento > 90 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El descuento máximo permitido es 90%.';
    END IF;

    UPDATE videojuegos
       SET descuento = p_descuento
     WHERE genero = p_genero;

    SET p_afectados = ROW_COUNT();
END$$

DELIMITER ;

-- ============================================================================
-- 5. DATOS INICIALES (SEED) CON CONTRASEÑAS HASHEADAS (BCRYPT)
-- ============================================================================

-- Admin demo: admin@tekhstore.com / AdminTekh2026!
-- Cliente demo: cliente@tekhstore.com / Cliente2026!
INSERT IGNORE INTO usuarios (id, nombre, correo, telefono, edad, password_hash, rol, activo) VALUES
(1, 'Administrador TEKH', 'admin@tekhstore.com', '6121000001', 26, '$2y$12$aQ4MaDLWmPFI9oyrDIfvReZ3XV2BB3M4Z4vtN0JSJcVt8ckOaDWlO', 'admin', 1),
(2, 'Gamer Demo', 'cliente@tekhstore.com', '6121000002', 22, '$2y$12$wTL9yDsHv.9QHANRxiDbVum.HyF.qtQnhbSWvYLG33xxekPMV1pxa', 'cliente', 1);

INSERT IGNORE INTO videojuegos (
    id, titulo, genero, plataforma, desarrollador, precio, descuento, stock, destacado, fecha_lanzamiento, descripcion, imagen
) VALUES
(
    1,
    'Rainbow Six Siege',
    'Acción',
    'PC / Steam / Ubisoft Connect',
    'Ubisoft Montreal',
    399.00,
    25,
    30,
    1,
    '2015-12-01',
    'Acción táctica y estrategia en equipos 5v5 con entornos altamente destructibles y operadores especializados.',
    'assets/img/rainbow-six-siege.jpg'
),
(
    2,
    'The King of Fighters XV',
    'Peleas',
    'PC / Steam',
    'SNK Corporation',
    799.00,
    15,
    20,
    1,
    '2022-02-17',
    'Combates clásicos 3 contra 3 con un elenco legendario de luchadores, rollback netcode y modo historia completo.',
    'assets/img/kof-xv.webp'
),
(
    3,
    'Batman: Arkham Knight',
    'Aventura',
    'PC / Steam / Epic',
    'Rocksteady Studios',
    299.00,
    40,
    35,
    0,
    '2015-06-23',
    'Explora Gotham City al completo en el épico cierre de la trilogía Arkham, ahora con el Batimóvil totalmente operable.',
    'assets/img/arkham-knight.png'
),
(
    4,
    'Star Wars Battlefront II',
    'Acción',
    'PC / EA App',
    'DICE',
    499.00,
    20,
    40,
    1,
    '2017-11-17',
    'Participa en batallas masivas del universo Star Wars a través de las tres eras cinematográficas, tanto en campaña como multijugador.',
    'assets/img/star-wars-battlefront-2.jpg'
),
(
    5,
    'Elden Ring',
    'RPG',
    'PC / Steam',
    'FromSoftware',
    1199.00,
    0,
    18,
    1,
    '2022-02-25',
    'Un vasto mundo abierto de fantasía oscura creado por Hidetaka Miyazaki y George R. R. Martin lleno de secretos y desafíos.',
    'assets/img/elden-ring.jpg'
),
(
    6,
    'Minecraft: Java & Bedrock Edition',
    'Supervivencia',
    'PC / Microsoft Store',
    'Mojang Studios',
    599.00,
    10,
    50,
    0,
    '2011-11-18',
    'Explora mundos infinitos y construye desde casas sencillas hasta grandiosos castillos en modo creativo o supervivencia.',
    'assets/img/minecraft.jpg'
);

INSERT IGNORE INTO noticias (id, titulo, categoria, resumen, contenido, videojuego_id, imagen, publicado) VALUES
(
    1,
    'Semana de Descuentos Tácticos en TEKHSTORE',
    'Oferta',
    'Aprovecha hasta 40% de descuento en títulos seleccionados de Acción y Aventura durante tiempo limitado.',
    'Esta semana reunimos nuestros mejores títulos de acción táctica y aventura con descuentos directos en tu clave digital. Al completar tu compra recibirás tu código de activación al instante en tu historial de pedidos.',
    1,
    'assets/img/rainbow-six-siege.jpg',
    1
),
(
    2,
    'Guía de Recomendaciones: RPG y Mundos Abiertos',
    'Recomendación',
    'Descubre por qué Elden Ring y Minecraft siguen encabezando las listas de horas jugadas este año.',
    'Si buscas experiencias inmersivas de larga duración, nuestra selección recomendada combina exploración desafiante en las Tierras Intermedias con creatividad sin límites en bloques.',
    5,
    'assets/img/elden-ring.jpg',
    1
),
(
    3,
    'Torneo Comunitario The King of Fighters XV',
    'Comunidad',
    'Inscripciones abiertas para el torneo amistoso de fin de mes organizado por la comunidad universitaria.',
    'Prepara tu equipo de tres luchadores y practica tus combos. Consulta la ficha de The King of Fighters XV para revisar requisitos de plataforma y disponibilidad inmediata.',
    2,
    'assets/img/kof-xv.webp',
    1
);

-- ============================================================================
-- 6. CONTROL DE ACCESO Y CONEXIÓN (MÍNIMO PRIVILEGIO)
-- ============================================================================
-- Usuario dedicado exclusivamente para el backend PHP (sin permisos DDL ni ADMIN).

CREATE USER IF NOT EXISTS 'tekhstore_app'@'localhost' IDENTIFIED BY 'TekhApp#2026!';
CREATE USER IF NOT EXISTS 'tekhstore_app'@'127.0.0.1' IDENTIFIED BY 'TekhApp#2026!';

REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'tekhstore_app'@'localhost';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'tekhstore_app'@'127.0.0.1';

GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE
   ON tekhstore_db.*
   TO 'tekhstore_app'@'localhost';

GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE
   ON tekhstore_db.*
   TO 'tekhstore_app'@'127.0.0.1';

FLUSH PRIVILEGES;
