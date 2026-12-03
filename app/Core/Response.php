<?php

declare(strict_types=1);

class Response
{
    public static function json(mixed $datos, int $codigo = 200): never
    {
        http_response_code($codigo);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($datos, JSON_UNESCAPED_UNICODE);
        exit;
    }

    public static function error(string $mensaje, int $codigo = 400, array $extra = []): never
    {
        self::json(array_merge(['error' => $mensaje], $extra), $codigo);
    }

    public static function readJson(): array
    {
        $raw = file_get_contents('php://input');
        $entrada = json_decode($raw ?: '', true);

        if (!is_array($entrada)) {
            self::error('El cuerpo de la solicitud no tiene un formato JSON válido.', 400);
        }

        return $entrada;
    }

    public static function validateIntId(mixed $valor, string $nombre = 'ID'): int
    {
        $id = filter_var(
            $valor,
            FILTER_VALIDATE_INT,
            [
                'options' => [
                    'min_range' => 1,
                    'max_range' => 2147483647,
                ],
            ]
        );

        if ($id === false) {
            self::error("$nombre inválido o no proporcionado.", 422);
        }

        return $id;
    }
}
