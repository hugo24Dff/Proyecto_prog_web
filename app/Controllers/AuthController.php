<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Response.php';
require_once dirname(__DIR__) . '/Core/Auth.php';
require_once dirname(__DIR__) . '/Models/UsuarioModel.php';

class AuthController
{
    private UsuarioModel $modelo;

    public function __construct()
    {
        $this->modelo = new UsuarioModel();
    }

    public function handle(string $metodo): void
    {
        $accion = (string) ($_GET['action'] ?? '');

        if ($metodo === 'GET' && ($accion === 'me' || $accion === '')) {
            $usuario = Auth::user();
            Response::json(['usuario' => $usuario]);
        }

        if ($metodo !== 'POST') {
            header('Allow: GET, POST');
            Response::error('Método HTTP no permitido.', 405);
        }

        switch ($accion) {
            case 'login':
                $this->login();
                break;

            case 'register':
                $this->register();
                break;

            case 'logout':
                Auth::logout();
                Response::json(['mensaje' => 'Sesión cerrada correctamente.']);
                break;

            default:
                Response::error('Acción de autenticación no válida.', 400);
        }
    }

    private function login(): void
    {
        $datos = Response::readJson();
        $correo = mb_strtolower(trim((string) ($datos['correo'] ?? '')));
        $password = (string) ($datos['password'] ?? '');

        if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            Response::error('Ingresa un correo electrónico válido.', 422);
        }

        if (strlen($password) < 1 || strlen($password) > 128) {
            Response::error('Ingresa tu contraseña para iniciar sesión.', 422);
        }

        $usuario = $this->modelo->buscarPorCorreo($correo);

        if (!$usuario || !password_verify($password, $usuario['password_hash'])) {
            Response::error('El correo o la contraseña no coinciden. Verifica tus datos e inténtalo de nuevo.', 401);
        }

        if (!(bool) $usuario['activo']) {
            Response::error('Esta cuenta está desactivada. Contacta al administrador.', 403);
        }

        Auth::login($usuario);

        Response::json([
            'mensaje' => 'Inicio de sesión exitoso.',
            'usuario' => UsuarioModel::formatearPublico($usuario),
        ]);
    }

    private function register(): void
    {
        $datos = Response::readJson();
        $nombre = trim((string) ($datos['nombre'] ?? ''));
        $correo = mb_strtolower(trim((string) ($datos['correo'] ?? '')));
        $telefono = trim((string) ($datos['telefono'] ?? ''));
        $edadRaw = $datos['edad'] ?? null;
        $password = (string) ($datos['password'] ?? '');
        $terminos = !empty($datos['terminos']);

        if (mb_strlen($nombre) < 3 || mb_strlen($nombre) > 80) {
            Response::error('El nombre de usuario debe tener entre 3 y 80 caracteres.', 422);
        }

        if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || mb_strlen($correo) > 150) {
            Response::error('Ingresa un correo electrónico válido.', 422);
        }

        if ($telefono !== '' && !preg_match('/^\d{10}$/', $telefono)) {
            Response::error('El teléfono debe contener exactamente 10 dígitos sin espacios.', 422);
        }

        $edad = null;
        if ($edadRaw !== null && $edadRaw !== '') {
            $edadVal = filter_var($edadRaw, FILTER_VALIDATE_INT);
            if ($edadVal === false || $edadVal < 18 || $edadVal > 99) {
                Response::error('La edad debe ser un número entero entre 18 y 99 años.', 422);
            }
            $edad = $edadVal;
        }

        if (strlen($password) < 8 || strlen($password) > 72) {
            Response::error('La contraseña debe tener entre 8 y 72 caracteres.', 422);
        }

        if (!$terminos) {
            Response::error('Debes aceptar los términos y condiciones para crear tu cuenta.', 422);
        }

        if ($this->modelo->buscarPorCorreo($correo)) {
            Response::error('Este correo electrónico ya está registrado. Intenta iniciar sesión.', 409);
        }

        $nuevo = $this->modelo->crear([
            'nombre' => $nombre,
            'correo' => $correo,
            'telefono' => $telefono !== '' ? $telefono : null,
            'edad' => $edad,
            'password' => $password,
            'rol' => 'cliente',
            'activo' => 1,
        ]);

        Auth::login($nuevo);

        Response::json([
            'mensaje' => 'Cuenta creada correctamente.',
            'usuario' => $nuevo,
        ], 201);
    }
}
