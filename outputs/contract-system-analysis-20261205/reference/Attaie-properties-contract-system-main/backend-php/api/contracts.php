<?php
// backend-php/api/contracts.php
require_once 'config.php';
$authenticatedUser = current_authenticated_user();
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    $authenticatedUser = require_authenticated_user();
    if (!in_array(($authenticatedUser['role'] ?? null), ['admin', 'user'], true)) {
        http_response_code(403);
        echo json_encode(["status" => "error", "message" => "Finance users cannot create or modify contracts"]);
        exit();
    }
}

function normalize_contract(array $contract): array {
    $contract['contractNumber'] = $contract['contract_number'] ?? '';
    $contract['serialNumber'] = $contract['serial_number'] ?? '';
    $contract['contractDate'] = $contract['contract_date'] ?? '';
    $contract['jalaliDate'] = $contract['jalali_date'] ?? null;
    $contract['project'] = !empty($contract['project_data'])
        ? json_decode($contract['project_data'])
        : ['id' => $contract['project_id'] ?? null];
    $contract['property'] = !empty($contract['property_data'])
        ? json_decode($contract['property_data'])
        : ['id' => $contract['property_id'] ?? null];
    $contract['propertyDescription'] = $contract['property_description'] ?? '';
    $contract['constructionResponsible'] = !empty($contract['construction_responsible'])
        ? json_decode($contract['construction_responsible'])
        : null;
    $contract['buyer'] = !empty($contract['buyer']) ? json_decode($contract['buyer']) : null;
    $contract['buyers'] = !empty($contract['buyers']) ? json_decode($contract['buyers']) : [];
    $contract['sellers'] = !empty($contract['sellers']) ? json_decode($contract['sellers']) : [];
    $contract['buyerPhotoUrl'] = $contract['buyer_photo_url'] ?? null;
    $contract['areaSqm'] = (float)($contract['area_sqm'] ?? 0);
    $contract['pricePerSqm'] = (float)($contract['price_per_sqm'] ?? 0);
    $contract['totalPrice'] = (float)($contract['total_price'] ?? $contract['price'] ?? 0);
    $contract['currency'] = $contract['currency'] ?? 'USD';
    $contract['salesAgentName'] = $contract['sales_agent_name'] ?? '';
    $contract['rejectionReason'] = $contract['rejection_reason'] ?? null;
    $contract['clauses'] = !empty($contract['clauses']) ? json_decode($contract['clauses']) : [];
    $contract['lockedAt'] = $contract['locked_at'] ?? null;
    $contract['lockedBy'] = $contract['locked_by'] ?? null;
    $contract['approvedAt'] = $contract['approved_at'] ?? null;
    $contract['approvedBy'] = $contract['approved_by'] ?? null;
    $contract['documents'] = !empty($contract['documents']) ? json_decode($contract['documents']) : [];
    return $contract;
}

function mysql_datetime_or_null($value): ?string {
    if (empty($value)) {
        return null;
    }
    try {
        $date = new DateTime((string)$value);
        return $date->format('Y-m-d H:i:s');
    } catch (Exception $e) {
        return null;
    }
}

