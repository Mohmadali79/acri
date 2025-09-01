<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

try {
    $pdo = connectDB();

    // Get permissions statistics
    $stmt = $pdo->query("SELECT COUNT(*) as total_permissions FROM permissions");
    $permissionsCount = $stmt->fetch(PDO::FETCH_ASSOC);

    $stmt = $pdo->query("SELECT COUNT(*) as total_roles FROM roles");
    $rolesCount = $stmt->fetch(PDO::FETCH_ASSOC);

    $stmt = $pdo->query("SELECT COUNT(*) as total_users FROM users");
    $usersCount = $stmt->fetch(PDO::FETCH_ASSOC);

    // Get permissions by category
    $stmt = $pdo->query("SELECT category, COUNT(*) as count FROM permissions GROUP BY category");
    $permissionsByCategory = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'data' => [
            'total_permissions' => $permissionsCount['total_permissions'],
            'total_roles' => $rolesCount['total_roles'],
            'total_users' => $usersCount['total_users'],
            'permissions_by_category' => $permissionsByCategory
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>