<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/Core/Response.php';
require_once dirname(__DIR__) . '/Core/Auth.php';
require_once dirname(__DIR__) . '/Models/AdminModel.php';

class AdminController
{
    private AdminModel $modelo;

    public function __construct()
    {
        $this->modelo = new AdminModel();
    }

    public function handle(string $metodo): void
    {
        if ($metodo !== 'GET') {
            header('Allow: GET');
            Response::error('Método HTTP no permitido.', 405);
        }

        Auth::requireAdmin();

        $limite = (int) ($_GET['limite'] ?? 40);

        Response::json([
            'resumen' => $this->modelo->obtenerResumen(),
            'bitacora' => $this->modelo->obtenerBitacora($limite),
        ]);
    }
}
