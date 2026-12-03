<?php

declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Core/Database.php';

function conectar(): PDO
{
    return Database::connect();
}
