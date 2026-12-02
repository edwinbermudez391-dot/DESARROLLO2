<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit;
}

require_once __DIR__ . '/../core/Database.php';
require_once __DIR__ . '/create_demo_users.php';

try {
    $password = getenv('DEMO_PASSWORD');
    if (APP_ENV !== 'production' || !getenv('DB_NAME') || !getenv('DB_USER') || !getenv('DB_HOST') || !getenv('DB_PASS')) {
        throw new RuntimeException('Configura APP_ENV=production y las credenciales de la nueva base en .env.');
    }
    if (!$password || strlen($password) < 16) {
        throw new RuntimeException('Configura DEMO_PASSWORD con al menos 16 caracteres.');
    }

    $db = Database::getConnection();
    if ($db->query('SHOW TABLES')->fetchColumn() !== false) {
        throw new RuntimeException('La base ya tiene tablas. Usa una base vacía para instalar la demo.');
    }

    foreach (['DATABASE_MODELO_ENTREGA_1.sql', 'SEEDERS_ENTREGA_1.sql'] as $file) {
        $sql = file_get_contents(__DIR__ . '/../' . $file);
        if ($sql === false) {
            throw new RuntimeException("No se pudo leer $file.");
        }
        $sql = preg_replace('/^CREATE DATABASE IF NOT EXISTS encuestas_cali\b[^;]*;\s*/mi', '', $sql);
        $sql = preg_replace('/^USE encuestas_cali;\s*/mi', '', $sql);
        $db->exec($sql);
    }

    require __DIR__ . '/migrate_entrega2.php';
    createDemoUsers($db, $password);
    echo "Demo instalada con cinco usuarios.\n";
} catch (Throwable $error) {
    fwrite(STDERR, "No se completó la instalación: " . $error->getMessage() . PHP_EOL);
    exit(1);
}
