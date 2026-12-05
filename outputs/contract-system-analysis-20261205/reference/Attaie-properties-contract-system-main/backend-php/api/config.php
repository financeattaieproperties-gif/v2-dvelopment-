<?php
// backend-php/api/config.php

// Prevent PHP from outputting HTML warnings/notices (<br /><b>...) into the JSON response stream
ini_set('display_errors', '0');
error_reporting(E_ALL);
$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = [
    'https://contract.attaieproperties.com',
    'https://www.contract.attaieproperties.com',
];
if (in_array($requestOrigin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $requestOrigin);
} else {
    header("Access-Control-Allow-Origin: https://contract.attaieproperties.com");
}
header("Access-Control-Allow-Credentials: true");

session_set_cookie_params([
    'path' => '/',
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Lax',
]);
session_start();

// 1. Allow CORS (Cross-Origin Resource Sharing) so your React frontend can talk to this API
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

// Handle preflight OPTIONS requests immediately
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

header("Content-Type: application/json; charset=UTF-8");

// 2. Database Credentials (UPDATE THESE FOR YOUR CPANEL)
$host = "localhost";
$db_name = "your_cpanel_database_name";
$username = "your_cpanel_db_user";
$password = "your_cpanel_db_password";

try {
    $conn = new PDO("mysql:host=" . $host . ";dbname=" . $db_name . ";charset=utf8mb4", $username, $password);
    // Set PDO error mode to exception
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    // Set default fetch mode to associative array
    $conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo = $conn;
} catch(PDOException $exception) {
    http_response_code(500);
    echo json_encode(array(
        "status" => "error",
        "message" => "Database connection error"
    ), JSON_UNESCAPED_UNICODE);
    exit();
}

function current_authenticated_user(): ?array
{
    return isset($_SESSION['user']) && is_array($_SESSION['user']) ? $_SESSION['user'] : null;
}

function require_authenticated_user(): array
{
    $user = current_authenticated_user();
    if (!$user) {
        http_response_code(401);
        echo json_encode(["status" => "error", "message" => "Authentication required"], JSON_UNESCAPED_UNICODE);
        exit();
    }
    return $user;
}

function require_roles(array $roles): array
{
    $user = require_authenticated_user();
    if (!in_array($user['role'] ?? null, $roles, true)) {
        http_response_code(403);
        echo json_encode(["status" => "error", "message" => "Insufficient permissions"], JSON_UNESCAPED_UNICODE);
        exit();
    }
    return $user;
}
?>
