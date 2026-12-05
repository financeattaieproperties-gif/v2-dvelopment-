<?php
// backend-php/api/upload.php
require_once 'config.php';
require_authenticated_user();

// Only allow POST requests for uploads
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["message" => "Method not allowed"]);
    exit();
}

// Accept the field used by the frontend and keep compatibility with older clients.
$file = $_FILES['file'] ?? $_FILES['photo'] ?? null;

if ($file && $file['error'] === UPLOAD_ERR_OK) {
    // Determine the uploads directory (relative to this script: ../uploads/)
    $uploadDir = '../uploads/';
    
    // Create the directory if it doesn't exist
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }
    
    // Sanitize filename and make it unique
    $fileExtension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf'];
    if (!in_array($fileExtension, $allowedExtensions, true)) {
        http_response_code(400);
        echo json_encode(["status" => "error", "message" => "Unsupported image type."]);
        exit();
    }

    $fileName = time() . '_' . bin2hex(random_bytes(8)) . '.' . $fileExtension;
    $targetPath = $uploadDir . $fileName;
    
    $isPdf = $fileExtension === 'pdf';
    $check = $isPdf ? ['mime' => 'application/pdf'] : @getimagesize($file['tmp_name']);
    if ($check !== false) {
        if (move_uploaded_file($file['tmp_name'], $targetPath)) {
            // Use the canonical production domain instead of trusting the request Host header.
            $publicUrl = "https://contract.attaieproperties.com/uploads/" . $fileName;
            
            echo json_encode(["status" => "success", "message" => "Upload successful", "url" => $publicUrl]);
        } else {
            http_response_code(500);
            echo json_encode(["status" => "error", "message" => "Failed to save file to server."]);
        }
    } else {
        http_response_code(400);
        echo json_encode(["status" => "error", "message" => "File is not a valid image."]);
    }
} else {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "No file uploaded or upload error occurred."]);
}
?>
