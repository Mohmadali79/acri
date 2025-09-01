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

if (!$input || !isset($input['permissions'])) {
    echo json_encode(['success' => false, 'message' => 'Missing required fields']);
    exit;
}

$permissions = $input['permissions'];

try {
    $pdo = connectDB();

    if (isset($input['user_id'])) {
        $userId = (int)$input['user_id'];

        // Delete existing permissions
        $stmt = $pdo->prepare("DELETE FROM user_permissions WHERE user_id = ?");
        $stmt->execute([$userId]);

        // Add new permissions
        if (!empty($permissions)) {
            $stmt = $pdo->prepare("INSERT INTO user_permissions (user_id, permission_id) VALUES (?, ?)");
            foreach ($permissions as $permissionId) {
                $stmt->execute([$userId, $permissionId]);
            }
        }

        echo json_encode([
            'success' => true,
            'message' => 'تم حفظ صلاحيات المستخدم بنجاح'
        ]);

    } elseif (isset($input['role_id'])) {
        $roleId = (int)$input['role_id'];

        // Delete existing permissions
        $stmt = $pdo->prepare("DELETE FROM role_permissions WHERE role_id = ?");
        $stmt->execute([$roleId]);

        // Add new permissions
        if (!empty($permissions)) {
            $stmt = $pdo->prepare("INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)");
            foreach ($permissions as $permissionId) {
                $stmt->execute([$roleId, $permissionId]);
            }
        }

        echo json_encode([
            'success' => true,
            'message' => 'تم حفظ صلاحيات الدور بنجاح'
        ]);

    } else {
        echo json_encode(['success' => false, 'message' => 'User ID or Role ID is required']);
    }

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
