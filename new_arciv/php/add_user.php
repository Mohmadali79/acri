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

if (!$input || !isset($input['name']) || !isset($input['email']) || !isset($input['role'])) {
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

$name = sanitizeInput($input['name']);
$email = sanitizeInput($input['email']);
$role = sanitizeInput($input['role']);
$password = isset($input['password']) ? $input['password'] : 'password123'; // كلمة مرور افتراضية

// التحقق من صحة البريد الإلكتروني
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'البريد الإلكتروني غير صحيح']);
    exit;
}

try {
    $pdo = connectDB();

    // التحقق من عدم وجود مستخدم بنفس البريد الإلكتروني
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'البريد الإلكتروني مستخدم بالفعل']);
        exit;
    }

    // إضافة المستخدم الجديد
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("
        INSERT INTO users (username, email, password, full_name, role, created_at) 
        VALUES (?, ?, ?, ?, ?, NOW())
    ");
    
    $username = strtolower(str_replace(' ', '_', $name));
    $stmt->execute([$username, $email, $hashedPassword, $name, $role]);

    echo json_encode([
        'success' => true,
        'message' => 'تم إضافة المستخدم بنجاح',
        'data' => [
            'id' => $pdo->lastInsertId(),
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