function load_contract_relations(PDO $conn, array &$contract): void {
    $installments = $conn->prepare("SELECT id, contract_id, installment_number, description, percentage, due_date, scheduled_amount, status FROM installments WHERE contract_id = ? ORDER BY installment_number ASC");
    $installments->execute([$contract['id']]);
    $contract['installments'] = $installments->fetchAll();
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Handle getting a single contract for QR Verification or list of contracts
        if (isset($_GET['id'])) {
            $identifier = trim(urldecode((string)$_GET['id']));
            $stmt = $conn->prepare(
                "SELECT * FROM contracts
                 WHERE id = ?
                    OR LOWER(contract_number) = LOWER(?)
                    OR LOWER(serial_number) = LOWER(?)
                 LIMIT 1"
            );
            $stmt->execute([$identifier, $identifier, $identifier]);
            $contract = $stmt->fetch();
            
            if ($contract) {
                load_contract_relations($conn, $contract);
                echo json_encode(normalize_contract($contract), JSON_UNESCAPED_UNICODE);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Contract not found"]);
            }
        } else {
            if (!$authenticatedUser) {
                http_response_code(401);
                echo json_encode(["status" => "error", "message" => "Authentication required"]);
                break;
            }
            // Get all contracts
            $stmt = $conn->prepare("SELECT * FROM contracts ORDER BY created_at DESC");
            $stmt->execute();
            $contracts = $stmt->fetchAll();
            
            foreach ($contracts as &$c) {
                load_contract_relations($conn, $c);
                $c = normalize_contract($c);
            }
            echo json_encode($contracts, JSON_UNESCAPED_UNICODE);
        }
        break;
        
    case 'POST':
        // Handle creating a new contract
        $data = json_decode(file_get_contents("php://input"), true);
        if (
            !is_array($data) ||
            empty($data['id']) ||
            empty($data['contractNumber']) ||
            !isset($data['installments']) ||
            !is_array($data['installments']) ||
            count($data['installments']) === 0
        ) {
            http_response_code(422);
            echo json_encode([
                "status" => "error",
                "message" => "Contract id, contract number, and at least one installment are required"
            ]);
            exit();
        }
        
        $totalPrice = $data['totalPrice'] ?? $data['price'] ?? 0;
        $pricePerSqm = $data['pricePerSqm'] ?? 0;
        $contractDate = $data['contractDate'] ?? $data['date'] ?? date('Y-m-d');
        $project = $data['project'] ?? [];
        $property = $data['property'] ?? [];
        $sql = "INSERT INTO contracts
                (id, contract_number, serial_number, project_id, property_id, contract_date,
                 jalali_date, project_data, property_data, property_description, sellers,
                 construction_responsible, buyer, buyers, buyer_photo_url, area_sqm,
                 price_per_sqm, total_price, sales_agent_name, price, currency, status, rejection_reason,
                 clauses, documents, locked, locked_at, locked_by, approved_at, approved_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt = $conn->prepare($sql);
        
        try {
            $conn->beginTransaction();
            $stmt->execute([
                $data['id'],
                $data['contractNumber'],
                $data['serialNumber'],
                $project['id'] ?? null,
                $property['id'] ?? null,
                $contractDate,
                $data['jalaliDate'] ?? null,
                json_encode($project, JSON_UNESCAPED_UNICODE),
                json_encode($property, JSON_UNESCAPED_UNICODE),
                $data['propertyDescription'] ?? '',
                json_encode($data['sellers'] ?? [], JSON_UNESCAPED_UNICODE),
                json_encode($data['constructionResponsible'] ?? [], JSON_UNESCAPED_UNICODE),
                json_encode($data['buyer'] ?? [], JSON_UNESCAPED_UNICODE),
                json_encode($data['buyers'] ?? [], JSON_UNESCAPED_UNICODE),
                $data['buyerPhotoUrl'] ?? null,
                $data['areaSqm'] ?? 0,
                $pricePerSqm,
                $totalPrice,
                $data['salesAgentName'] ?? null,
                $data['price'] ?? $totalPrice,
                $data['currency'] ?? 'USD',
                $data['status'] ?? 'draft',
                $data['rejectionReason'] ?? null,
                json_encode($data['clauses'] ?? [], JSON_UNESCAPED_UNICODE),
                json_encode($data['documents'] ?? [], JSON_UNESCAPED_UNICODE),
                !empty($data['lockedAt']) ? 1 : 0,
                mysql_datetime_or_null($data['lockedAt'] ?? null),
                $data['lockedBy'] ?? null,
                mysql_datetime_or_null($data['approvedAt'] ?? null),
                $data['approvedBy'] ?? null
            ]);
            $installmentStmt = $conn->prepare(
                "INSERT INTO installments
                 (id, contract_id, installment_number, description, percentage, due_date, scheduled_amount, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
            );
            foreach (($data['installments'] ?? []) as $index => $installment) {
                $installmentStmt->execute([
                    $installment['id'] ?? ($data['id'] . '-inst-' . ($index + 1)),
                    $data['id'],
                    $installment['installmentNumber'] ?? ($index + 1),
                    $installment['description'] ?? null,
                    $installment['percentage'] ?? 0,
                    $installment['dueDate'] ?: null,
                    $installment['scheduledAmount'] ?? 0,
                    $installment['status'] ?? 'pending'
                ]);
            }
            $conn->commit();
            echo json_encode(["status" => "success", "message" => "Contract created successfully", "id" => $data['id']]);
        } catch(PDOException $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            http_response_code(400);
            echo json_encode(["message" => "Error creating contract: " . $e->getMessage()]);
        }
        break;
        
    case 'PUT':
        // Handle updating a contract
        $data = json_decode(file_get_contents("php://input"), true);
        if (isset($_GET['id'])) {
            // Check if this is a full update or just a status update
            if (isset($data['contractNumber']) && isset($data['areaSqm'])) {
                // Full update
                $sql = "UPDATE contracts SET 
                        contract_number = ?, serial_number = ?, project_id = ?, property_id = ?, 
                        contract_date = ?, jalali_date = ?, project_data = ?, property_data = ?,
                        property_description = ?, buyer = ?, buyers = ?, buyer_photo_url = ?,
                        sellers = ?, construction_responsible = ?, area_sqm = ?, price_per_sqm = ?,
                        total_price = ?, sales_agent_name = ?, price = ?, currency = ?, status = ?, rejection_reason = ?,
                        clauses = ?, documents = ?, locked = ?, locked_at = ?, locked_by = ?, approved_at = ?, approved_by = ?
                        WHERE id = ?";
                $stmt = $conn->prepare($sql);
                $project = $data['project'] ?? [];
                $property = $data['property'] ?? [];
                $totalPrice = $data['totalPrice'] ?? $data['price'] ?? 0;
                try {
                    $conn->beginTransaction();
                    $stmt->execute([
                        $data['contractNumber'], $data['serialNumber'], $project['id'] ?? null, $property['id'] ?? null,
                        $data['contractDate'] ?? $data['date'] ?? date('Y-m-d'), $data['jalaliDate'] ?? null,
                        json_encode($project, JSON_UNESCAPED_UNICODE), json_encode($property, JSON_UNESCAPED_UNICODE),
                        $data['propertyDescription'] ?? '', json_encode($data['buyer'] ?? [], JSON_UNESCAPED_UNICODE),
                        json_encode($data['buyers'] ?? [], JSON_UNESCAPED_UNICODE), $data['buyerPhotoUrl'] ?? null,
                        json_encode($data['sellers'] ?? [], JSON_UNESCAPED_UNICODE),
                        json_encode($data['constructionResponsible'] ?? [], JSON_UNESCAPED_UNICODE),
                        $data['areaSqm'] ?? 0, $data['pricePerSqm'] ?? 0, $totalPrice,
                        $data['salesAgentName'] ?? null, $data['price'] ?? $totalPrice,
                        $data['currency'] ?? 'USD', $data['status'] ?? 'draft', $data['rejectionReason'] ?? null,
                        json_encode($data['clauses'] ?? [], JSON_UNESCAPED_UNICODE),
                        json_encode($data['documents'] ?? [], JSON_UNESCAPED_UNICODE), !empty($data['lockedAt']) ? 1 : 0,
                        mysql_datetime_or_null($data['lockedAt'] ?? null), $data['lockedBy'] ?? null,
                        mysql_datetime_or_null($data['approvedAt'] ?? null),
                        $data['approvedBy'] ?? null,
                        $_GET['id']
                    ]);
                    $conn->prepare("DELETE FROM installments WHERE contract_id = ?")->execute([$_GET['id']]);
                    $installmentStmt = $conn->prepare(
                        "INSERT INTO installments
                         (id, contract_id, installment_number, description, percentage, due_date, scheduled_amount, status)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
                    );
                    foreach (($data['installments'] ?? []) as $index => $installment) {
                        $installmentStmt->execute([
                            $installment['id'] ?? ($_GET['id'] . '-inst-' . ($index + 1)),
                            $_GET['id'],
                            $installment['installmentNumber'] ?? ($index + 1),
                            $installment['description'] ?? null,
                            $installment['percentage'] ?? 0,
                            $installment['dueDate'] ?: null,
                            $installment['scheduledAmount'] ?? 0,
                            $installment['status'] ?? 'pending'
                        ]);
                    }
                    if ($stmt->rowCount() === 0) {
                        $check = $conn->prepare("SELECT id FROM contracts WHERE id = ?");
                        $check->execute([$_GET['id']]);
                        if (!$check->fetch()) {
                            http_response_code(404);
                            echo json_encode(["status" => "error", "message" => "Contract not found"]);
                            $conn->rollBack();
                            break;
                        }
                    }
                    $conn->commit();
                    echo json_encode(["status" => "success", "message" => "Contract updated successfully"]);
                } catch(PDOException $e) {
                    if ($conn->inTransaction()) {
                        $conn->rollBack();
                    }
                    http_response_code(400);
                    echo json_encode(["message" => "Error updating contract: " . $e->getMessage()]);
                }
            } else {
                // Partial update (e.g. just status or photo)
                $sql = "UPDATE contracts SET status = ?, buyer_photo_url = ? WHERE id = ?";
                $stmt = $conn->prepare($sql);
                try {
                    $stmt->execute([
                        $data['status'] ?? 'draft',
                        $data['buyerPhotoUrl'] ?? null,
                        $_GET['id']
                    ]);
                    echo json_encode(["status" => "success", "message" => "Contract status updated successfully"]);
                } catch(PDOException $e) {
                    http_response_code(400);
                    echo json_encode(["message" => "Error updating contract: " . $e->getMessage()]);
                }
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing contract ID for update"]);
        }
        break;
        
    case 'DELETE':
        // Handle deleting a contract
        if (isset($_GET['id'])) {
            $sql = "DELETE FROM contracts WHERE id = ?";
            $stmt = $conn->prepare($sql);
            try {
                $stmt->execute([$_GET['id']]);
                echo json_encode(["status" => "success", "message" => "Contract deleted successfully"]);
            } catch(PDOException $e) {
                http_response_code(400);
                echo json_encode(["message" => "Error deleting contract: " . $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing contract ID for deletion"]);
        }
        break;
}
?>
