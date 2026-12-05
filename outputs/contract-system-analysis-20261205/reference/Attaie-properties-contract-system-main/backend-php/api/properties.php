<?php
// backend-php/api/properties.php
require_once 'config.php';
$authenticatedUser = require_authenticated_user();
if ($_SERVER['REQUEST_METHOD'] !== 'GET' && ($authenticatedUser['role'] ?? null) !== 'admin') {
    http_response_code(403);
    echo json_encode(["status" => "error", "message" => "Insufficient permissions"]);
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        if (isset($_GET['project_id'])) {
            $stmt = $conn->prepare("SELECT id, project_id AS projectId, serial_number AS serialNumber, apartment_number AS apartmentNumber, rooms, address, area_sqm AS areaSqm, floor, direction, east_boundary AS eastBoundary, west_boundary AS westBoundary, north_boundary AS northBoundary, south_boundary AS southBoundary, price_per_sqm AS pricePerSqm, total_price AS totalPrice, sellers, construction_responsible AS constructionResponsible, status FROM properties WHERE project_id = ? ORDER BY created_at DESC");
            $stmt->execute([$_GET['project_id']]);
            $properties = $stmt->fetchAll();
            echo json_encode($properties, JSON_UNESCAPED_UNICODE);
        } elseif (isset($_GET['id'])) {
            $stmt = $conn->prepare("SELECT id, project_id AS projectId, serial_number AS serialNumber, apartment_number AS apartmentNumber, rooms, address, area_sqm AS areaSqm, floor, direction, east_boundary AS eastBoundary, west_boundary AS westBoundary, north_boundary AS northBoundary, south_boundary AS southBoundary, price_per_sqm AS pricePerSqm, total_price AS totalPrice, sellers, construction_responsible AS constructionResponsible, status FROM properties WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $result = $stmt->fetch();
            if ($result) {
                $result['sellers'] = $result['sellers'] ? json_decode($result['sellers']) : [];
                $result['constructionResponsible'] = $result['constructionResponsible'] ? json_decode($result['constructionResponsible']) : null;
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Property not found"]);
            }
        } else {
            $stmt = $conn->prepare("SELECT id, project_id AS projectId, serial_number AS serialNumber, apartment_number AS apartmentNumber, rooms, address, area_sqm AS areaSqm, floor, direction, east_boundary AS eastBoundary, west_boundary AS westBoundary, north_boundary AS northBoundary, south_boundary AS southBoundary, price_per_sqm AS pricePerSqm, total_price AS totalPrice, sellers, construction_responsible AS constructionResponsible, status FROM properties ORDER BY created_at DESC");
            $stmt->execute();
            $properties = $stmt->fetchAll();
            foreach ($properties as &$property) {
                $property['sellers'] = $property['sellers'] ? json_decode($property['sellers']) : [];
                $property['constructionResponsible'] = $property['constructionResponsible'] ? json_decode($property['constructionResponsible']) : null;
            }
            echo json_encode($properties, JSON_UNESCAPED_UNICODE);
        }
        break;
        
    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        if (!is_array($data) || empty($data['id']) || empty($data['projectId']) || empty($data['serialNumber'])) {
            http_response_code(422);
            echo json_encode(["status" => "error", "message" => "Property id, project, and serial number are required"]);
            exit();
        }
        $sql = "INSERT INTO properties (id, project_id, apartment_number, serial_number, floor, rooms, address, area_sqm, direction, east_boundary, west_boundary, north_boundary, south_boundary, price_per_sqm, total_price, sellers, construction_responsible, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt = $conn->prepare($sql);
        try {
            $stmt->execute([
                $data['id'],
                $data['projectId'],
                $data['apartmentNumber'],
                $data['serialNumber'],
                $data['floor'],
                $data['rooms'],
                $data['address'] ?? '',
                $data['areaSqm'] ?? 150,
                $data['direction'] ?? '',
                $data['eastBoundary'] ?? '',
                $data['westBoundary'] ?? '',
                $data['northBoundary'] ?? '',
                $data['southBoundary'] ?? '',
                $data['pricePerSqm'] ?? 750,
                $data['totalPrice'] ?? 0,
                json_encode($data['sellers'] ?? [], JSON_UNESCAPED_UNICODE),
                json_encode($data['constructionResponsible'] ?? null, JSON_UNESCAPED_UNICODE),
                $data['status'] ?? 'available'
            ]);
            echo json_encode(["status" => "success", "message" => "Property created successfully", "id" => $data['id']]);
        } catch(PDOException $e) {
            http_response_code(400);
            echo json_encode(["message" => "Error creating property: " . $e->getMessage()]);
        }
        break;
        
    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        if (isset($_GET['id'])) {
            $sql = "UPDATE properties SET project_id = ?, apartment_number = ?, serial_number = ?, floor = ?, rooms = ?, address = ?, area_sqm = ?, direction = ?, east_boundary = ?, west_boundary = ?, north_boundary = ?, south_boundary = ?, price_per_sqm = ?, total_price = ?, sellers = ?, construction_responsible = ?, status = ? WHERE id = ?";
            $stmt = $conn->prepare($sql);
            try {
                $stmt->execute([
                    $data['projectId'] ?? $data['project_id'], // fallback depending on JSON casing
                    $data['apartmentNumber'],
                    $data['serialNumber'],
                    $data['floor'],
                    $data['rooms'],
                    $data['address'] ?? '',
                    $data['areaSqm'] ?? 150,
                    $data['direction'] ?? '',
                    $data['eastBoundary'] ?? '',
                    $data['westBoundary'] ?? '',
                    $data['northBoundary'] ?? '',
                    $data['southBoundary'] ?? '',
                    $data['pricePerSqm'] ?? 750,
                    $data['totalPrice'] ?? 0,
                    json_encode($data['sellers'] ?? [], JSON_UNESCAPED_UNICODE),
                    json_encode($data['constructionResponsible'] ?? null, JSON_UNESCAPED_UNICODE),
                    $data['status'],
                    $_GET['id']
                ]);
                echo json_encode(["status" => "success", "message" => "Property updated successfully"]);
            } catch(PDOException $e) {
                http_response_code(400);
                echo json_encode(["message" => "Error updating property: " . $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing property ID"]);
        }
        break;

    case 'DELETE':
        if (isset($_GET['id'])) {
            $sql = "DELETE FROM properties WHERE id = ?";
            $stmt = $conn->prepare($sql);
            try {
                $stmt->execute([$_GET['id']]);
                echo json_encode(["status" => "success", "message" => "Property deleted successfully"]);
            } catch(PDOException $e) {
                http_response_code(400);
                echo json_encode(["message" => "Error deleting property: " . $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing property ID"]);
        }
        break;
}
?>
