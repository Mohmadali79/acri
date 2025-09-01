<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['name'])) {
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

$name = sanitizeInput($input['name']);
$description = isset($input['description']) ? sanitizeInput($input['description']) : '';

try {
    $pdo = connectDB();

    // التحقق من عدم وجود دور بنفس الاسم
    $stmt = $pdo->prepare("SELECT id FROM roles WHERE name = ?");
    $stmt->execute([$name]);
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'اسم الدور مستخدم بالفعل']);
        exit;
    }

    // إضافة الدور الجديد
    $stmt = $pdo->prepare("
        INSERT INTO roles (name, description, created_at) 
        VALUES (?, ?, NOW())
    ");
    
    $stmt->execute([$name, $description]);

    echo json_encode([
        'success' => true,
        'message' => 'تم إضافة الدور بنجاح',
        'data' => [
            'id' => $pdo->lastInsertId(),
            'name' => $name,
            'description' => $description
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>