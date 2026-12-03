<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Database.php';

class NoticiaModel
{
    public static function formatear(array $noticia): array
    {
        $noticia['id'] = (int) $noticia['id'];
        $noticia['videojuego_id'] = $noticia['videojuego_id'] !== null ? (int) $noticia['videojuego_id'] : null;
        $noticia['publicado'] = (bool) $noticia['publicado'];
        return $noticia;
    }

    public function listar(bool $soloPublicadas = true): array
    {
        $pdo = Database::connect();
        $sql = 'SELECT n.*, v.titulo AS videojuego_titulo
                FROM noticias n
                LEFT JOIN videojuegos v ON v.id = n.videojuego_id';
        if ($soloPublicadas) {
            $sql .= ' WHERE n.publicado = 1';
        }
        $sql .= ' ORDER BY n.id DESC';

        $stmt = $pdo->query($sql);
        return array_map([self::class, 'formatear'], $stmt->fetchAll());
    }

    public function obtenerPorId(int $id): ?array
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare(
            'SELECT n.*, v.titulo AS videojuego_titulo
             FROM noticias n
             LEFT JOIN videojuegos v ON v.id = n.videojuego_id
             WHERE n.id = :id
             LIMIT 1'
        );
        $stmt->execute(['id' => $id]);
        $noticia = $stmt->fetch();

        return $noticia ? self::formatear($noticia) : null;
    }

    public function crear(array $datos): array
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare(
            'INSERT INTO noticias (titulo, categoria, resumen, contenido, videojuego_id, imagen, publicado)
             VALUES (:titulo, :categoria, :resumen, :contenido, :videojuego_id, :imagen, :publicado)'
        );
        $stmt->execute($datos);

        return $this->obtenerPorId((int) $pdo->lastInsertId());
    }

    public function actualizar(int $id, array $datos): ?array
    {
        $pdo = Database::connect();
        if (!$this->obtenerPorId($id)) {
            return null;
        }

        $stmt = $pdo->prepare(
            'UPDATE noticias
             SET titulo = :titulo,
                 categoria = :categoria,
                 resumen = :resumen,
                 contenido = :contenido,
                 videojuego_id = :videojuego_id,
                 imagen = :imagen,
                 publicado = :publicado
             WHERE id = :id'
        );
        $stmt->execute([...$datos, 'id' => $id]);

        return $this->obtenerPorId($id);
    }

    public function eliminar(int $id): bool
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare('DELETE FROM noticias WHERE id = :id');
        $stmt->execute(['id' => $id]);
        return $stmt->rowCount() > 0;
    }
}
