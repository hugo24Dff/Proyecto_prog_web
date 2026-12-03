<?php

declare(strict_types=1);

class Database
{
    private static ?PDO $pdo = null;
    private static ?array $config = null;

    public static function getConfig(): array
    {
        if (self::$config !== null) {
            return self::$config;
        }

        $configPath = dirname(__DIR__, 2) . '/api/config.php';

        if (!file_exists($configPath)) {
            throw new RuntimeException(
                'Falta configurar api/config.php. Copia api/config.example.php como api/config.php.'
            );
        }

        $config = require $configPath;

        if (!is_array($config)) {
            throw new RuntimeException('Configuración de base de datos inválida.');
        }

        $usuario = strtolower(trim((string) ($config['user'] ?? '')));
        if (in_array($usuario, ['root', 'sa', 'postgres'], true)) {
            throw new RuntimeException(
                'Por seguridad está prohibido conectar la aplicación con un usuario administrador de base de datos.'
            );
        }

        self::$config = $config;
        return self::$config;
    }

    public static function getEncryptionKey(): string
    {
        $config = self::getConfig();
        $key = (string) ($config['encryption_key'] ?? '');

        if (strlen($key) < 16) {
            throw new RuntimeException('La clave de cifrado en api/config.php debe tener al menos 16 caracteres.');
        }

        return $key;
    }

    public static function connect(): PDO
    {
        if (self::$pdo !== null) {
            return self::$pdo;
        }

        $config = self::getConfig();
        $host = $config['host'] ?? 'localhost';
        $port = $config['port'] ?? 3306;
        $db   = $config['db'] ?? 'tekhstore_db';

        $dsn = "mysql:host={$host};port={$port};dbname={$db};charset=utf8mb4";

        self::$pdo = new PDO(
            $dsn,
            (string) $config['user'],
            (string) ($config['pass'] ?? ''),
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );

        return self::$pdo;
    }
}
