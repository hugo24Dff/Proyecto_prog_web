<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Database.php';

class UsuarioModel
{
    public static function formatearPublico(array $usuario): array
    {
        unset($usuario['password_hash']);
        $usuario['id'] = (int) $usuario['id'];
        $usuario['edad'] = $usuario['edad'] !== null ? (int) $usuario['edad'] : null;
        $usuario['activo'] = (bool) $usuario['activo'];
        if (isset($usuario['total_pedidos'])) {
            $usuario['total_pedidos'] = (int) $usuario['total_pedidos'];
        }
        return $usuario;
    }

    public function buscarPorCorreo(string $correo): ?array
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare(
            'SELECT id, nombre, correo, telefono, edad, password_hash, rol, activo, creado_en
             FROM usuarios
             WHERE correo = :correo
             LIMIT 1'
        );
        $stmt->execute(['correo' => mb_strtolower(trim($correo))]);
        $usuario = $stmt->fetch();

        return $usuario ?: null;
    }

    public function buscarPorId(int $id): ?array
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare(
            'SELECT id, nombre, correo, telefono, edad, rol, activo, creado_en
             FROM usuarios
             WHERE id = :id
             LIMIT 1'
        );
        $stmt->execute(['id' => $id]);
        $usuario = $stmt->fetch();

        return $usuario ? self::formatearPublico($usuario) : null;
    }

    public function crear(array $datos): array
    {
        $pdo = Database::connect();
        $hash = password_hash($datos['password'], PASSWORD_DEFAULT);

        $stmt = $pdo->prepare(
            'INSERT INTO usuarios (nombre, correo, telefono, edad, password_hash, rol, activo)
             VALUES (:nombre, :correo, :telefono, :edad, :password_hash, :rol, :activo)'
        );

        $stmt->execute([
            'nombre' => $datos['nombre'],
            'correo' => mb_strtolower($datos['correo']),
            'telefono' => $datos['telefono'],
            'edad' => $datos['edad'],
            'password_hash' => $hash,
            'rol' => $datos['rol'] ?? 'cliente',
            'activo' => $datos['activo'] ?? 1,
        ]);

        $id = (int) $pdo->lastInsertId();
        return $this->buscarPorId($id);
    }

    public function listarTodos(): array
    {
        $pdo = Database::connect();
        $stmt = $pdo->query(
            'SELECT u.id, u.nombre, u.correo, u.telefono, u.edad, u.rol, u.activo, u.creado_en,
                    COUNT(p.id) AS total_pedidos
             FROM usuarios u
             LEFT JOIN pedidos p ON p.usuario_id = u.id
             GROUP BY u.id
             ORDER BY u.id ASC'
        );

        return array_map([self::class, 'formatearPublico'], $stmt->fetchAll());
    }

    public function actualizarPerfil(int $id, array $datos): ?array
    {
        $pdo = Database::connect();
        $sql = 'UPDATE usuarios SET nombre = :nombre, telefono = :telefono, edad = :edad';
        $params = [
            'id' => $id,
            'nombre' => $datos['nombre'],
            'telefono' => $datos['telefono'],
            'edad' => $datos['edad'],
        ];

        if (!empty($datos['password'])) {
            $sql .= ', password_hash = :password_hash';
            $params['password_hash'] = password_hash($datos['password'], PASSWORD_DEFAULT);
        }

        $sql .= ' WHERE id = :id';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        return $this->buscarPorId($id);
    }

    public function actualizarAdmin(int $id, array $datos): ?array
    {
        $pdo = Database::connect();
        if (!$this->buscarPorId($id)) {
            return null;
        }

        $stmt = $pdo->prepare(
            'UPDATE usuarios
             SET nombre = :nombre,
                 telefono = :telefono,
                 rol = :rol,
                 activo = :activo
             WHERE id = :id'
        );
        $stmt->execute([
            'id' => $id,
            'nombre' => $datos['nombre'],
            'telefono' => $datos['telefono'],
            'rol' => $datos['rol'],
            'activo' => $datos['activo'] ? 1 : 0,
        ]);

        return $this->buscarPorId($id);
    }

    public function eliminar(int $id): bool
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare('DELETE FROM usuarios WHERE id = :id');
        $stmt->execute(['id' => $id]);
        return $stmt->rowCount() > 0;
    }
}
