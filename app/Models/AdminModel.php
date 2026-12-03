<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Database.php';

class AdminModel
{
    public function obtenerResumen(): array
    {
        $pdo = Database::connect();
        $row = $pdo->query('SELECT * FROM vista_resumen_admin LIMIT 1')->fetch() ?: [];

        return [
            'total_videojuegos' => (int) ($row['total_videojuegos'] ?? 0),
            'juegos_en_oferta' => (int) ($row['juegos_en_oferta'] ?? 0),
            'juegos_sin_stock' => (int) ($row['juegos_sin_stock'] ?? 0),
            'precio_promedio' => (float) ($row['precio_promedio'] ?? 0),
            'usuarios_activos' => (int) ($row['usuarios_activos'] ?? 0),
            'total_pedidos' => (int) ($row['total_pedidos'] ?? 0),
            'ingresos_totales' => (float) ($row['ingresos_totales'] ?? 0),
            'noticias_publicadas' => (int) ($row['noticias_publicadas'] ?? 0),
        ];
    }

    public function obtenerBitacora(int $limite = 40): array
    {
        $pdo = Database::connect();
        $limiteSeguro = max(1, min(100, $limite));
        $stmt = $pdo->prepare(
            'SELECT id, videojuego_id, accion, titulo_anterior, titulo_nuevo,
                    precio_anterior, precio_nuevo, stock_anterior, stock_nuevo,
                    detalle, fecha
             FROM bitacora_videojuegos
             ORDER BY id DESC
             LIMIT :limite'
        );
        $stmt->bindValue(':limite', $limiteSeguro, PDO::PARAM_INT);
        $stmt->execute();

        return array_map(static function (array $fila): array {
            $fila['id'] = (int) $fila['id'];
            $fila['videojuego_id'] = $fila['videojuego_id'] !== null ? (int) $fila['videojuego_id'] : null;
            $fila['precio_anterior'] = $fila['precio_anterior'] !== null ? (float) $fila['precio_anterior'] : null;
            $fila['precio_nuevo'] = $fila['precio_nuevo'] !== null ? (float) $fila['precio_nuevo'] : null;
            $fila['stock_anterior'] = $fila['stock_anterior'] !== null ? (int) $fila['stock_anterior'] : null;
            $fila['stock_nuevo'] = $fila['stock_nuevo'] !== null ? (int) $fila['stock_nuevo'] : null;
            return $fila;
        }, $stmt->fetchAll());
    }
}
