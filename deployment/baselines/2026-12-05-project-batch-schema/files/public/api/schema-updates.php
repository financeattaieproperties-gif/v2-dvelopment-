<?php
/** Load only an explicitly configured private V2 schema runtime. Never discover credentials. */
function attaie_configured_schema_update(PDO|mysqli $connection, string $role, array $options): void {
    if (($options['enabled'] ?? false) !== true) return;
    $file = is_string($options['bootstrap'] ?? null) ? realpath($options['bootstrap']) : false;
    if (!$file || !is_file($file) || !is_readable($file)) throw new RuntimeException('Private schema runtime is missing.');
    $normalize = static fn(string $path): string => strtolower(rtrim(str_replace('\\', '/', $path), '/') . '/');
    foreach ([dirname(__DIR__), $_SERVER['DOCUMENT_ROOT'] ?? '', $_SERVER['CONTEXT_DOCUMENT_ROOT'] ?? '', ...($options['other_document_roots'] ?? [])] as $root) {
        if ($root === '') continue;
        $real = is_string($root) ? realpath($root) : false;
        if (!$real || str_starts_with($normalize($file), $normalize($real))) throw new RuntimeException('Schema runtime must be outside every document root.');
    }
    require_once $file;
    \Attaie\Schema\bootstrap($connection, $role, $options);
}

function attaie_schema_options(string $role): array {
    $prefix = $role === 'website' ? 'ATTAIE_SCHEMA_' : 'SUBMISSION_SCHEMA_';
    $get = static fn(string $name, mixed $default): mixed => defined($name) ? constant($name) : $default;
    return ['enabled'=>$get($prefix.'ENABLED', false), 'database'=>$get($prefix.'DATABASE', ''),
        'v2_confirmed'=>$get($prefix.'V2_CONFIRMED', false), 'bootstrap'=>$get('ATTAIE_SCHEMA_BOOTSTRAP', ''),
        'other_document_roots'=>$get('ATTAIE_SCHEMA_OTHER_DOCUMENT_ROOTS', [])];
}

/** Public responses never expose SQL, database names, private paths or credentials. */
function attaie_ensure_connection_schema(PDO|mysqli $connection, string $role): void {
    try { attaie_configured_schema_update($connection, $role, attaie_schema_options($role)); }
    catch (Throwable $error) {
        error_log('Attaie schema startup failed for '.$role.' ('.get_class($error).').');
        http_response_code(503);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['error'=>'Database update is pending or unavailable. Please try again later.']);
        exit;
    }
}
