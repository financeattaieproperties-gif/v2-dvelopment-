<?php
// backend-php/api/projects.php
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
        if (isset($_GET['id'])) {
            $stmt = $conn->prepare("SELECT id, name, code, address, description, logo_url AS logoUrl, sellers, construction_responsible AS constructionResponsible FROM projects WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $result = $stmt->fetch();
            if ($result) {
                $result['sellers'] = $result['sellers'] ? json_decode($result['sellers']) : [];
                $result['constructionResponsible'] = $result['constructionResponsible'] ? json_decode($result['constructionResponsible']) : null;
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Project not found"]);
            }
        } else {
            $stmt = $conn->prepare("SELECT id, name, code, address, description, logo_url AS logoUrl, sellers, construction_responsible AS constructionResponsible FROM projects ORDER BY created_at DESC");
            $stmt->execute();
            $projects = $stmt->fetchAll();
            foreach ($projects as &$project) {
                $project['sellers'] = $project['sellers'] ? json_decode($project['sellers']) : [];
                $project['constructionResponsible'] = $project['constructionResponsible'] ? json_decode($project['constructionResponsible']) : null;
            }
            echo json_encode($projects, JSON_UNESCAPED_UNICODE);
        }
        break;
        
    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $hasProperties = is_array($data) && array_key_exists('properties', $data);
        $project = is_array($data) && isset($data['project']) ? $data['project'] : $data;
        $properties = $hasProperties ? ($data['properties'] ?? null) : [];

        if (
            !is_array($project) ||
            empty($project['id']) ||
            empty($project['name']) ||
            empty($project['code']) ||
            ($hasProperties && !is_array($properties))
        ) {
            http_response_code(422);
            echo json_encode(["status" => "error", "message" => "Project details and a valid apartment list are required"]);
            exit();
        }

        if ($hasProperties) {
            foreach ($properties as $property) {
                if (
                    !is_array($property) ||
                    empty($property['id']) ||
                    empty($property['serialNumber']) ||
                    empty($property['apartmentNumber'])
                ) {
                    http_response_code(422);
                    echo json_encode(["status" => "error", "message" => "Every apartment needs an ID, serial number, and apartment number"]);
                    exit();
                }
            }
        }

        $sql = "INSERT INTO projects (id, name, code, address, description, logo_url, sellers, construction_responsible) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt = $conn->prepare($sql);
        try {
            if ($hasProperties) {
                $conn->beginTransaction();
            }
            $stmt->execute([
                $project['id'],
                $project['name'],
                $project['code'],
                $project['address'] ?? '',
                $project['description'] ?? null,
                $project['logoUrl'] ?? null,
                json_encode($project['sellers'] ?? [], JSON_UNESCAPED_UNICODE),
                json_encode($project['constructionResponsible'] ?? null, JSON_UNESCAPED_UNICODE)
            ]);

            if ($hasProperties) {
                $propertyStmt = $conn->prepare(
                    "INSERT INTO properties
                     (id, project_id, apartment_number, serial_number, floor, rooms, address, area_sqm,
                      direction, east_boundary, west_boundary, north_boundary, south_boundary, price_per_sqm,
                      total_price, sellers, construction_responsible, status)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
                );
                foreach ($properties as $property) {
                    $propertyStmt->execute([
                        $property['id'],
                        $project['id'],
                        $property['apartmentNumber'],
                        $property['serialNumber'],
                        $property['floor'] ?? '',
                        $property['rooms'] ?? '',
                        $property['address'] ?? $project['address'] ?? '',
                        $property['areaSqm'] ?? 150,
                        $property['direction'] ?? '',
                        $property['eastBoundary'] ?? '',
                        $property['westBoundary'] ?? '',
                        $property['northBoundary'] ?? '',
                        $property['southBoundary'] ?? '',
                        $property['pricePerSqm'] ?? 750,
                        $property['totalPrice'] ?? 0,
                        json_encode($property['sellers'] ?? $project['sellers'] ?? [], JSON_UNESCAPED_UNICODE),
                        json_encode(
                            $property['constructionResponsible'] ?? $project['constructionResponsible'] ?? null,
                            JSON_UNESCAPED_UNICODE
                        ),
                        $property['status'] ?? 'available',
                    ]);
                }
                $conn->commit();
            }

            echo json_encode([
                "status" => "success",
                "message" => $hasProperties ? "Project and apartments created successfully" : "Project created successfully",
                "id" => $project['id'],
                "propertyCount" => count($properties),
            ]);
        } catch(PDOException $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            http_response_code(400);
            echo json_encode(["message" => "Error creating project: " . $e->getMessage()]);
        }
        break;
        
    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        if (isset($_GET['id'])) {
            $sql = "UPDATE projects SET name = ?, code = ?, address = ?, description = ?, logo_url = ?, sellers = ?, construction_responsible = ? WHERE id = ?";
            $stmt = $conn->prepare($sql);
            try {
                $stmt->execute([
                    $data['name'],
                    $data['code'],
                    $data['address'] ?? '',
                    $data['description'] ?? null,
                    $data['logoUrl'] ?? null,
                    json_encode($data['sellers'] ?? [], JSON_UNESCAPED_UNICODE),
                    json_encode($data['constructionResponsible'] ?? null, JSON_UNESCAPED_UNICODE),
                    $_GET['id']
                ]);
                echo json_encode(["status" => "success", "message" => "Project updated successfully"]);
            } catch(PDOException $e) {
                http_response_code(400);
                echo json_encode(["message" => "Error updating project: " . $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing project ID"]);
        }
        break;

    case 'DELETE':
        if (isset($_GET['id'])) {
            $sql = "DELETE FROM projects WHERE id = ?";
            $stmt = $conn->prepare($sql);
            try {
                $stmt->execute([$_GET['id']]);
                echo json_encode(["status" => "success", "message" => "Project deleted successfully"]);
            } catch(PDOException $e) {
                http_response_code(400);
                echo json_encode(["message" => "Error deleting project: " . $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Missing project ID"]);
        }
        break;
}
?>
