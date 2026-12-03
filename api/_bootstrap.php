<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Core/Response.php';

function ejecutarControlador(string $controladorArchivo, string $clase): void
{
    require_once dirname(__DIR__) . '/app/Controllers/' . $controladorArchivo;

    try {
        $controlador = new $clase();
        $controlador->handle($_SERVER['REQUEST_METHOD'] ?? 'GET');
    } catch (RuntimeException $e) {
        error_log($e->getMessage());
        Response::error($e->getMessage(), 500);
    } catch (Throwable $e) {
        error_log($e->getMessage());
        Response::error('Ocurrió un error interno en el servidor. Inténtalo nuevamente.', 500);
    }
}
