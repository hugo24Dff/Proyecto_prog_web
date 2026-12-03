<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Database.php';

class PedidoModel
{
    private function generarClaveDigital(): string
    {
        $bloque = fn () => strtoupper(bin2hex(random_bytes(2)));
        return 'TEKH-' . $bloque() . '-' . $bloque() . '-' . $bloque();
    }

    public function crearPedido(
        int $usuarioId,
        array $items,
        string $metodoPago,
        string $referenciaPago,
        string $rfc = ''
    ): array {
        $pdo = Database::connect();
        $claveCifrado = Database::getEncryptionKey();

        $ultimos4 = preg_replace('/\D+/', '', $referenciaPago);
        $ultimos4 = substr($ultimos4 ?: '0000', -4);
        $enmascarado = '**** **** **** ' . str_pad($ultimos4, 4, '0', STR_PAD_LEFT);

        $datosSensiblesJson = json_encode([
            'referencia' => $enmascarado,
            'rfc' => strtoupper(trim($rfc)),
            'token' => bin2hex(random_bytes(8)),
        ], JSON_UNESCAPED_UNICODE);

        $pdo->beginTransaction();

        try {
            $stmtPedido = $pdo->prepare(
                'INSERT INTO pedidos (usuario_id, total, estado, metodo_pago, datos_pago_cifrados)
                 VALUES (:usuario_id, 0.00, :estado, :metodo_pago, AES_ENCRYPT(:datos_sensibles, :clave_cifrado))'
            );
            $stmtPedido->execute([
                'usuario_id' => $usuarioId,
                'estado' => 'pagado',
                'metodo_pago' => $metodoPago,
                'datos_sensibles' => $datosSensiblesJson,
                'clave_cifrado' => $claveCifrado,
            ]);

            $pedidoId = (int) $pdo->lastInsertId();

            foreach ($items as $item) {
                $claveDigital = $this->generarClaveDigital();
                $stmtProc = $pdo->prepare(
                    'CALL sp_agregar_item_pedido(
                        :pedido_id, :videojuego_id, :cantidad, :clave_cifrado, :clave_digital,
                        @subtotal, @mensaje
                    )'
                );
                $stmtProc->execute([
                    'pedido_id' => $pedidoId,
                    'videojuego_id' => (int) $item['videojuego_id'],
                    'cantidad' => (int) $item['cantidad'],
                    'clave_cifrado' => $claveCifrado,
                    'clave_digital' => $claveDigital,
                ]);
                $stmtProc->closeCursor();
            }

            $pdo->commit();

            return $this->obtenerPorId($pedidoId, $usuarioId, true);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function obtenerPorId(int $pedidoId, ?int $usuarioId = null, bool $esAdmin = false): ?array
    {
        $pdo = Database::connect();
        $claveCifrado = Database::getEncryptionKey();

        $sql = 'SELECT p.id, p.usuario_id, u.nombre AS usuario_nombre, u.correo AS usuario_correo,
                       p.total, p.estado, p.metodo_pago,
                       CAST(AES_DECRYPT(p.datos_pago_cifrados, :clave_cifrado) AS CHAR) AS datos_pago_json,
                       p.creado_en
                FROM pedidos p
                INNER JOIN usuarios u ON u.id = p.usuario_id
                WHERE p.id = :id';
        $params = [
            'id' => $pedidoId,
            'clave_cifrado' => $claveCifrado,
        ];

        if (!$esAdmin && $usuarioId !== null) {
            $sql .= ' AND p.usuario_id = :usuario_id';
            $params['usuario_id'] = $usuarioId;
        }

        $stmt = $pdo->prepare($sql . ' LIMIT 1');
        $stmt->execute($params);
        $pedido = $stmt->fetch();

        if (!$pedido) {
            return null;
        }

        return $this->hidratarPedido($pdo, $pedido, $claveCifrado);
    }

    public function listarPorUsuario(int $usuarioId): array
    {
        $pdo = Database::connect();
        $claveCifrado = Database::getEncryptionKey();

        $stmt = $pdo->prepare(
            'SELECT p.id, p.usuario_id, u.nombre AS usuario_nombre, u.correo AS usuario_correo,
                    p.total, p.estado, p.metodo_pago,
                    CAST(AES_DECRYPT(p.datos_pago_cifrados, :clave_cifrado) AS CHAR) AS datos_pago_json,
                    p.creado_en
             FROM pedidos p
             INNER JOIN usuarios u ON u.id = p.usuario_id
             WHERE p.usuario_id = :usuario_id
             ORDER BY p.id DESC'
        );
        $stmt->execute([
            'usuario_id' => $usuarioId,
            'clave_cifrado' => $claveCifrado,
        ]);

        return array_map(
            fn ($p) => $this->hidratarPedido($pdo, $p, $claveCifrado),
            $stmt->fetchAll()
        );
    }

    public function listarTodos(): array
    {
        $pdo = Database::connect();
        $claveCifrado = Database::getEncryptionKey();

        $stmt = $pdo->prepare(
            'SELECT p.id, p.usuario_id, u.nombre AS usuario_nombre, u.correo AS usuario_correo,
                    p.total, p.estado, p.metodo_pago,
                    CAST(AES_DECRYPT(p.datos_pago_cifrados, :clave_cifrado) AS CHAR) AS datos_pago_json,
                    p.creado_en
             FROM pedidos p
             INNER JOIN usuarios u ON u.id = p.usuario_id
             ORDER BY p.id DESC'
        );
        $stmt->execute(['clave_cifrado' => $claveCifrado]);

        return array_map(
            fn ($p) => $this->hidratarPedido($pdo, $p, $claveCifrado),
            $stmt->fetchAll()
        );
    }

    public function actualizarEstado(int $pedidoId, string $estado): ?array
    {
        $pdo = Database::connect();
        $stmt = $pdo->prepare('UPDATE pedidos SET estado = :estado WHERE id = :id');
        $stmt->execute([
            'id' => $pedidoId,
            'estado' => $estado,
        ]);

        return $this->obtenerPorId($pedidoId, null, true);
    }

    private function hidratarPedido(PDO $pdo, array $pedido, string $claveCifrado): array
    {
        $datosPago = json_decode((string) ($pedido['datos_pago_json'] ?? ''), true);
        unset($pedido['datos_pago_json']);

        $pedido['id'] = (int) $pedido['id'];
        $pedido['usuario_id'] = (int) $pedido['usuario_id'];
        $pedido['total'] = (float) $pedido['total'];
        $pedido['referencia_pago'] = $datosPago['referencia'] ?? '****';
        $pedido['rfc'] = $datosPago['rfc'] ?? '';

        $stmtItems = $pdo->prepare(
            'SELECT dp.id, dp.videojuego_id, v.titulo, v.imagen, dp.cantidad, dp.precio_unitario,
                    CAST(AES_DECRYPT(dp.clave_digital_cifrada, :clave_cifrado) AS CHAR) AS clave_digital
             FROM detalle_pedidos dp
             INNER JOIN videojuegos v ON v.id = dp.videojuego_id
             WHERE dp.pedido_id = :pedido_id
             ORDER BY dp.id ASC'
        );
        $stmtItems->execute([
            'pedido_id' => $pedido['id'],
            'clave_cifrado' => $claveCifrado,
        ]);

        $pedido['items'] = array_map(static function (array $item): array {
            $item['id'] = (int) $item['id'];
            $item['videojuego_id'] = (int) $item['videojuego_id'];
            $item['cantidad'] = (int) $item['cantidad'];
            $item['precio_unitario'] = (float) $item['precio_unitario'];
            return $item;
        }, $stmtItems->fetchAll());

        return $pedido;
    }
}
