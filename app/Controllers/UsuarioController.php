<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Response.php';
require_once dirname(__DIR__) . '/Core/Auth.php';
require_once dirname(__DIR__) . '/Models/UsuarioModel.php';

class UsuarioController
{
    private UsuarioModel $modelo;

    public function __construct()
    {
        $this->modelo = new UsuarioModel();
    }

    public function handle(string $metodo): void
    {
        switch ($metodo) {
            case 'GET':
                Auth::requireAdmin();
                Response::json($this->modelo->listarTodos());
                break;

            case 'PUT':
                if (isset($_GET['perfil'])) {
                    $actual = Auth::requireAuth();
                    $datos = Response::readJson();
                    $validado = $this->validarPerfil($datos);
                    $actualizado = $this->modelo->actualizarPerfil($actual['id'], $validado);
                    Response::json(['mensaje' => 'Perfil actualizado.', 'usuario' => $actualizado]);
                }

                $admin = Auth::requireAdmin();
                $id = Response::validateIntId($_GET['id'] ?? null, 'ID de usuario');
                $datos = Response::readJson();

                $nombre = trim((string) ($datos['nombre'] ?? ''));
                $telefono = trim((string) ($datos['telefono'] ?? ''));
                $rol = (string) ($datos['rol'] ?? 'cliente');
                $activo = (bool) ($datos['activo'] ?? true);

                if (mb_strlen($nombre) < 3 || mb_strlen($nombre) > 80) {
                    Response::error('El nombre debe tener entre 3 y 80 caracteres.', 422);
                }
                if ($telefono !== '' && !preg_match('/^\d{10}$/', $telefono)) {
                    Response::error('El teléfono debe contener exactamente 10 dígitos.', 422);
                }
                if (!in_array($rol, ['cliente', 'admin'], true)) {
                    Response::error('Rol no válido.', 422);
                }
                if ($id === $admin['id'] && (!$activo || $rol !== 'admin')) {
                    Response::error('No puedes desactivar ni quitar privilegios a tu propia cuenta de administrador activa.', 409);
                }

                $actualizado = $this->modelo->actualizarAdmin($id, [
                    'nombre' => $nombre,
                    'telefono' => $telefono !== '' ? $telefono : null,
                    'rol' => $rol,
                    'activo' => $activo,
                ]);

                if (!$actualizado) {
                    Response::error('Usuario no encontrado.', 404);
                }

                Response::json($actualizado);
                break;

            case 'DELETE':
                $admin = Auth::requireAdmin();
                $id = Response::validateIntId($_GET['id'] ?? null, 'ID de usuario');

                if ($id === $admin['id']) {
                    Response::error('No puedes eliminar tu propia cuenta mientras tienes sesión iniciada.', 409);
                }

                try {
                    $eliminado = $this->modelo->eliminar($id);
                } catch (PDOException $e) {
                    if ($e->getCode() === '23000') {
                        Response::error(
                            'Este usuario tiene pedidos registrados. Puedes desactivarlo en lugar de eliminarlo.',
                            409
                        );
                    }
                    throw $e;
                }

                if (!$eliminado) {
                    Response::error('Usuario no encontrado.', 404);
                }

                http_response_code(204);
                exit;

            default:
                header('Allow: GET, PUT, DELETE');
                Response::error('Método HTTP no permitido.', 405);
        }
    }

    private function validarPerfil(array $datos): array
    {
        $nombre = trim((string) ($datos['nombre'] ?? ''));
        $telefono = trim((string) ($datos['telefono'] ?? ''));
        $edadRaw = $datos['edad'] ?? null;
        $password = (string) ($datos['password'] ?? '');

        if (mb_strlen($nombre) < 3 || mb_strlen($nombre) > 80) {
            Response::error('El nombre debe tener entre 3 y 80 caracteres.', 422);
        }
        if ($telefono !== '' && !preg_match('/^\d{10}$/', $telefono)) {
            Response::error('El teléfono debe contener exactamente 10 dígitos.', 422);
        }

        $edad = null;
        if ($edadRaw !== null && $edadRaw !== '') {
            $edadVal = filter_var($edadRaw, FILTER_VALIDATE_INT);
            if ($edadVal === false || $edadVal < 18 || $edadVal > 99) {
                Response::error('La edad debe estar entre 18 y 99 años.', 422);
            }
            $edad = $edadVal;
        }

        if ($password !== '' && (strlen($password) < 8 || strlen($password) > 72)) {
            Response::error('Si cambias la contraseña, debe tener entre 8 y 72 caracteres.', 422);
        }

        return [
            'nombre' => $nombre,
            'telefono' => $telefono !== '' ? $telefono : null,
            'edad' => $edad,
            'password' => $password,
        ];
    }
}
