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

if (!$input || !isset($input['id']) || !isset($input['name']) || !isset($input['email']) || !isset($input['role'])) {
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

$id = (int)$input['id'];
$name = sanitizeInput($input['name']);
$email = sanitizeInput($input['email']);
$role = sanitizeInput($input['role']);

// التحقق من صحة البريد الإلكتروني
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'البريد الإلكتروني غير صحيح']);
    exit;
}

try {
    $pdo = connectDB();

    // التحقق من وجود المستخدم
    $stmt = $pdo->prepare("SELECT id FROM users WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'المستخدم غير موجود']);
        exit;
    }

    // التحقق من عدم وجود مستخدم آخر بنفس البريد الإلكتروني
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
    $stmt->execute([$email, $id]);
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'البريد الإلكتروني مستخدم بالفعل']);
        exit;
    }

    // تحديث المستخدم
    $stmt = $pdo->prepare("
        UPDATE users 
        SET email = ?, full_name = ?, role = ?
        WHERE id = ?
    ");
    
    $stmt->execute([$email, $name, $role, $id]);

    echo json_encode([
        'success' => true,
        'message' => 'تم تحديث المستخدم بنجاح',
        'data' => [
            'id' => $id,
            'name' => $name,
            'email' => $email,
            'role' => $role
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>