<?php
/** Atomic Website Admin project writes, including optional new project-unit rows. */
final class ProjectBatchException extends RuntimeException {
    public function __construct(public int $httpStatus, string $message) { parent::__construct($message); }
}

/** Preserve JSON object/list distinctions before normalizing property objects. */
function project_batch_body(): array {
    try {
        $decoded = json_decode(file_get_contents('php://input'), false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new ProjectBatchException(422, 'Project request must contain a valid JSON object.');
    }
    if (!$decoded instanceof stdClass) throw new ProjectBatchException(422, 'Project request must be a JSON object.');
    $input = (array) $decoded;
    if (array_key_exists('units', $input)) {
        if (!is_array($input['units']) || count($input['units']) > 500) {
            throw new ProjectBatchException(422, 'units must be a list of at most 500 properties.');
        }
        foreach ($input['units'] as $index => $unit) {
            if (!$unit instanceof stdClass) throw new ProjectBatchException(422, 'Each property row must be a JSON object.');
            $input['units'][$index] = (array) $unit;
        }
    }
    return $input;
}

function project_batch_text(array $input, string $key, int $limit, string $context, bool $required = false): ?string {
    $value = $input[$key] ?? null;
    if ($value === null && !$required) return null;
    if (!is_string($value)) throw new ProjectBatchException(422, "$context: $key must be text.");
    $value = trim($value);
    if ($required && $value === '') throw new ProjectBatchException(422, "$context: $key is required.");
    $length = preg_match_all('/./us', $value);
    if ($length === false || $length > $limit) throw new ProjectBatchException(422, "$context: $key exceeds its allowed length.");
    return $value !== '' ? $value : null;
}

function project_batch_number(array $input, string $key, float $min, float $max, bool $integer, string $context): int|float|null {
    $value = $input[$key] ?? null;
    if ($value === null || $value === '') return null;
    if ((!is_int($value) && !is_float($value) && !is_string($value)) || !is_numeric($value)) {
        throw new ProjectBatchException(422, "$context: $key must be a number.");
    }
    $number = (float) $value;
    if (!is_finite($number) || $number < $min || $number > $max || ($integer && floor($number) !== $number)
        || (!$integer && abs($number - round($number, 2)) > 0.000001)) {
        throw new ProjectBatchException(422, "$context: $key is outside its allowed range or precision.");
    }
    return $integer ? (int) $number : round($number, 2);
}

function project_batch_gallery(array $input, string $context): ?string {
    if (!isset($input['gallery_images'])) return null;
    if (!is_array($input['gallery_images']) || !array_is_list($input['gallery_images']) || count($input['gallery_images']) > 100) {
        throw new ProjectBatchException(422, "$context: gallery_images must be a list of at most 100 image URLs.");
    }
    $images = [];
    foreach ($input['gallery_images'] as $image) {
        $value = project_batch_text(['image' => $image], 'image', 1000, $context);
        if ($value !== null) $images[] = $value;
    }
    $json = $images ? json_encode($images, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE) : null;
    if ($json !== null && strlen($json) > 65535) throw new ProjectBatchException(422, "$context: gallery metadata is too large.");
    return $json;
}

/** Validate the entire request before opening a transaction. */
function project_batch_validate(array $input): array {
    $project = [];
    foreach (['name'=>255, 'location'=>255, 'status'=>40] as $key=>$limit) {
        $project[$key] = project_batch_text($input, $key, $limit, 'Project', true);
    }
    if (!in_array($project['status'], ['Coming Soon','In Progress','Sold Out','Under Construction','Ready'], true)) {
        throw new ProjectBatchException(422, 'Project: invalid status.');
    }
    foreach (['available_units','total_units'] as $key) {
        $project[$key] = project_batch_number($input, $key, 0, 2147483647, true, 'Project') ?? 0;
    }
    foreach (['delivery_date'=>50, 'image_url'=>500, 'video_url'=>1000, 'masterplan_image'=>500, 'description'=>65535] as $key=>$limit) {
        $project[$key] = project_batch_text($input, $key, $limit, 'Project');
    }
    if (strlen($project['description'] ?? '') > 65535) throw new ProjectBatchException(422, 'Project: description is too large.');
    $project['gallery_images'] = project_batch_gallery($input, 'Project');
    $rows = array_key_exists('units', $input) ? $input['units'] : [];
    if (!is_array($rows) || !array_is_list($rows) || count($rows) > 500) {
        throw new ProjectBatchException(422, 'units must be a list of at most 500 properties.');
    }
    $units = [];
    $seen = [];
    foreach ($rows as $i=>$row) {
        $context = 'Property row ' . ($i + 1);
        if (!is_array($row)) throw new ProjectBatchException(422, "$context must be an object.");
        $unit = [];
        $unit['unit_number'] = project_batch_text($row, 'unit_number', 80, $context, true);
        $duplicateKey = function_exists('mb_strtolower') ? mb_strtolower($unit['unit_number'], 'UTF-8') : strtolower($unit['unit_number']);
        if (isset($seen[$duplicateKey])) throw new ProjectBatchException(409, "$context: duplicate unit number in this batch.");
        $seen[$duplicateKey] = true;
        foreach (['title'=>255, 'image_url'=>500, 'video_url'=>1000, 'technical_plan_url'=>512, 'description'=>65535] as $key=>$limit) {
            $unit[$key] = project_batch_text($row, $key, $limit, $context);
        }
        foreach (['beds','baths'] as $key) $unit[$key] = project_batch_number($row, $key, 0, 127, true, $context);
        $unit['floor'] = project_batch_number($row, 'floor', -128, 127, true, $context);
        $unit['area'] = project_batch_number($row, 'area', 0, 999999.99, false, $context);
        $unit['price'] = project_batch_number($row, 'price', 0, 9999999999.99, false, $context);
        $unit['currency'] = project_batch_text($row, 'currency', 3, $context) ?? 'USD';
        if (!preg_match('/^[A-Z]{3}$/D', $unit['currency'])) throw new ProjectBatchException(422, "$context: currency must be a three-letter uppercase code.");
        $unit['status'] = project_batch_text($row, 'status', 20, $context) ?? 'available';
        if (!in_array($unit['status'], ['available','reserved','sold','rented'], true)) throw new ProjectBatchException(422, "$context: invalid status.");
        $unit['gallery_images'] = project_batch_gallery($row, $context);
        // Preserve the existing reader's metadata fallback on installations missing optional media columns.
        $description = $unit['description'] ?? '';
        foreach (['technical_plan_url'=>'TECHNICAL_PLAN','gallery_images'=>'GALLERY','video_url'=>'VIDEO'] as $key=>$tag) {
            if ($unit[$key] !== null) $description .= ($description !== '' ? "\n" : '') . "[$tag: {$unit[$key]}]";
        }
        if (strlen($description) > 65535) throw new ProjectBatchException(422, "$context: description and media metadata are too large.");
        $unit['description'] = $description !== '' ? $description : null;
        $units[] = $unit;
    }
    return [$project, $units];
}

function project_batch_execute(mysqli $db, string $sql, string $types = '', array $values = []): mysqli_stmt {
    $statement = $db->prepare($sql);
    if (!$statement) throw new RuntimeException('Could not prepare project write.', $db->errno);
    if ($types !== '' && !$statement->bind_param($types, ...$values)) throw new RuntimeException('Could not bind project write.');
    if (!$statement->execute()) throw new RuntimeException('Could not execute project write.', $statement->errno);
    return $statement;
}

/** Append only: existing project properties are never replaced or removed. */
function save_project_batch(mysqli $db, array $input, ?int $projectId = null): array {
    [$project, $units] = project_batch_validate($input);
    $tables = $units ? ['projects','project_units'] : ['projects'];
    $engines = project_batch_execute($db, "SELECT TABLE_NAME, ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('projects','project_units')")->get_result();
    $transactional = [];
    while ($row = $engines->fetch_assoc()) $transactional[$row['TABLE_NAME']] = strtolower($row['ENGINE'] ?? '') === 'innodb';
    foreach ($tables as $table) {
        if (empty($transactional[$table])) throw new ProjectBatchException(503, 'Project tables must use the transactional InnoDB schema before saving.');
    }
    $mediaColumns = [];
    if ($units) {
        $columns = project_batch_execute($db, "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='project_units' AND COLUMN_NAME IN ('gallery_images','video_url','technical_plan_url')")->get_result();
        while ($row = $columns->fetch_assoc()) $mediaColumns[] = $row['COLUMN_NAME'];
    }
    if (!$db->begin_transaction()) throw new RuntimeException('Could not begin project transaction.');
    try {
        $values = array_map(static fn($key) => $project[$key], ['name','location','delivery_date','status','available_units','total_units','image_url','gallery_images','video_url','masterplan_image','description']);
        if ($projectId !== null) {
            $found = project_batch_execute($db, 'SELECT id FROM projects WHERE id=? FOR UPDATE', 'i', [$projectId])->get_result()->fetch_assoc();
            if (!$found) throw new ProjectBatchException(404, 'Project not found.');
            $statement = project_batch_execute($db, 'UPDATE projects SET name=?,location=?,delivery_date=?,status=?,available_units=?,total_units=?,image_url=?,gallery_images=?,video_url=?,masterplan_image=?,description=? WHERE id=?', 'ssssiisssssi', [...$values, $projectId]);
            $result = ['updated' => $statement->affected_rows];
        } else {
            project_batch_execute($db, 'INSERT INTO projects (name,location,delivery_date,status,available_units,total_units,image_url,gallery_images,video_url,masterplan_image,description) VALUES (?,?,?,?,?,?,?,?,?,?,?)', 'ssssiisssss', $values);
            $projectId = (int) $db->insert_id;
            $result = ['id' => $projectId];
        }
        $unitIds = [];
        foreach ($units as $unit) {
            $keys = ['unit_number','title','beds','baths','area','floor','price','currency','status','image_url','description', ...$mediaColumns];
            $columns = 'project_id,' . implode(',', $keys);
            $placeholders = implode(',', array_fill(0, count($keys) + 1, '?'));
            $values = [$projectId, ...array_map(static fn($key) => $unit[$key], $keys)];
            project_batch_execute($db, "INSERT INTO project_units ($columns) VALUES ($placeholders)", 'issiididssss' . str_repeat('s', count($mediaColumns)), $values);
            $unitIds[] = (int) $db->insert_id;
        }
        if (!$db->commit()) throw new RuntimeException('Could not commit project transaction.');
        if (array_key_exists('units', $input)) $result['unit_ids'] = $unitIds;
        return $result;
    } catch (Throwable $error) {
        $db->rollback();
        if ((int) $error->getCode() === 1062) throw new ProjectBatchException(409, 'Unit number already exists in this project.');
        throw $error;
    }
}
