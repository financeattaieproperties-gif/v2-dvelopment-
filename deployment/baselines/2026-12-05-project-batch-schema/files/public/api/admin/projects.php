<?php
require_once __DIR__ . '/../bootstrap.php';
require_once __DIR__ . '/../sitemap-helper.php';
require_once __DIR__ . '/../project-batch.php';
cors();
require_admin();

$method = $_SERVER['REQUEST_METHOD'];

function decode_gallery(?string $raw): array {
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

if ($method === 'GET') {
    $stmt = db()->prepare('SELECT * FROM projects ORDER BY created_at DESC');
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $row['id']              = (int) $row['id'];
        $row['available_units'] = (int) ($row['available_units'] ?? 0);
        $row['total_units']     = (int) ($row['total_units'] ?? 0);
        $row['gallery_images']  = decode_gallery($row['gallery_images'] ?? null);
        $rows[] = $row;
    }
    json_out($rows);
}

if ($method === 'POST' || $method === 'PUT') {
    try {
        $input = project_batch_body();
        $projectId = null;
        if ($method === 'PUT') {
            $projectId = project_batch_number($input, 'id', 1, 2147483647, true, 'Project');
            if ($projectId === null) throw new ProjectBatchException(400, 'id required');
        }
        $result = save_project_batch(db(), $input, $projectId);
    } catch (ProjectBatchException $error) {
        json_out(['error' => $error->getMessage()], $error->httpStatus);
    } catch (Throwable $error) {
        error_log('Website project batch save failed (' . get_class($error) . ').');
        json_out(['error' => 'Project and properties were not saved. Please try again.'], 500);
    }
    // Sitemap generation is best effort after commit; it must never turn a committed save into a reported failure.
    try { build_and_save_sitemap(); } catch (Throwable $error) { error_log('Website sitemap refresh failed after project save.'); }
    json_out($result, $method === 'POST' ? 201 : 200);
}

if ($method === 'DELETE') {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) json_out(['error' => 'id required'], 400);

    $conn = db();
    $conn->begin_transaction();
    try {
        $delUnits = $conn->prepare('DELETE FROM project_units WHERE project_id = ?');
        if (!$delUnits) {
            throw new RuntimeException('Failed to prepare project unit cleanup');
        }
        $delUnits->bind_param('i', $id);
        if (!$delUnits->execute()) {
            throw new RuntimeException('Failed to delete project units');
        }

        $stmt = $conn->prepare('DELETE FROM projects WHERE id = ?');
        if (!$stmt) {
            throw new RuntimeException('Failed to prepare project deletion');
        }
        $stmt->bind_param('i', $id);
        if (!$stmt->execute()) {
            throw new RuntimeException('Failed to delete project');
        }

        $affected = (int) $stmt->affected_rows;
        $conn->commit();
        @build_and_save_sitemap();
        json_out(['deleted' => $affected]);
    } catch (Throwable $e) {
        $conn->rollback();
        json_out(['error' => $e->getMessage()], 500);
    }
}

json_out(['error' => 'Method not allowed'], 405);


