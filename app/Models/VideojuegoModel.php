<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Database.php';

class VideojuegoModel
{
    public static function formatear(array $juego): array
    {
        $juego['id'] = (int) $juego['id'];
        $juego['precio'] = (float) $juego['precio'];
        $juego['descuento'] = (int) ($juego['descuento'] ?? 0);
        $juego['precio_final'] = isset($juego['precio_final'])
            ? (float) $juego['precio_final']
            : round($juego['precio'] * (1 - $juego['descuento'] / 100), 2);
        $juego['en_oferta'] = (bool) ($juego['en_oferta'] ?? ($juego['descuento'] > 0));
        $juego['stock'] = (int) ($juego['stock'] ?? 0);
        $juego['destacado'] = (bool) ($juego['destacado'] ?? false);
        $juego['total_vendidos'] = (int) ($juego['total_vendidos'] ?? 0);

        return $juego;
    }

    public function listar(array $filtros = []): array
    {
        $pdo = Database::connect();
        $sql = 'SELECT * FROM vista_catalogo_publico WHERE 1=1';
        $params = [];

        $buscar = trim((string) ($filtros['buscar'] ?? ''));
        if ($buscar !== '') {
            $sql .= ' AND (titulo LIKE :buscar_titulo OR genero LIKE :buscar_genero OR desarrollador LIKE :buscar_dev)';
            $like = "%{$buscar}%";
            $params['buscar_titulo'] = $like;
            $params['buscar_genero'] = $like;
            $params['buscar_dev'] = $like;
        }

        $genero = trim((string) ($filtros['genero'] ?? ''));
        if ($genero !== '' && strtolower($genero) !== 'todos') {
            $sql .= ' AND genero = :genero';
            $params['genero'] = $genero;
        }

        if (!empty($filtros['ofertas'])) {
            $sql .= ' AND descuento > 0';
        }

        if (!empty($filtros['destacados'])) {
            $sql .= ' AND destacado = 1';
        }

        $ordenMap = [
            'destacados' => 'destacado DESC, total_vendidos DESC, id ASC',
            'precio_asc' => 'precio_final ASC, id ASC',
            'precio_desc' => 'precio_final DESC, id ASC',
            'titulo_asc' => 'titulo ASC, id ASC',
            'recientes' => 'id DESC',
        ];
        $orden = $ordenMap[$filtros['orden'] ?? ''] ?? 'id ASC';
        $sql .= " ORDER BY {$orden}";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        return array_map([self::class, 'formatear'], $stmt->fetchAll());
    }

    public function obtenerPorId(int $id): ?array
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare('SELECT * FROM vista_catalogo_publico WHERE id = :id LIMIT 1');
        $stmt->execute(['id' => $id]);
        $juego = $stmt->fetch();

        return $juego ? self::formatear($juego) : null;
    }

    public function crear(array $datos): array
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare(
            'INSERT INTO videojuegos (
                titulo, genero, plataforma, desarrollador,
                precio, descuento, stock, destacado, fecha_lanzamiento,
                descripcion, imagen
            ) VALUES (
                :titulo, :genero, :plataforma, :desarrollador,
                :precio, :descuento, :stock, :destacado, :fecha_lanzamiento,
                :descripcion, :imagen
            )'
        );
        $stmt->execute($datos);

        $id = (int) $pdo->lastInsertId();
        return $this->obtenerPorId($id) ?? ['id' => $id, ...$datos];
    }

    public function actualizar(int $id, array $datos): ?array
    {
        $pdo = Database::connect();
        $existe = $this->obtenerPorId($id);
        if (!$existe) {
            return null;
        }

        $stmt = $pdo->prepare(
            'UPDATE videojuegos
             SET titulo = :titulo,
                 genero = :genero,
                 plataforma = :plataforma,
                 desarrollador = :desarrollador,
                 precio = :precio,
                 descuento = :descuento,
                 stock = :stock,
                 destacado = :destacado,
                 fecha_lanzamiento = :fecha_lanzamiento,
                 descripcion = :descripcion,
                 imagen = :imagen
             WHERE id = :id'
        );
        $stmt->execute([...$datos, 'id' => $id]);

        return $this->obtenerPorId($id);
    }

    public function eliminar(int $id): bool
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare('DELETE FROM videojuegos WHERE id = :id');
        $stmt->execute(['id' => $id]);

        return $stmt->rowCount() > 0;
    }

    public function aplicarDescuentoPorGenero(string $genero, int $descuento): int
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare('CALL sp_aplicar_descuento_genero(:genero, :descuento, @afectados)');
        $stmt->execute([
            'genero' => $genero,
            'descuento' => $descuento,
        ]);
        $stmt->closeCursor();

        $res = $pdo->query('SELECT @afectados AS afectados')->fetch();
        return (int) ($res['afectados'] ?? 0);
    }
}
