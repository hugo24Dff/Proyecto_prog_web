<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Core/Response.php';

function responder($datos, $codigo = 200): never
{
    Response::json($datos, (int) $codigo);
}

function leerJson(): array
{
    return Response::readJson();
}

function validarId(): int
{
    return Response::validateIntId($_GET['id'] ?? null);
}
