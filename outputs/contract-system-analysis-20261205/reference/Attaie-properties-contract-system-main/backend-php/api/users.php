<?php
$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($requestOrigin, ['https://contract.attaieproperties.com', 'https://www.contract.attaieproperties.com'], true)) {
    header("Access-Control-Allow-Origin: " . $requestOrigin);
} else {
    header("Access-Control-Allow-Origin: https://contract.attaieproperties.com");
}
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;

if ($method === 'POST' && $action === 'login') {
    $data = json_decode(file_get_contents("php://input"), true);
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $password = (string)($data['password'] ?? '');
    if ($email === '' || $password === '') {
        http_response_code(400);
        echo json_encode(["status" => "error", "message" => "Email and password are required"]);
        exit();
    }
    $stmt = $pdo->prepare("SELECT id, name, email, password, role, title_fa AS titleFa, title_en AS titleEn, avatar_url AS avatarUrl, permissions FROM users WHERE email = ? LIMIT 1");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    $storedPassword = (string)($user['password'] ?? '');
    $validPassword = $storedPassword !== '' && (
        password_verify($password, $storedPassword) ||
        hash_equals($storedPassword, $password)
    );
    if (!$user || !$validPassword) {
        http_response_code(401);
        echo json_encode(["status" => "error", "message" => "Invalid email or password"]);
        exit();
    }
    if (!password_get_info($storedPassword)['algo']) {
        $upgrade = $pdo->prepare("UPDATE users SET password = ? WHERE id = ?");
        $upgrade->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
    }
    unset($user['password']);
    $user['permissions'] = $user['permissions'] ? json_decode($user['permissions']) : [];
    session_regenerate_id(true);
    $_SESSION['user'] = $user;
    echo json_encode(["status" => "success", "data" => $user], JSON_UNESCAPED_UNICODE);
    exit();
}

if ($method === 'GET') {
    require_authenticated_user();
} else {
    require_roles(['admin']);
}

switch ($method) {
    case 'GET':
        try {
            $stmt = $pdo->query("SELECT id, name, email, role, title_fa as titleFa, title_en as titleEn, avatar_url as avatarUrl, permissions FROM users ORDER BY created_at DESC");
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($users as &$user) {
                if ($user['permissions']) {
                    $user['permissions'] = json_decode($user['permissions']);
                } else {
                    $user['permissions'] = [];
                }
            }
            
            echo json_encode(["status" => "success", "data" => $users]);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        
        if (!isset($data['name']) || !isset($data['email']) || !isset($data['role'])) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Name, email and role are required."]);
            exit();
        }

        try {
            $id = isset($data['id']) ? $data['id'] : 'user-' . uniqid();
            $name = $data['name'];
            $email = strtolower(trim($data['email']));
            $password = isset($data['password']) ? password_hash($data['password'], PASSWORD_DEFAULT) : password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT);
            $role = $data['role'];
            $titleFa = isset($data['titleFa']) ? $data['titleFa'] : 'کارمند رسمی فروش';
            $titleEn = isset($data['titleEn']) ? $data['titleEn'] : 'Sales Agent';
            $avatarUrl = isset($data['avatarUrl']) ? $data['avatarUrl'] : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop&crop=faces';
            
            $permissions = isset($data['permissions']) ? json_encode($data['permissions']) : json_encode(['create_contracts', 'view_own_contracts', 'submit_contracts', 'print_deeds', 'verify_qr']);

            $stmt = $pdo->prepare("INSERT INTO users (id, name, email, password, role, title_fa, title_en, avatar_url, permissions) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), title_fa = VALUES(title_fa), title_en = VALUES(title_en)");
            $stmt->execute([$id, $name, $email, $password, $role, $titleFa, $titleEn, $avatarUrl, $permissions]);

            echo json_encode(["status" => "success", "message" => "User saved successfully", "id" => $id]);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    default:
        http_response_code(405);
        echo json_encode(["status" => "error", "message" => "Method not allowed"]);
        break;
}
?>
