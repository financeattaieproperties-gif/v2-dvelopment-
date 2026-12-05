<?php
// backend-php/api/payments.php
require_once 'config.php';
$authenticatedUser = require_authenticated_user();
if ($_SERVER['REQUEST_METHOD'] !== 'GET' && !in_array($authenticatedUser['role'] ?? null, ['admin', 'finance'], true)) {
    http_response_code(403);
    echo json_encode(["status" => "error", "message" => "Insufficient permissions"]);
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        if (isset($_GET['contract_id'])) {
            $stmt = $conn->prepare("SELECT * FROM payments WHERE contract_id = ? ORDER BY created_at DESC");
            $stmt->execute([$_GET['contract_id']]);
            echo json_encode($stmt->fetchAll(), JSON_UNESCAPED_UNICODE);
        } elseif (isset($_GET['id'])) {
            $stmt = $conn->prepare("SELECT * FROM payments WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $result = $stmt->fetch();
            if ($result) {
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Payment not found"]);
            }
        } else {
            $stmt = $conn->prepare("SELECT * FROM payments ORDER BY created_at DESC");
            $stmt->execute();
            echo json_encode($stmt->fetchAll());
        }
        break;
        
    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $sql = "INSERT INTO payments (id, contract_id, installment_id, receipt_number, amount, payment_date, payment_method, method, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt = $conn->prepare($sql);
        try {
            $stmt->execute([
                $data['id'],
                $data['contractId'],
                $data['installmentId'] ?? null,
                $data['receiptNumber'],
                $data['amount'],
                $data['paymentDate'] ?? $data['date'] ?? date('Y-m-d'),
                $data['paymentMethod'] ?? $data['method'] ?? 'cash',
                $data['method'] ?? $data['paymentMethod'] ?? 'cash',
                $data['notes'] ?? '',
                $data['recordedBy'] ?? null
            ]);
            echo json_encode(["status" => "success", "message" => "Payment created successfully", "id" => $data['id']]);
        } catch(PDOException $e) {
            http_response_code(400);
            echo json_encode(["message" => "Error creating payment: " . $e->getMessage()]);
        }
        break;
        
    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        if (isset($_GET['id'])) {
            $sql = "UPDATE payments SET receipt_number = ?, amount = ?, payment_date = ?, method = ?, notes = ? WHERE id = ?";
            $stmt = $conn->prepare($sql);
            try {
                $stmt->execute([
                    $data['receiptNumber'],
                    $data['amount'],
                    $data['paymentDate'] ?? $data['date'],
                    $data['paymentMethod'] ?? $data['method'] ?? 'cash',
                    $data['notes'] ?? '',
                    $_GET['id']
                ]);
                echo json_encode(["status" => "success", "message" => "Payment updated successfully"]);
            } catch(PDOException $e) {
                http_response_code(400);
                echo json_encode(["message" => "Error updating payment: " . $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing payment ID"]);
        }
        break;

    case 'DELETE':
        if (isset($_GET['id'])) {
            $sql = "DELETE FROM payments WHERE id = ?";
            $stmt = $conn->prepare($sql);
            try {
                $stmt->execute([$_GET['id']]);
                echo json_encode(["status" => "success", "message" => "Payment deleted successfully"]);
            } catch(PDOException $e) {
                http_response_code(400);
                echo json_encode(["message" => "Error deleting payment: " . $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing payment ID"]);
        }
        break;
}
?>
