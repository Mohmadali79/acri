<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

if (!isset($_GET['role_id'])) {
    echo json_encode(['success' => false, 'message' => 'Role ID is required']);
    exit;
}

$roleId = (int)$_GET['role_id'];

try {
    $pdo = connectDB();

    // Get role permissions with details
    $stmt = $pdo->prepare("
        SELECT p.id, p.name, p.description, p.category,
               CASE WHEN rp.permission_id IS NOT NULL THEN 1 ELSE 0 END as has_permission
        FROM permissions p
        LEFT JOIN role_permissions rp ON p.id = rp.permission_id AND rp.role_id = ?
        ORDER BY p.category, p.name
    ");
    $stmt->execute([$roleId]);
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
