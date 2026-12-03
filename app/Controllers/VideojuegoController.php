<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Response.php';
require_once dirname(__DIR__) . '/Core/Auth.php';
require_once dirname(__DIR__) . '/Models/VideojuegoModel.php';

class VideojuegoController
{
    private VideojuegoModel $modelo;

    public function __construct()
    {
        $this->modelo = new VideojuegoModel();
    }

    public function handle(string $metodo): void
    {
        switch ($metodo) {
            case 'GET':
                $this->indexOrShow();
                break;

            case 'POST':
                Auth::requireAdmin();
                $datos = $this->validarDatos(Response::readJson());
                $creado = $this->modelo->crear($datos);
                Response::json($creado, 201);
                break;

            case 'PUT':
                Auth::requireAdmin();
                $id = Response::validateIntId($_GET['id'] ?? null, 'ID de videojuego');
                $datos = $this->validarDatos(Response::readJson());
                $actualizado = $this->modelo->actualizar($id, $datos);
                if (!$actualizado) {
                    Response::error('Videojuego no encontrado.', 404);
                }
                Response::json($actualizado);
                break;

            case 'PATCH':
                Auth::requireAdmin();
                $entrada = Response::readJson();
                $genero = trim((string) ($entrada['genero'] ?? ''));
                $descuento = filter_var($entrada['descuento'] ?? null, FILTER_VALIDATE_INT);

                if ($genero === '' || strlen($genero) > 80) {
                    Response::error('Debes indicar un género válido para aplicar el descuento.', 422);
                }
                if ($descuento === false || $descuento < 0 || $descuento > 90) {
                    Response::error('El descuento debe ser un número entero entre 0 y 90.', 422);
                }

                $afectados = $this->modelo->aplicarDescuentoPorGenero($genero, $descuento);
                Response::json([
                    'mensaje' => "Descuento del {$descuento}% aplicado en el género {$genero}.",
                    'afectados' => $afectados,
                ]);
                break;

            case 'DELETE':
                Auth::requireAdmin();
                $id = Response::validateIntId($_GET['id'] ?? null, 'ID de videojuego');

                try {
                    $eliminado = $this->modelo->eliminar($id);
                } catch (PDOException $e) {
                    if ($e->getCode() === '23000') {
                        Response::error(
                            'No se puede eliminar este videojuego porque ya forma parte de pedidos registrados.',
                            409
                        );
                    }
                    throw $e;
                }

                if (!$eliminado) {
                    Response::error('Videojuego no encontrado.', 404);
                }

                http_response_code(204);
                exit;

            default:
                header('Allow: GET, POST, PUT, PATCH, DELETE');
                Response::error('Método HTTP no permitido.', 405);
        }
    }

    private function indexOrShow(): void
    {
        if (isset($_GET['id'])) {
            $id = Response::validateIntId($_GET['id'], 'ID de videojuego');
            $juego = $this->modelo->obtenerPorId($id);
            if (!$juego) {
                Response::error('Videojuego no encontrado.', 404);
            }
            Response::json($juego);
        }

        $buscar = $_GET['buscar'] ?? '';
        if (!is_string($buscar)) {
            Response::error('Parámetro de búsqueda inválido.', 422);
        }

        $lista = $this->modelo->listar([
            'buscar' => $buscar,
            'genero' => is_string($_GET['genero'] ?? null) ? $_GET['genero'] : '',
            'ofertas' => !empty($_GET['ofertas']),
            'destacados' => !empty($_GET['destacados']),
            'orden' => is_string($_GET['orden'] ?? null) ? $_GET['orden'] : '',
        ]);

        Response::json($lista);
    }

    private function validarDatos(array $datos): array
    {
        $titulo = trim((string) ($datos['titulo'] ?? ''));
        $genero = trim((string) ($datos['genero'] ?? ''));
        $plataforma = trim((string) ($datos['plataforma'] ?? 'PC / Digital'));
        $desarrollador = trim((string) ($datos['desarrollador'] ?? 'Estudio Asociado'));
        $descripcion = trim((string) ($datos['descripcion'] ?? ''));
        $imagen = trim((string) ($datos['imagen'] ?? ''));

        if (mb_strlen($titulo) < 3 || mb_strlen($titulo) > 150) {
            Response::error('El título debe tener entre 3 y 150 caracteres.', 422);
        }
        if ($genero === '' || mb_strlen($genero) > 80) {
            Response::error('El género es obligatorio (máximo 80 caracteres).', 422);
        }
        if ($plataforma === '' || mb_strlen($plataforma) > 80) {
            Response::error('La plataforma es obligatoria (máximo 80 caracteres).', 422);
        }
        if ($desarrollador === '' || mb_strlen($desarrollador) > 120) {
            Response::error('El desarrollador es obligatorio (máximo 120 caracteres).', 422);
        }
        if (mb_strlen($descripcion) < 10 || mb_strlen($descripcion) > 10000) {
            Response::error('La descripción debe tener al menos 10 caracteres.', 422);
        }
        if ($imagen === '' || mb_strlen($imagen) > 500) {
            Response::error('La ruta o URL de la imagen es obligatoria.', 422);
        }

        $precio = $datos['precio'] ?? null;
        if (!is_numeric($precio) || !is_finite((float) $precio) || (float) $precio < 0 || (float) $precio > 99999999.99) {
            Response::error('El precio debe ser un número válido mayor o igual a 0.', 422);
        }

        $descuento = $datos['descuento'] ?? 0;
        if (!is_numeric($descuento) || (int) $descuento < 0 || (int) $descuento > 90) {
            Response::error('El descuento debe estar entre 0% y 90%.', 422);
        }

        $stock = $datos['stock'] ?? 25;
        if (!is_numeric($stock) || (int) $stock < 0 || (int) $stock > 100000) {
            Response::error('El stock debe ser un entero entre 0 y 100000.', 422);
        }

        $fecha = trim((string) ($datos['fecha_lanzamiento'] ?? ''));
        if ($fecha !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
            Response::error('La fecha de lanzamiento debe tener el formato AAAA-MM-DD.', 422);
        }

        return [
            'titulo' => $titulo,
            'genero' => $genero,
            'plataforma' => $plataforma,
            'desarrollador' => $desarrollador,
            'precio' => round((float) $precio, 2),
            'descuento' => (int) $descuento,
            'stock' => (int) $stock,
            'destacado' => !empty($datos['destacado']) ? 1 : 0,
            'fecha_lanzamiento' => $fecha !== '' ? $fecha : null,
            'descripcion' => $descripcion,
            'imagen' => $imagen,
        ];
    }
}
