<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Response.php';
require_once dirname(__DIR__) . '/Core/Auth.php';
require_once dirname(__DIR__) . '/Models/PedidoModel.php';

class PedidoController
{
    private PedidoModel $modelo;

    public function __construct()
    {
        $this->modelo = new PedidoModel();
    }

    public function handle(string $metodo): void
    {
        switch ($metodo) {
            case 'GET':
                $usuario = Auth::requireAuth();
                if (!empty($_GET['todos']) && $usuario['rol'] === 'admin') {
                    Response::json($this->modelo->listarTodos());
                }
                Response::json($this->modelo->listarPorUsuario($usuario['id']));
                break;

            case 'POST':
                $usuario = Auth::requireAuth();
                $entrada = Response::readJson();

                $items = $entrada['items'] ?? null;
                $metodoPago = trim((string) ($entrada['metodo_pago'] ?? 'Tarjeta'));
                $referencia = trim((string) ($entrada['referencia_pago'] ?? ''));
                $rfc = trim((string) ($entrada['rfc'] ?? ''));

                if (!is_array($items) || count($items) === 0) {
                    Response::error('Tu carrito está vacío. Agrega al menos un videojuego.', 422);
                }

                if (!in_array($metodoPago, ['Tarjeta', 'Transferencia', 'PayPal'], true)) {
                    Response::error('Método de pago no válido.', 422);
                }

                $digitos = preg_replace('/\D+/', '', $referencia);
                if (strlen($digitos) < 4) {
                    Response::error('Ingresa al menos los últimos 4 dígitos de tu referencia o tarjeta de pago.', 422);
                }

                if ($rfc !== '' && !preg_match('/^[A-Za-zÑñ&]{3,4}\d{6}[A-Za-z0-9]{3}$/', $rfc)) {
                    Response::error('El RFC opcional debe tener formato válido de 12 o 13 caracteres (ej. XAXX010101000).', 422);
                }

                $itemsLimpios = [];
                foreach ($items as $item) {
                    $juegoId = filter_var($item['videojuego_id'] ?? null, FILTER_VALIDATE_INT);
                    $cantidad = filter_var($item['cantidad'] ?? null, FILTER_VALIDATE_INT);

                    if ($juegoId === false || $juegoId < 1 || $cantidad === false || $cantidad < 1 || $cantidad > 20) {
                        Response::error('Cantidad o videojuego inválido en el carrito (máximo 20 unidades por juego).', 422);
                    }

                    $itemsLimpios[] = [
                        'videojuego_id' => $juegoId,
                        'cantidad' => $cantidad,
                    ];
                }

                try {
                    $pedido = $this->modelo->crearPedido(
                        $usuario['id'],
                        $itemsLimpios,
                        $metodoPago,
                        $referencia,
                        $rfc
                    );
                } catch (PDOException $e) {
                    if ($e->getCode() === '45000') {
                        $mensajeSql = $e->errorInfo[2] ?? 'No hay suficiente stock disponible para uno de los juegos.';
                        Response::error($mensajeSql, 409);
                    }
                    throw $e;
                }

                Response::json([
                    'mensaje' => 'Compra procesada correctamente. Tus claves digitales ya están disponibles.',
                    'pedido' => $pedido,
                ], 201);
                break;

            case 'PUT':
                Auth::requireAdmin();
                $id = Response::validateIntId($_GET['id'] ?? null, 'ID de pedido');
                $entrada = Response::readJson();
                $estado = (string) ($entrada['estado'] ?? '');

                if (!in_array($estado, ['pagado', 'entregado', 'cancelado'], true)) {
                    Response::error('Estado de pedido no válido.', 422);
                }

                $actualizado = $this->modelo->actualizarEstado($id, $estado);
                if (!$actualizado) {
                    Response::error('Pedido no encontrado.', 404);
                }
                Response::json($actualizado);
                break;

            default:
                header('Allow: GET, POST, PUT');
                Response::error('Método HTTP no permitido.', 405);
        }
    }
}
