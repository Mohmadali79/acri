<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

if (!isset($_GET['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'User ID is required']);
    exit;
}

$userId = (int)$_GET['user_id'];

try {
    $pdo = connectDB();

    // Get user permissions with details (including role permissions)
    $stmt = $pdo->prepare("
        SELECT p.id, p.name, p.description, p.category,
               CASE WHEN up.permission_id IS NOT NULL OR rp.permission_id IS NOT NULL THEN 1 ELSE 0 END as has_permission,
               CASE WHEN up.permission_id IS NOT NULL THEN 'direct' 
                    WHEN rp.permission_id IS NOT NULL THEN 'role' 
                    ELSE 'none' END as source
        FROM permissions p
        LEFT JOIN user_permissions up ON p.id = up.permission_id AND up.user_id = ?
        LEFT JOIN users u ON u.id = ?
        LEFT JOIN roles r ON r.name = u.role
        LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role_id = r.id
        ORDER BY p.category, p.name
    ");
    $stmt->execute([$userId, $userId]);
    $permissions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'data' => $permissions
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
