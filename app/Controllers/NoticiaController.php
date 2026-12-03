<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Response.php';
require_once dirname(__DIR__) . '/Core/Auth.php';
require_once dirname(__DIR__) . '/Models/NoticiaModel.php';

class NoticiaController
{
    private NoticiaModel $modelo;

    public function __construct()
    {
        $this->modelo = new NoticiaModel();
    }

    public function handle(string $metodo): void
    {
        switch ($metodo) {
            case 'GET':
                if (isset($_GET['id'])) {
                    $id = Response::validateIntId($_GET['id'], 'ID de noticia');
                    $noticia = $this->modelo->obtenerPorId($id);
                    if (!$noticia) {
                        Response::error('Noticia no encontrada.', 404);
                    }
                    Response::json($noticia);
                }

                $incluirBorradores = false;
                if (!empty($_GET['todas'])) {
                    $usuario = Auth::user();
                    $incluirBorradores = $usuario !== null && $usuario['rol'] === 'admin';
                }

                Response::json($this->modelo->listar(!$incluirBorradores));
                break;

            case 'POST':
                Auth::requireAdmin();
                $datos = $this->validarDatos(Response::readJson());
                Response::json($this->modelo->crear($datos), 201);
                break;

            case 'PUT':
                Auth::requireAdmin();
                $id = Response::validateIntId($_GET['id'] ?? null, 'ID de noticia');
                $datos = $this->validarDatos(Response::readJson());
                $actualizada = $this->modelo->actualizar($id, $datos);
                if (!$actualizada) {
                    Response::error('Noticia no encontrada.', 404);
                }
                Response::json($actualizada);
                break;

            case 'DELETE':
                Auth::requireAdmin();
                $id = Response::validateIntId($_GET['id'] ?? null, 'ID de noticia');
                if (!$this->modelo->eliminar($id)) {
                    Response::error('Noticia no encontrada.', 404);
                }
                http_response_code(204);
                exit;

            default:
                header('Allow: GET, POST, PUT, DELETE');
                Response::error('Método HTTP no permitido.', 405);
        }
    }

    private function validarDatos(array $datos): array
    {
        $titulo = trim((string) ($datos['titulo'] ?? ''));
        $categoria = trim((string) ($datos['categoria'] ?? 'Lanzamiento'));
        $resumen = trim((string) ($datos['resumen'] ?? ''));
        $contenido = trim((string) ($datos['contenido'] ?? ''));
        $imagen = trim((string) ($datos['imagen'] ?? 'assets/img/star-wars-battlefront-2.jpg'));
        $juegoRaw = $datos['videojuego_id'] ?? null;

        if (mb_strlen($titulo) < 5 || mb_strlen($titulo) > 180) {
            Response::error('El título de la noticia debe tener entre 5 y 180 caracteres.', 422);
        }
        if ($categoria === '' || mb_strlen($categoria) > 60) {
            Response::error('La categoría es obligatoria (máximo 60 caracteres).', 422);
        }
        if (mb_strlen($resumen) < 10 || mb_strlen($resumen) > 350) {
            Response::error('El resumen debe tener entre 10 y 350 caracteres.', 422);
        }
        if (mb_strlen($contenido) < 15 || mb_strlen($contenido) > 15000) {
            Response::error('El contenido debe tener al menos 15 caracteres.', 422);
        }
        if ($imagen === '' || mb_strlen($imagen) > 500) {
            Response::error('La imagen es obligatoria.', 422);
        }

        $videojuegoId = null;
        if ($juegoRaw !== null && $juegoRaw !== '') {
            $videojuegoId = Response::validateIntId($juegoRaw, 'Videojuego relacionado');
        }

        return [
            'titulo' => $titulo,
            'categoria' => $categoria,
            'resumen' => $resumen,
            'contenido' => $contenido,
            'videojuego_id' => $videojuegoId,
            'imagen' => $imagen,
            'publicado' => array_key_exists('publicado', $datos) ? (!empty($datos['publicado']) ? 1 : 0) : 1,
        ];
    }
}
