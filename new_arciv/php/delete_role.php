<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['id'])) {
    echo json_encode(['success' => false, 'message' => 'Role ID is required']);
    exit;
}

$roleId = (int)$input['id'];

try {
    $pdo = connectDB();

    // التحقق من وجود الدور
    $stmt = $pdo->prepare("SELECT id, name FROM roles WHERE id = ?");
    $stmt->execute([$roleId]);
    $role = $stmt->fetch();
    
    if (!$role) {
        echo json_encode(['success' => false, 'message' => 'الدور غير موجود']);
        exit;
    }

    // التحقق من عدم وجود مستخدمين يستخدمون هذا الدور
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE role = ?");
    $stmt->execute([$role['name']]);
    $userCount = $stmt->fetchColumn();

    if ($userCount > 0) {
        echo json_encode(['success' => false, 'message' => 'لا يمكن حذف الدور لأنه مستخدم من قبل ' . $userCount . ' مستخدم']);
        exit;
    }

    // حذف الدور (سيتم حذف صلاحياته تلقائياً بسبب CASCADE)
    $stmt = $pdo->prepare("DELETE FROM roles WHERE id = ?");
    $stmt->execute([$roleId]);

    echo json_encode([
        'success' => true,
        'message' => 'تم حذف الدور بنجاح'
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>