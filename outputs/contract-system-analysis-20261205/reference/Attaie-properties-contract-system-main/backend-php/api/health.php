<?php
require_once 'config.php';

try {
    $conn->query('SELECT 1');
    echo json_encode([
        'status' => 'success',
        'message' => 'Database connection is healthy.',
        'database' => 'connected',
        'timestamp' => date('c'),
    ], JSON_UNESCAPED_UNICODE);
} catch (PDOException $e) {
    error_log('Attaie API health check failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Database health check failed.',
    ], JSON_UNESCAPED_UNICODE);
}
