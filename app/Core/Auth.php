<?php

declare(strict_types=1);

require_once __DIR__ . '/Database.php';
require_once __DIR__ . '/Response.php';

class Auth
{
    public static function startSession(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }

        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['SERVER_PORT'] ?? null) == 443);

        session_set_cookie_params([
            'lifetime' => 60 * 60 * 8,
            'path' => '/',
            'secure' => $isHttps,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);

        ini_set('session.use_strict_mode', '1');
        session_start();
    }

    public static function login(array $usuario): void
    {
        self::startSession();
        session_regenerate_id(true);
        $_SESSION['usuario_id'] = (int) $usuario['id'];
        $_SESSION['usuario_rol'] = $usuario['rol'];
    }

    public static function logout(): void
    {
        self::startSession();
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                $params['path'],
                $params['domain'],
                $params['secure'],
                $params['httponly']
            );
        }

        session_destroy();
    }

    public static function user(): ?array
    {
        self::startSession();

        $usuarioId = $_SESSION['usuario_id'] ?? null;
        if (!$usuarioId) {
            return null;
        }

        $pdo = Database::connect();
        $stmt = $pdo->prepare(
            'SELECT id, nombre, correo, telefono, edad, rol, activo, creado_en
             FROM usuarios
             WHERE id = :id AND activo = 1
             LIMIT 1'
        );
        $stmt->execute(['id' => (int) $usuarioId]);
        $usuario = $stmt->fetch();

        if (!$usuario) {
            self::logout();
            return null;
        }

        $usuario['id'] = (int) $usuario['id'];
        $usuario['edad'] = $usuario['edad'] !== null ? (int) $usuario['edad'] : null;
        $usuario['activo'] = (bool) $usuario['activo'];

        return $usuario;
    }

    public static function requireAuth(): array
    {
        $usuario = self::user();
        if (!$usuario) {
            Response::error('Debes iniciar sesión para realizar esta acción.', 401);
        }
        return $usuario;
    }

    public static function requireAdmin(): array
    {
        $usuario = self::requireAuth();
        if ($usuario['rol'] !== 'admin') {
            Response::error('Acceso denegado. Se requieren permisos de administrador.', 403);
        }
        return $usuario;
    }
}
